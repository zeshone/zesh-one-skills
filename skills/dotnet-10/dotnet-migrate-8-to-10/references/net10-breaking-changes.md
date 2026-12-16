# .NET 10 target checks

Run after the .NET 9 checks. Capture the resolved versions, test inputs and actual results.

## Restore

- [NuGet audit](https://learn.microsoft.com/en-us/nuget/concepts/auditing-packages): for net10.0, NuGetAuditMode defaults to all. Separate newly visible transitive advisories
  from newly introduced dependencies. Trace each vulnerable path to its direct owner.
- [NU1015](https://learn.microsoft.com/en-us/dotnet/core/compatibility/sdk/10.0/nu1015-packagereference-version): a missing package version is an error. Inspect effective central versions and conditions before
  adding a version; rerun restore for every target.
- [NU1510](https://learn.microsoft.com/en-us/dotnet/core/compatibility/sdk/10.0/nu1510-pruned-references): with pruning enabled, inspect direct references reported as unnecessary. Remove only after
  checking older targets and verifying build and publish output for each.

## REST and hosting

- [BackgroundService.ExecuteAsync](https://learn.microsoft.com/en-us/dotnet/core/compatibility/extensions/10.0/backgroundservice-executeasync-task): even work before the first await now runs on a background thread.
  Delay initialization in a test and request dependent work immediately. Make readiness explicit if it races.
- [Cookie authentication](https://learn.microsoft.com/en-us/dotnet/core/compatibility/aspnet-core/10/cookie-authentication-api-endpoints): known API endpoints now default to 401 for unauthenticated and 403 for forbidden
  requests instead of redirects. Disable redirect following in tests; compare with an interactive page.
- [OpenAPI 3.1](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/openapi/aspnetcore-openapi?view=aspnetcore-10.0): test generated documents against actual consumers and diff nullable schemas per version.
  [WithOpenApi is deprecated](https://learn.microsoft.com/en-us/dotnet/core/compatibility/aspnet-core/10/withopenapi-deprecated); verify equivalent metadata after replacing customizations.

## PostgreSQL

- [EF Core 10 tools](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/breaking-changes): multi-targeted projects require an explicit framework. Generate the reviewed script with
  `dotnet ef migrations script --framework net10.0 --idempotent` for a net10.0 target; inspect provider SQL.
- [EF Core compatibility](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-10.0/breaking-changes) and [Npgsql 10 translations](https://www.npgsql.org/efcore/release-notes/10.0.html): array-column `Contains` now defaults to `= ANY`
  rather than `@>`. Compare generated SQL, returned rows and PostgreSQL plans with representative data and
  the deployed indexes. Check modeled GIN indexes before assuming a regression or forcing a rewrite.

## Deployment and desktop

- [Linux image defaults](https://learn.microsoft.com/en-us/dotnet/core/compatibility/containers/10.0/default-images-use-ubuntu): unqualified .NET 10 Linux tags use Ubuntu instead of Debian; no .NET 10 Debian
  images ship. Check OS-specific packages and smoke native calls in the release image.
- [StatusStrip rendering](https://learn.microsoft.com/en-us/dotnet/core/compatibility/windows-forms/10.0/statusstrip-renderer): the default renderer changed to System. Inspect status text and contrast on Windows.
- [Clipboard and drag/drop](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/migration/clipboard-dataobject-net10): exchange typed fixtures across application versions and exercise unsupported
  payload rejection. Do not turn a legacy read failure into unrestricted deserialization.
