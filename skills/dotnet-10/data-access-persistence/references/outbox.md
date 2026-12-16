# Transactional outbox (EF Core + Npgsql)

Read this when a state change must also notify another system (a partner API, another service, a log or search store) and "saved but never published" is unacceptable. Rule numbers refer to [SKILL.md](../SKILL.md). No mediator or message-bus library is needed: one table, one `SaveChangesAsync`, one relay `BackgroundService`.

## 1. Write side: business change and outbox row in the same transaction

```csharp
public sealed class OutboxMessage
{
    public Guid Id { get; init; } = Guid.CreateVersion7();      // message id: the consumer's idempotency key
    public required string Type { get; init; }                  // stable contract name, never a CLR type name
    public required string Payload { get; init; }               // JSON; ids and changed facts, not whole entities
    public DateTimeOffset OccurredAt { get; init; }
    public DateTimeOffset NextAttemptAt { get; set; }
    public int Attempts { get; set; }
    public DateTimeOffset? SentAt { get; set; }
    public DateTimeOffset? DeadLetteredAt { get; set; }
    public string? LastError { get; set; }                      // exception type, no secrets or payload
}

// In the handler: both rows are tracked by the same DbContext, so one SaveChangesAsync commits both or neither.
db.Orders.Add(order);
db.Outbox.Add(new OutboxMessage { Type = "order.placed.v1", Payload = JsonSerializer.Serialize(new OrderPlaced(order.Id)),
    OccurredAt = clock.GetUtcNow(), NextAttemptAt = clock.GetUtcNow() });
await db.SaveChangesAsync(ct);   // same transaction (Rule 3): no message without commit, no commit without message
```

- Never publish to the broker or HTTP partner before or after `SaveChangesAsync` in the handler: a crash between the two loses or invents the message.
- Index the relay query: `HasIndex(m => m.NextAttemptAt).HasFilter("sent_at IS NULL AND dead_lettered_at IS NULL")`. Map the `Payload` as `jsonb` only if you query it; plain `text` is enough to relay.
- Event names are contracts: add a new versioned type instead of renaming a stored one.

## 2. Relay: a `BackgroundService` that claims rows with `FOR UPDATE SKIP LOCKED`

```csharp
internal sealed class OutboxRelay(IServiceScopeFactory scopes, IOptions<OutboxOptions> options, TimeProvider clock,
    ILogger<OutboxRelay> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        using var timer = new PeriodicTimer(options.Value.PollInterval, clock);
        while (await timer.WaitForNextTickAsync(ct))
        {
            try { while (await RelayBatchAsync(ct) == options.Value.BatchSize) { } }   // drain, then wait
            catch (Exception ex) when (ex is not OperationCanceledException) { logger.LogError(ex, "Outbox relay iteration failed"); }
        }
    }

    private async Task<int> RelayBatchAsync(CancellationToken ct)
    {
        using var scope = scopes.CreateScope();                                    // scoped DbContext per iteration (Rule 10)
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var publisher = scope.ServiceProvider.GetRequiredService<IMessagePublisher>();
        var now = clock.GetUtcNow();

        await using var tx = await db.Database.BeginTransactionAsync(ct);          // the row locks live until commit
        var batch = await db.Outbox.FromSqlInterpolated($"""
            SELECT * FROM outbox_messages
            WHERE sent_at IS NULL AND dead_lettered_at IS NULL AND next_attempt_at <= {now}
            ORDER BY next_attempt_at
            LIMIT {options.Value.BatchSize}
            FOR UPDATE SKIP LOCKED
            """).ToListAsync(ct);                                                  // no LINQ after FromSql: it would wrap the lock in a subquery

        foreach (var message in batch)
        {
            try { await publisher.PublishAsync(message.Type, message.Id, message.Payload, ct); message.SentAt = clock.GetUtcNow(); }
            catch (Exception ex) when (ex is not OperationCanceledException) { Fail(message, ex); }
        }
        await db.SaveChangesAsync(ct);
        await tx.CommitAsync(ct);
        return batch.Count;
    }

    private void Fail(OutboxMessage message, Exception ex)
    {
        message.Attempts++;
        message.LastError = ex.GetType().Name;                                  // type only; messages can echo payload data
        var o = options.Value;
        if (message.Attempts >= o.MaxAttempts) { message.DeadLetteredAt = clock.GetUtcNow(); return; }      // dead-letter state
        var delay = TimeSpan.FromTicks(Math.Min(o.FirstRetryDelay.Ticks << (message.Attempts - 1), o.MaxRetryDelay.Ticks)); // exponential backoff
        message.NextAttemptAt = clock.GetUtcNow() + delay;
    }
}
```

- `FOR UPDATE SKIP LOCKED` makes concurrent relay instances (several IIS workers, several hosts) skip rows another transaction has locked, so no row is relayed twice at the same time. PostgreSQL documents it as unsuitable for general consistency but right for queue-like tables.
- Keep `BatchSize` small (tens): rows stay locked while publishing. For slow partners, shorten the lock by claiming rows (set `NextAttemptAt` a lease into the future in a short transaction), publishing outside it, then marking them sent.
- Register with `AddHostedService<OutboxRelay>()` and `OutboxOptions` validated on start (`PollInterval`, `BatchSize`, `MaxAttempts`, `FirstRetryDelay`, `MaxRetryDelay`). All timestamps come from `TimeProvider`, never `DateTime.UtcNow`.
- `LastError` holds the exception type only, as `Fail` stores it: exception messages can echo payload data or credentials. Put diagnostic detail in structured logs that follow the logging redaction rules.

## 3. Delivery guarantee and idempotent consumers

Delivery is **at-least-once**: a crash after publishing and before the commit republishes the row. Therefore:

- Send the message id (`OutboxMessage.Id`) with every message (header or field).
- The consumer records the id and applies its effect in one transaction: an inbox table with the message id as primary key; a duplicate insert raises unique violation `23505`, which means "already handled, acknowledge and skip" (map it through the existing Postgres error mapper). Or make the effect naturally idempotent (upsert, `WHERE NOT EXISTS`).
- For a partner that cannot de-duplicate, send an idempotency key (the message id) and do not retry non-idempotent calls blindly.
- Never assume ordering across messages; carry a version or timestamp when order matters.

## 4. Operations

- **Dead letters**: rows with `DeadLetteredAt` set are never retried automatically. Alert on a count above zero and replay deliberately by clearing `DeadLetteredAt`, resetting `Attempts` and `NextAttemptAt`.
- **Cleanup**: schedule a cleanup job that deletes sent rows after a retention window in a periodic job: `db.Outbox.Where(m => m.SentAt < clock.GetUtcNow() - retention).ExecuteDeleteAsync(ct)`, in bounded batches. Keep dead-lettered rows until handled.
- **Metrics**: log backlog age (`now - min(next_attempt_at)`) and counts of pending and dead-lettered rows with structured properties (Serilog CLEF).
- **Migrations**: the table ships with the normal migration process (Rule 13).

## 5. Tests (Testcontainers PostgreSQL, `FakeTimeProvider`)

1. No message without commit: make the business save fail (violate a constraint) and assert both the business row and the outbox row are absent.
2. No commit without message: a successful handler call leaves exactly one outbox row with the expected `Type` and `Payload`.
3. Relay: with a fake `IMessagePublisher`, one iteration marks the row `SentAt`; a failing publisher increments `Attempts` and moves `NextAttemptAt` by the backoff after `FakeTimeProvider.Advance`; reaching `MaxAttempts` sets `DeadLetteredAt`.
4. Concurrency: two relays over the same rows publish each message once (assert the publisher received each id once).
5. Idempotent consumer: delivering the same message id twice applies the effect once.

Use real PostgreSQL: `SKIP LOCKED` and unique-violation behavior do not exist in the InMemory provider (Rule 12).

## Sources

- [PostgreSQL SELECT: the locking clause (`FOR UPDATE`, `SKIP LOCKED`)](https://www.postgresql.org/docs/current/sql-select.html) and [explicit locking](https://www.postgresql.org/docs/current/explicit-locking.html)
- [EF Core SQL queries](https://learn.microsoft.com/en-us/ef/core/querying/sql-queries) and [transactions](https://learn.microsoft.com/en-us/ef/core/saving/transactions)
- Adapted from: [dotnet-agent-kit modular-slices outbox reference](https://github.com/codewithmukesh/dotnet-agent-kit/blob/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/modular-slices/references/outbox.md) and [messaging](https://github.com/codewithmukesh/dotnet-agent-kit/blob/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/messaging/SKILL.md) (MIT)
