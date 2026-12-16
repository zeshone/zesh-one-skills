# Uniform error contract (ProblemDetails RFC 9457)

Read when adding or reviewing error handling, the global exception handler, or the status-code mapping of an endpoint. Rule 6 in `SKILL.md` is the decision; this file is the wiring.

## Contract change warning

When legacy clients depend on an existing error body shape (custom envelope, plain string, `{ "message": ... }`), switching to ProblemDetails is a **contract change**: the body is no longer byte-identical. It needs explicit approval and a contract diff (see [contract-diff.md](contract-diff.md)) before it ships. Without approval, keep the legacy shape on the legacy routes and apply ProblemDetails only to new or approved surfaces; record the decision.

## Wiring (Learn: error-handling, .NET 10)

```csharp
builder.Services.AddProblemDetails(options => options.CustomizeProblemDetails = context =>
{
    // The default service already adds traceId; keep one place to add house extensions.
    context.ProblemDetails.Extensions["traceId"] = Activity.Current?.Id ?? context.HttpContext.TraceIdentifier;
});
builder.Services.AddExceptionHandler<UnexpectedErrorHandler>();   // singleton; handlers run in registration order

var app = builder.Build();
app.UseExceptionHandler();   // first in the pipeline; no-arg overload needs AddProblemDetails() (or a path/lambda fallback)
app.UseStatusCodePages();    // bodiless 401/403/404/405 become ProblemDetails too
```

- `AddExceptionHandler<T>()` alone does nothing: `UseExceptionHandler()` must be in the pipeline. With no handler registered and no `AddProblemDetails()`, `UseExceptionHandler()` throws at startup because it has no fallback.
- `UseExceptionHandler()` goes before everything that can throw (Rule 15 order). Auth and rate-limit rejections still need their own ProblemDetails (`OnRejected`, `IAuthorizationMiddlewareResultHandler`) because they short-circuit with a status code.
- A handler returns `true` when it wrote the complete response (status and body) and no later handler runs; `false` passes the exception on, ending in the default ProblemDetails 500.
- Starting in .NET 10, diagnostics for handled exceptions are suppressed by default; set `ExceptionHandlerOptions.SuppressDiagnosticsCallback` if the request log must still carry them. Log the exception inside the handler either way.

```csharp
internal sealed class UnexpectedErrorHandler(IProblemDetailsService problems, ILogger<UnexpectedErrorHandler> logger)
    : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext http, Exception exception, CancellationToken ct)
    {
        logger.LogError(exception, "Unhandled exception");           // full detail goes to the log only
        http.Response.StatusCode = StatusCodes.Status500InternalServerError;
        return await problems.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = http,
            Exception = exception,
            ProblemDetails = { Status = 500, Title = "An unexpected error occurred." },
        });
    }
}
```

## Status-code mapping

Expected failures are `Result` unions returned by services and translated to `TypedResults` in the handler. Exceptions are only for the unexpected and are caught once by the handler above.

| Status | Meaning | Source |
|---|---|---|
| 400 | Malformed request or failed structural validation | `Result` validation error (hand-rolled, Rule 12) |
| 401 | Not authenticated; generic body, no cause (Rule 7) | auth middleware or `UseStatusCodePages` |
| 403 | Authenticated but not allowed | authorization policy |
| 404 | Missing record (also another owner's record, so ids cannot be probed) | `Result` not-found |
| 409 | Clash with current state (duplicate, stale version) | `Result` conflict; constraint mapper (`23505`) |
| 422 | Well-formed request that breaks a business rule | `Result` rule-broken |
| 429 | Rate limit exceeded | `OnRejected` writing ProblemDetails, with `Retry-After` |
| 500 | Unexpected exception | `IExceptionHandler` |

Only add statuses the house uses; adding one to an existing endpoint changes its contract.

## Production hygiene

- Never put a stack trace, an exception message (`exception.Message`), SQL text, type names or connection details in a response outside Development. Return a fixed `title` and rely on `traceId` to find the log entry. `ProblemDetailsContext.Exception` is available to a customizer; use it only for Development detail.
- One envelope everywhere: handlers, `UseStatusCodePages`, `OnRejected` and the exception handler all produce `application/problem+json`.
- Test the contract: assert status, `application/problem+json`, `traceId` presence and the absence of internals for a forced exception, through the public HTTP interface.
