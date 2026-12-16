# Outbound resilience and cache consistency

Read when adding or reviewing an outbound HTTP client with retries, or when a measured need justifies `HybridCache` or a distributed cache. The performance skill's measured-need gate still applies: this file covers correctness once a cache or retry exists.

## Retries on outbound HTTP

- `AddStandardResilienceHandler()` retries **all** HTTP methods by default. For clients that send `POST`, `PUT`, `PATCH` or `DELETE`, call `options.Retry.DisableForUnsafeHttpMethods()`, or `DisableFor(...)` for a narrower list.
- Keep retries on an unsafe method only when the remote operation is idempotent by contract (for example an idempotency key the server deduplicates); write that reason next to the configuration.
- Timeouts and the circuit breaker stay on even when retries are off.
- Prove it with a test that makes the first attempt fail after the remote side applied the write, then asserts a single side effect.
- [Build resilient HTTP apps](https://learn.microsoft.com/dotnet/core/resilience/http-resilience)

## HybridCache correctness

| Check | Finding when | Fix |
|---|---|---|
| Key scope | The key omits the user, tenant, role or culture the value depends on | Include every input that changes the value; never cache per-user data under a shared key |
| Invalidation timing | Eviction runs before the database transaction commits | Remove after a successful commit; a rollback must not leave a fresh-looking stale value |
| Tag semantics | Code assumes `RemoveByTagAsync` deletes entries | Tag removal is logical: entries created before the call are treated as misses, then expire normally |
| Multi-node staleness | Several instances run and the local (L1) cache holds mutable data | Invalidation does not reach other servers' in-memory caches: keep `LocalCacheExpiration` short or skip L1 for that data |
| Shared secondary cache | Instances are expected to share entries but only `AddDistributedMemoryCache` is registered | Register an out-of-process `IDistributedCache` (for example Redis) or accept per-instance caching explicitly |
| Sensitive values | Tokens, session-validation results or secrets are cached | Do not cache values that must be revocable immediately or that would leak if the cache is shared |
| Serialization | Cached types change shape between deployments | Version the key or the payload when the cached type changes |

- Prove invalidation with a test that writes, invalidates, and reads the new value through the public path.
- [HybridCache library in ASP.NET Core](https://learn.microsoft.com/aspnet/core/performance/caching/hybrid)
