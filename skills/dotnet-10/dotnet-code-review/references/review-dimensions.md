# Review dimensions (.NET 10 deliveries)

Read when the blast radius is medium or higher. Apply only the dimensions the diff touches; each item names what to check, not how to implement it. The owning skill holds the rule.

## 1. Intent and compatibility

- Trace every caller of a changed public member; check that new `Result` cases and error paths are handled by each caller.
- Changed DTOs, routes, CLI flags or serialized payloads are contracts: look for consumers outside the diff.
- Mapping stays manual; a new reflection or convention mapper is a house-rule blocker.

## 2. Build and dependencies

Read when `.csproj`, `Directory.Build.props`, `Directory.Packages.props`, `global.json`, `.editorconfig` or package versions change.

- `Microsoft.*`, EF Core and Npgsql packages stay pinned to 10.0.x; an unversioned add can resolve 11.x.
- Central Package Management: versions live in the nearest `Directory.Packages.props`; flag inline versions that bypass it.
- `TreatWarningsAsErrors`, nullable and analyzer levels are not lowered; new `<NoWarn>` entries need a reason.
- NuGet audit warnings introduced by the change (direct or transitive) are findings, not noise.
- `PublishAot`, trimming or `InvariantGlobalization` changes alter runtime behavior: require a published-artifact smoke test.
- [Code analysis configuration](https://learn.microsoft.com/dotnet/fundamentals/code-analysis/configuration-options), [NuGet audit](https://learn.microsoft.com/nuget/concepts/auditing-packages), [Central Package Management](https://learn.microsoft.com/nuget/consume-packages/central-package-management).

## 3. HTTP surface

- Handlers return `TypedResults` with an explicit `Results<...>` union; every error path and middleware short-circuit emits `ProblemDetails`.
- Status codes match the contract (201 with location, 404 versus 403, 409 on concurrency).
- OpenAPI output changed only where the contract changed; Scalar and OpenAPI stay disabled in production.
- [Minimal API responses](https://learn.microsoft.com/aspnet/core/fundamentals/minimal-apis/responses).

## 4. Security

- Trace the effective authorization: endpoint metadata plus group policies plus fallback policy, not only attributes.
- Ownership checks for per-user resources (resource-based authorization); demand a cross-user negative test.
- No secrets, tokens or PII in code, config, logs or exception messages.
- [Resource-based authorization](https://learn.microsoft.com/aspnet/core/security/authorization/resourcebased).

## 5. Persistence

- Apply the EF Core query review in [ef-query-review.md](../../data-access-persistence/references/ef-query-review.md): round trips, projections, `AsNoTracking` on reads, unbounded result sets, raw SQL parameters.
- Schema changes ship as reviewed migrations applied in CI/CD; destructive changes need old-binary/new-schema coexistence.
- Optimistic concurrency and transaction boundaries match the business invariant.
- [Efficient querying](https://learn.microsoft.com/ef/core/performance/efficient-querying).

## 6. Operations

- `CancellationToken` flows from the endpoint or command to every async I/O call.
- Logging uses Serilog with message templates; no sensitive payloads; hosted services handle stop and failure.
- Time comes from `TimeProvider`; retries and timeouts exist on external calls and are safe for non-idempotent verbs.
- [Logging in .NET](https://learn.microsoft.com/dotnet/core/extensions/logging).

## 7. Workload boundaries

- **CLI**: compare the transcript: exit codes, data on stdout, diagnostics on stderr, stdin and Ctrl+C behavior, file side effects.
- **Windows Forms**: UI-thread safety (`InvokeAsync`, no `.Result`/`.Wait()`), disposal of forms and handlers, Designer files still round-trip.
- [Thread-safe calls to Windows Forms controls](https://learn.microsoft.com/dotnet/desktop/winforms/controls/how-to-make-thread-safe-calls).

## 8. Proof

- A behavior change has a test that fails without it; boundaries cover the exact limit and its neighbors.
- Persistence tests run against real PostgreSQL (Testcontainers), never EF InMemory as a behavioral substitute.
- Reported results name the command and revision; unexecuted checks are listed as such.
- [Choosing a testing strategy](https://learn.microsoft.com/ef/core/testing/choosing-a-testing-strategy).
