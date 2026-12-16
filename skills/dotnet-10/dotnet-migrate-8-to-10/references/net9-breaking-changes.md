# .NET 9 checks inherited by a direct upgrade

Use the .NET 8 baseline. Mark each boundary checked, absent or unverified.

- [BinaryFormatter](https://learn.microsoft.com/en-us/dotnet/core/compatibility/serialization/9.0/binaryformatter-removal): the in-box implementation always throws. Replay stored fixtures through the replacement reader;
  reject unsupported formats safely. Do not enable a compatibility formatter for untrusted input.
- [HostBuilder validation](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/9/hostbuilder-validation): development defaults can now expose invalid scopes or missing dependencies.
  Start the host in Development and resolve each affected entry point; fix lifetime errors instead of disabling validation.
- [OpenAPI generation](https://learn.microsoft.com/en-us/aspnet/core/release-notes/aspnetcore-9.0?view=aspnetcore-9.0): ASP.NET Core 9 added built-in document generation. If replacing a generator,
  diff operations, schemas and security metadata per API version with the old document. Keep docs and Scalar off in production.
- [EF Core pending model changes](https://learn.microsoft.com/en-us/ef/core/what-is-new/ef-core-9.0/breaking-changes): applying migrations can now throw when model and snapshot differ.
  Check snapshot drift using the production provider and deterministic seed values; reconcile unexpected changes
  before producing the CI/CD script. Don't suppress the check or generate a migration blindly.
- [Container dependencies](https://learn.microsoft.com/en-us/dotnet/core/compatibility/containers/9.0/no-zlib): .NET 9 images no longer explicitly install zlib. Exercise native consumers inside
  the final image; verify the library is present if required rather than inferring absence from the base tag.
- [Designer serialization](https://learn.microsoft.com/en-us/dotnet/core/compatibility/windows-forms/9.0/security-analyzers): WFO1000 flags missing property serialization policy. Rebuild controls and
  round-trip a form with persisted and runtime-only properties; inspect generated code for leaked values.
