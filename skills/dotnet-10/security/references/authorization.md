# API authorization and object-level access control

Read this when adding or reviewing an endpoint that takes an object id, when a new endpoint group is added, or when a role check appears in a handler. Rule numbers refer to [SKILL.md](../SKILL.md).

## 1. Default-deny with an explicit anonymous allowlist (Rule 22)

```csharp
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build());
```

- `FallbackPolicy` applies to every endpoint that carries no `[Authorize]`/`RequireAuthorization` and no `[AllowAnonymous]`/`AllowAnonymous()` metadata. A forgotten attribute then fails closed (401) instead of exposing the endpoint.
- `DefaultPolicy` is different: it only applies when `RequireAuthorization()` is called with no policy name.
- Anonymous endpoints opt out explicitly with `.AllowAnonymous()` and appear in a reviewed allowlist (login, refresh, health, public metadata). Health probes that must stay anonymous belong on the allowlist too.
- Anonymous means "no authentication", not "no abuse control": keep the rate-limit policies of Rule 10 on every allowlisted endpoint.

### Allowlist test (fails on any unreviewed anonymous endpoint)

```csharp
public sealed class AnonymousEndpointAllowlistTests(ApiFactory factory) : IClassFixture<ApiFactory>
{
    private static readonly HashSet<string> Allowed =
    [
        "POST /auth/login", "POST /auth/refresh", "GET /health/live", "GET /health/ready",
    ];

    [Fact]
    public void Only_allowlisted_endpoints_are_anonymous()
    {
        var anonymous = factory.Services.GetRequiredService<EndpointDataSource>().Endpoints
            .OfType<RouteEndpoint>()
            .Where(e => e.Metadata.GetMetadata<IAllowAnonymous>() is not null)
            .SelectMany(e => (e.Metadata.GetMetadata<IHttpMethodMetadata>()?.HttpMethods ?? ["*"])
                .Select(m => $"{m} /{e.RoutePattern.RawText?.TrimStart('/')}"))
            .ToHashSet();

        Assert.Empty(anonymous.Except(Allowed));   // a new anonymous endpoint needs a reviewed allowlist entry
        Assert.Empty(Allowed.Except(anonymous));   // a stale entry hides a removed or now-protected endpoint
    }
}
```

The second assertion keeps the list honest in both directions. Adjust the route strings to the real endpoints; the test inspects metadata only, so it needs no database.

## 2. Resource-based authorization: load, authorize, act (Rule 23)

```csharp
public sealed class OwnerRequirement : IAuthorizationRequirement;

public sealed class DocumentOwnerHandler : AuthorizationHandler<OwnerRequirement, Document>
{
    protected override Task HandleRequirementAsync(AuthorizationHandlerContext context, OwnerRequirement requirement, Document resource)
    {
        if (context.User.FindFirstValue(ClaimTypes.NameIdentifier) == resource.OwnerId.ToString())
            context.Succeed(requirement);
        return Task.CompletedTask;                       // not succeeded = denied
    }
}

builder.Services.AddSingleton<IAuthorizationHandler, DocumentOwnerHandler>();

static async Task<Results<Ok<DocumentDto>, NotFound>> Get(
    Guid id, ClaimsPrincipal user, AppDbContext db, IAuthorizationService authz, CancellationToken ct)
{
    var document = await db.Documents.AsNoTracking().SingleOrDefaultAsync(d => d.Id == id, ct);   // 1. load
    if (document is null) return TypedResults.NotFound();
    var result = await authz.AuthorizeAsync(user, document, new OwnerRequirement());              // 2. authorize
    return result.Succeeded ? TypedResults.Ok(DocumentDto.From(document)) : TypedResults.NotFound(); // 3. act
}
```

- Always load the resource first, then authorize, then act; never authorize against an id or a client-supplied object.
- Handlers are singletons here: they must not capture a scoped `DbContext`. Pass everything they need on the resource.
- Use resource-based authorization when the decision needs more than the owner id (state, sharing, hierarchy). For a plain owner check, an owner-scoped query (section 3) is simpler and cheaper.
- Reuse the same requirement for read, update and delete, or use `OperationAuthorizationRequirement` with named operations when they differ.

## 3. BOLA / IDOR (OWASP API1:2023) (Rule 23)

- An object id from the route, query or body proves nothing: the caller may not own it. Every query that takes an id also takes the caller's identity.
- Prefer owner-scoped queries: `db.Documents.Where(d => d.Id == id && d.OwnerId == userId)`. Never fetch by id alone and filter in memory.
- Updates and deletes follow the same scope: `ExecuteDeleteAsync` / `ExecuteUpdateAsync` with the owner predicate, or load through the scoped query then mutate.
- List endpoints filter by the caller (or by an authorized scope such as `DataScopeRequirement`), never by a client-supplied owner id.
- Choose the status once per API and keep it consistent:
  - **404 for both "missing" and "not yours"**: does not leak existence; preferred for user-owned objects.
  - **403 for "not yours"**: acceptable when existence is not secret (shared catalogs); never mix 403 and 404 for the same endpoint, because the difference is itself an oracle.
- Responses are ProblemDetails (RFC 9457) with no detail naming the owner or the rule.
- Sequential ids make guessing cheap; GUID/UUID v7 ids reduce guessing but never replace the ownership check.

### Cross-user integration test (one per id-taking endpoint)

Requests from user A must never reach user B's object by read, update or delete.

```csharp
[Fact]
public async Task User_A_cannot_read_update_or_delete_user_B_document()
{
    var documentId = await factory.SeedDocumentAsync(ownerId: UserB);          // real Postgres (Testcontainers fixture)
    var client = factory.CreateClientFor(UserA);

    Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync($"/documents/{documentId}")).StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsJsonAsync($"/documents/{documentId}", Update)).StatusCode);
    Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync($"/documents/{documentId}")).StatusCode);
    Assert.True(await factory.DocumentUnchangedAsync(documentId));              // no side effect either
}
```

Use the Testcontainers PostgreSQL fixture from the testing skill (Rule 18); an InMemory provider cannot prove a scoped query. Assert the same status the API chose in section 3, and that the stored row is unchanged.

## 4. Role checks go through policies, not scattered `IsInRole` (BFLA, OWASP API5:2023)

```csharp
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("ReportsAdmin", p => p.RequireRole("admin", "reports-admin"));   // roles inside a named policy

app.MapGroup("/admin/reports").RequireAuthorization("ReportsAdmin");
```

- Function-level access (who may call this operation) is a policy on the endpoint or group; object-level access (who may touch this row) is sections 2 and 3. A role never substitutes for the second.
- Search the code for `IsInRole(` and `[Authorize(Roles =`: each hit in a handler body is a policy waiting to be named, and each admin-only function (create, delete, export, impersonate) needs its own test with a non-privileged user returning 403.
- Combine requirements inside one policy (`RequireRole` plus a requirement) for AND; register several handlers for one requirement for OR.

## Sources

- [Authorization policies](https://learn.microsoft.com/en-us/aspnet/core/security/authorization/policies), [`SetFallbackPolicy`](https://learn.microsoft.com/en-us/dotnet/api/microsoft.aspnetcore.authorization.authorizationbuilder.setfallbackpolicy), [`EndpointDataSource`](https://learn.microsoft.com/en-us/dotnet/api/microsoft.aspnetcore.routing.endpointdatasource)
- [Resource-based authorization](https://learn.microsoft.com/en-us/aspnet/core/security/authorization/resourcebased)
- OWASP API1:2023 BOLA: https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/
- OWASP API5:2023 BFLA: https://owasp.org/API-Security/editions/2023/en/0xa5-broken-function-level-authorization/
- RFC 9457 Problem Details: https://www.rfc-editor.org/rfc/rfc9457
- Adapted from: [duende-skills aspnetcore-authorization](https://github.com/duendesoftware/duende-skills/blob/ffd906b476ec1580dfbf1e73018ef942c6cf9d9f/skills/aspnetcore-authorization/SKILL.md) (MIT)
