# EF Core query review (Npgsql / PostgreSQL)

Read when writing, tuning or reviewing queries, or when [dotnet-code-review](../../dotnet-code-review/SKILL.md) reaches the persistence dimension. Report only what the source or a captured log proves; a source review identifies risks, it does not prove a faster plan.

## Evidence first

- Trace each query to the point it executes (`ToListAsync`, `FirstAsync`, `foreach`, `Count`); a helper returning `IEnumerable<T>` may already have switched to in-memory LINQ.
- Count round trips per operation, including writes hidden behind helpers, audit hooks or progress callbacks.
- When execution is available, capture SQL with `LogTo` or the `Microsoft.EntityFrameworkCore.Database.Command` category and tag hot queries with `.TagWith(...)`; compare statement counts before and after a change.
- No index finding from one file: check model configuration, migrations or an `EXPLAIN (ANALYZE)` plan first.
- When every pattern is sound, say so; do not manufacture a finding.

## Checklist

| Check | Finding when | Typical fix |
|---|---|---|
| N+1 | A navigation is read inside a loop or during serialization | `.Select()` projection or `Include` in one query; lazy loading stays off |
| Projection | Full entities loaded for a read-only response | Project to the DTO; load tracked entities only to write them back |
| Tracking | Read-only entity results tracked | `AsNoTracking()`; scalar-only projections have nothing to track |
| Unbounded reads | A list endpoint has no filter or `Take` | Filter, order and cap; return a page |
| Pagination | Deep `Skip`/`Take` pages on large tables | Switch to keyset pagination on a unique, indexed ordering key; offset stays only where random page access is a requirement |
| Ordering | `Skip`/`Take` without a unique stable order, or a second `OrderBy` replacing the first | Unique order key; `ThenBy` for secondary keys |
| Cartesian explosion | Several sibling collection `Include`s | Narrow projection, or `AsSplitQuery()` when consistency allows |
| Index-hostile predicates | `ToLower()`/`ToUpper()` or functions on the column in `Where` | Store a normalized column, use a `citext` column or a matching collation; use `EF.Functions.ILike` only with a supporting index |
| Substring search | `Contains(term)` on large text expecting index use | Trigram (`pg_trgm`) or full-text search design, disclosed as a behavior choice |
| Collection parameters | `ids.Contains(x.Id)` with large or variable lists | Inspect the SQL Npgsql actually emits; do not apply SQL Server `OPENJSON` advice |
| Raw SQL | Interpolated strings in `FromSqlRaw`/`ExecuteSqlRaw` | `FromSql`/`SqlQuery` interpolation or explicit `NpgsqlParameter`s |
| Bulk writes | Per-row load-modify-save for large simple updates | `ExecuteUpdateAsync`/`ExecuteDeleteAsync`, preserving concurrency tokens, audit records and transaction scope |
| Context overlap | Two operations started on one `DbContext` before awaiting | Await sequentially, or one context per concurrent operation from a factory |
| Change tracker growth | Long imports keep every saved entity tracked | Batch, then `ChangeTracker.Clear()` on a context the import owns |

## Npgsql specifics that agents get wrong

- PostgreSQL arrays, `jsonb` and range mappings need a real-PostgreSQL test (Testcontainers); InMemory accepts them without enforcing anything.
- Npgsql 10 translates `arrayColumn.Contains(value)` as `value = ANY(arrayColumn)` instead of `@>`; when a GIN index over the array exists, model that index in EF so the provider keeps the index-friendly `@>` form, and compare plans before and after the upgrade.
- SQLSTATE codes (`23505`, `23514`, `P0001`) map to typed `Result` cases through the single exception mapper, not through string matching on messages.
- `ExecuteUpdateAsync` and `ExecuteDeleteAsync` run immediately: they do not refresh tracked entities and are not part of a later `SaveChangesAsync` unless an explicit transaction wraps both.
- Index additions ship as a reviewed migration; never apply it from a review or at startup.

## Sources

- [Efficient querying](https://learn.microsoft.com/ef/core/performance/efficient-querying)
- [What's new in EF Core 10](https://learn.microsoft.com/ef/core/what-is-new/ef-core-10.0/whatsnew)
- [Npgsql EF Core provider](https://www.npgsql.org/efcore/)
- Adapted from `dotnet/skills` `optimizing-ef-core-queries` (MIT, .NET Foundation and Contributors) at `39efde2d4369230af3e5f430c8c65d79e5287ea9`, rewritten for Npgsql and the house rules.
