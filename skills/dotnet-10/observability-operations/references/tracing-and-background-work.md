# Tracing and background work

Read this when Rule 9 (tracing adopted), Rule 17/21 (shutdown, channels) or Rule 24 (trace propagation) applies. Rule numbers refer to `../SKILL.md`.

## 1. Tracing recipe (after the adoption decision)

Packages: `OpenTelemetry.Extensions.Hosting`, `OpenTelemetry.Instrumentation.AspNetCore`, `OpenTelemetry.Instrumentation.Http`, `OpenTelemetry.Exporter.OpenTelemetryProtocol`. Ask the user before adding any of them and pin the versions in `Directory.Packages.props`.

```csharp
builder.Services.AddOpenTelemetry()
    .ConfigureResource(r => r.AddService(builder.Environment.ApplicationName))
    .WithTracing(t => t
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddSource(Telemetry.OrdersSource.Name)   // one ActivitySource per component
        .AddOtlpExporter());                      // endpoint from OTEL_EXPORTER_OTLP_ENDPOINT / settings

public static class Telemetry
{
    public static readonly ActivitySource OrdersSource = new("MyApp.Orders");
}
```

- `StartActivity` returns `null` when no listener exists or the source is not registered: always `activity?.SetTag(...)`, and every source name must appear in `AddSource`.
- Do not combine `UseOtlpExporter()` with per-signal `AddOtlpExporter()` (the OpenTelemetry skill we adapted this from documents a `NotSupportedException`).
- Configure the endpoint, `OTEL_SERVICE_NAME` and the sampler from settings or environment, never hard-coded. Record the sampling choice (for example `parentbased_traceidratio` at a stated ratio, or always-on for low volume) and who accepted it in the architecture notes: sampled-out traces are not recoverable. See [sampling concepts](https://opentelemetry.io/docs/concepts/sampling/).
- Spans carry low-cardinality names; put ids in tags. Never tag credentials, tokens or PII (Rule 8 applies to span attributes).

## 2. One trace identity: W3C Trace Context

- .NET 5+ uses W3C Trace Context by default (`Activity.DefaultIdFormat`). ASP.NET Core reads an incoming `traceparent` (and `tracestate`) and starts the request `Activity` as a child; `HttpClient` writes both headers on outgoing calls. No code is needed for either, and `DistributedContextPropagator` is the BCL hook behind it ([concepts](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/distributed-tracing-concepts)).
- If `traceparent` exists, never mint a second id and never overwrite `Activity.TraceId` from a custom header. A request without one starts a new trace: that is correct.
- Do not set `Activity.ForceDefaultIdFormat` or switch to the Hierarchical format unless a legacy peer demands it and the decision is recorded.

### Legacy `X-Correlation-ID`

When existing clients or partners depend on it:

1. Accept it, validate length and charset, and echo it on the response (header contract unchanged).
2. Log it as a property next to `TraceId` (`LogContext.PushProperty("CorrelationId", value)` in middleware), or carry it as Baggage (`Activity.Current?.SetBaggage("correlation.id", value)`) if downstream services need it.
3. When absent, do not invent one: `TraceId` is the correlation id. Expose it in ProblemDetails `extensions["traceId"]` so support can search logs.

Never use it as the trace parent and never let it replace trace context.

## 3. Serilog enrichment

Serilog 3.1+ (verified in `Logger.cs` at v3.1.0 and v4.0.0) reads `Activity.Current` when the event is created and stores `TraceId`/`SpanId` on the `LogEvent`; no enricher package is required. `CompactJsonFormatter` writes them as the reified CLEF properties `@tr` (trace id) and `@sp` (span id) when present ([CLEF spec](https://github.com/serilog/serilog-formatting-compact)). Consequences:

- An event logged where `Activity.Current` is null has no `@tr`/`@sp`. Background loops must start an activity per unit of work (section 4).
- `UseSerilogRequestLogging()` emits its completion event inside the request activity, so it carries the ids; check the log store indexes `@tr` as a searchable field.
- Test it: log inside `Source.StartActivity("t")` with a test sink and assert `LogEvent.TraceId == activity.TraceId`.

## 4. Background work and Channels

`LogContext` properties are `AsyncLocal` scopes and `Activity.Current` is ambient: these do not cross a channel. The consumer runs on its own loop with no request context, so capture what you need into the message.

```csharp
public sealed record WorkItem(Guid Id, ActivityContext Parent, string? CorrelationId);

// producer (inside the request, Activity.Current is the request activity)
await writer.WriteAsync(new WorkItem(id, Activity.Current?.Context ?? default, correlationId), ct);

// consumer
await foreach (var item in reader.ReadAllAsync(stoppingToken))
{
    using var activity = Telemetry.OrdersSource.StartActivity(
        "ProcessWorkItem", ActivityKind.Consumer, item.Parent);        // same trace, child span
    using (LogContext.PushProperty("CorrelationId", item.CorrelationId))
    {
        await HandleAsync(item, stoppingToken);
    }
}
```

- Child (parent context) fits short hand-offs; use a **link** (`links: [new ActivityLink(item.Parent)]`, no parent) for batch consumers or work that outlives the request, so one span is not parented to a finished request.
- When the item leaves the process (queue table, broker message), persist the parent as text instead: `Activity.Current?.Id` (W3C `traceparent` string) or inject with `Propagators.DefaultTextMapPropagator` (OpenTelemetry API) into message headers, and extract it in the consumer. Use the same recipe in the outbox row ([outbox](../../data-access-persistence/references/outbox.md)).
- Timer-driven loops without an item start a root activity per cycle (`StartActivity("Cycle")`) so their logs still carry a `TraceId`.

## 5. Graceful shutdown

- `HostOptions.ShutdownTimeout` defaults to 30 seconds (`HostOptions.cs`, `TimeSpan.FromSeconds(30)`) and also covers `StoppingAsync`/`StoppedAsync` of lifecycle services. It is the whole budget for every hosted service together, not per service. Raise it deliberately: `builder.Services.Configure<HostOptions>(o => o.ShutdownTimeout = TimeSpan.FromSeconds(45))`, or `shutdownTimeoutSeconds` in host configuration.
- Order on stop: `ApplicationStopping` event, `StoppingAsync`, `StopAsync`, `StoppedAsync`, `ApplicationStopped` ([Generic Host](https://learn.microsoft.com/en-us/dotnet/core/extensions/generic-host)). `BackgroundService.StopAsync` cancels the `stoppingToken` and then awaits `ExecuteTask`; if `ExecuteAsync` ignores the token, the host waits until the timeout and then abandons it.
- Drain pattern: producers stop accepting work at `ApplicationStopping` (reject with 503 or just stop enqueuing), then the writer is completed so the consumer's `ReadAllAsync` ends **after** the queued items are read:

```csharp
public override async Task StopAsync(CancellationToken cancellationToken)
{
    _channel.Writer.TryComplete();                 // no more items; reader drains what is queued
    await base.StopAsync(cancellationToken);       // waits for ExecuteTask or the host timeout
}
// consumer: use CancellationToken.None for ReadAllAsync and finish items,
// but pass a per-item token linked to a drain deadline < ShutdownTimeout.
```

  Rule 17 still applies to the loop that does not drain (periodic work): pass `stoppingToken` everywhere. Pick one policy per channel and write it down: *drain* (consumer ignores `stoppingToken` for reads, bounded by a deadline) or *abandon* (consumer stops at once).
- Items still unprocessed are lost when the timeout expires or the process is killed: an in-memory `Channel<T>` is not durable. Work that must survive restarts is written to the database first (transactional outbox) and the channel only wakes the consumer; see [outbox](../../data-access-persistence/references/outbox.md).
- Prove it: stop the host under load, log queued vs processed counts, and measure the stop time against `ShutdownTimeout`.

### IIS

- In-process hosting: when IIS recycles or stops the app pool, the worker process gets `processModel.shutdownTimeLimit` (default 90 seconds per the IIS reference) before W3SVC terminates it ([processModel](https://learn.microsoft.com/en-us/iis/configuration/system.applicationhost/applicationpools/add/processmodel)). `HostOptions.ShutdownTimeout` (30 seconds) should be shorter than the pool limit, otherwise IIS kills the process mid-drain.
- The ASP.NET Core Module attribute `shutdownTimeLimit` (default 10 seconds) is how long the module waits for graceful shutdown when `app_offline.htm` is detected ([web.config](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/web-config?view=aspnetcore-10.0)). A drain longer than that is cut by a deploy that uses `app_offline.htm`; raise it consciously or keep the drain short.
- By default ANCM waits one second between IIS signaling a recycle and starting managed shutdown (`shutdownDelay` handler setting), to reduce 503s ([advanced](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/advanced?view=aspnetcore-10.0)).
- An idle or recycled app pool stops the background services too. If the work must run when no request arrives, use Application Initialization / `AlwaysRunning` (same article) or host it as a Windows Service.

## Sources

- [Distributed tracing concepts](https://learn.microsoft.com/en-us/dotnet/core/diagnostics/distributed-tracing-concepts), [W3C Trace Context](https://www.w3.org/TR/trace-context/), [OpenTelemetry .NET](https://opentelemetry.io/docs/languages/dotnet/traces/getting-started-aspnetcore/)
- [HostOptions.cs @ v10.0.0](https://github.com/dotnet/runtime/blob/v10.0.0/src/libraries/Microsoft.Extensions.Hosting/src/HostOptions.cs), [Channels](https://learn.microsoft.com/en-us/dotnet/core/extensions/channels), [Worker services](https://learn.microsoft.com/en-us/dotnet/core/extensions/workers)
