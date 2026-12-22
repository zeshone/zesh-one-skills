---
name: rust-data-access
description: >
  Implement Rust database access with bound queries, explicit transactions, sized pools, reviewed migrations and real-database tests.
  Trigger: When Rust code uses SQLx, Diesel, SeaORM, tokio-postgres or rusqlite, or changes queries, pools or migrations.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-database, https://github.com/DenysMoskalenko/rust-powers/tree/6c61cae742285b30e55d2d0b8fd6524d23b5f333/skills/sea-orm-postgres"
  catalog:
    topics: ["data-access"]
    descriptionEs: "Implementa acceso a datos en Rust con consultas parametrizadas, transacciones explícitas, pools dimensionados, migraciones revisadas y pruebas con una base de datos real."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Use when Rust code reads or writes a relational database, or changes its schema, pool or data tests.
Load the [security baseline](../../shared/security/baseline.md). Specific API names below are from SQLx 0.9; the rules apply to any driver.

## Critical Patterns

### Rule 1 — Do: keep the installed data stack; Don't: introduce a second one

Inspect the versions of Diesel, SeaORM, SQLx or the direct driver, their enabled features and the database engine. Follow the existing choice.
For a new project with no decision, recommend SQLx for async SQL-first access, state one alternative and wait for the user to choose.
For Diesel or SeaORM read [the ORM reference](references/diesel-and-seaorm.md).
**Why**: Two stacks mean two pools, two migration histories and transactions that cannot be shared.

### Rule 2 — Do: bind every value; Don't: format SQL

Use query macros or `.bind(...)`, and `QueryBuilder::push_bind` for variable lists. Identifiers and sort directions cannot be bound: map them through an allowlist to fixed fragments.
SQLx 0.9 accepts `&'static str` directly and requires `AssertSqlSafe` for built strings. Review each use as a security exception, never as a way to fix a compile error.
**Why**: That wrapper is a promise by the author; it does not check or escape anything.

### Rule 3 — Do: check queries against the real schema; Don't: assume the macros prove everything

Prefer `query!` and `query_as!` for fixed SQL. Commit the `.sqlx` directory, build CI without `DATABASE_URL`, and run `cargo sqlx prepare --check` against a migrated database.
Bound parameters are not checked for nullability: `None` into a `NOT NULL` column compiles and fails at runtime.
**Why**: Stale metadata lets CI approve a query that the current schema rejects.

### Rule 4 — Do: separate rows from domain types; Don't: expose the table

Select named columns into a row struct and convert with `TryFrom` into the validated domain type. Never return a row holding credentials or internal fields from an API.
Use a decimal type for `NUMERIC` money, never `f64`, and `timestamptz` with an offset-aware type for instants.
`fetch_optional` and `fetch_one` ignore extra rows; enforce uniqueness in the schema when it matters.
**Why**: `SELECT *` plus one shared struct turns each new column into an API change or a leak.

### Rule 5 — Do: give each transaction one owner; Don't: let helpers open their own

The use case begins it, passes `&mut *tx` to every query and calls `commit()` explicitly. An uncommitted SQLx transaction rolls back when dropped, but the rollback is queued and runs when the connection is next used; call `rollback()` when you need it done now.
Run no HTTP calls, queue publishing or user waits inside it. To publish after a write, insert an outbox row in the same transaction and let a separate idempotent process send it. A helper that takes the pool instead of the connection silently runs outside the transaction.
**Why**: A forgotten commit returns success to the caller and persists nothing.

### Rule 6 — Do: plan for cancellation; Don't: assume a dropped future stopped the statement

Timeouts, `select!` and client disconnects drop futures mid-operation. Require SQLx 0.9.0 or later where `begin()` can be cancelled: earlier versions could return a connection with an open transaction to the pool.
Carry one deadline through acquisition and queries, and set a server-side statement timeout below it. Test a cancel before the first write and before commit.
**Why**: Later requests can write into a leaked transaction, report success and lose the data.

### Rule 7 — Do: retry whole transactions selectively; Don't: retry a statement or an unknown result

Retry serialization failures (`40001`) and deadlocks (`40P01`) from the start of the transaction, with a limit, jitter and the connection released during the wait. Match exact codes, not a class prefix or message text.
A connection lost during `commit()` is ambiguous, an unknown outcome rather than a failure: use an idempotency key or read the state back before repeating.
**Why**: Blind retries duplicate payments and orders.

### Rule 8 — Do: translate expected database errors; Don't: return `sqlx::Error` to callers

Convert known constraints into domain errors with `as_database_error()`, `is_unique_violation()` and the constraint name. Keep unknown errors as internal failures with their source, without exposing SQL or values.
**Why**: Checking for existence before inserting is a race; the constraint is the authority.

### Rule 9 — Do: create one sized pool per process; Don't: open one per request

Clone the pool handle; it is reference counted. Size `max_connections` so that the total across all instances, workers and migration jobs stays below the server limit, counting old and new instances together during a rolling deploy. Set `acquire_timeout` and close the pool on shutdown.
Never acquire a second connection while holding one.
**Why**: Raising the pool size on every instance moves the queue into the database, and nested acquisition deadlocks under load.

### Rule 10 — Do: fetch what is used; Don't: loop queries or collect unbounded rows

Replace per-row queries with a join or a set parameter such as `= ANY($1)`. Page by key, and use `fetch` streams for exports; a stream holds its connection until it ends.
Check the plan with representative data before adding an index. `EXPLAIN ANALYZE` executes the statement, so never use it on writes outside a disposable database.
**Why**: A query that is fast on ten rows hides both the N+1 and the missing index.

### Rule 11 — Do: deliver migrations as a reviewed step; Don't: run them at startup

Never edit an applied migration; add a new one. Split breaking changes into expand, backfill and contract so that old and new binaries can coexist.
Applying them to a shared or production database needs explicit user approval, a backup or recovery plan and the exact target.
**Why**: Starting instances would compete for schema changes, and the service would need schema-owner privileges.

### Rule 12 — Do: test on the real engine; Don't: replace PostgreSQL with SQLite or mocks

Use `#[sqlx::test]` or a container with the production engine's major version. Cover the constraint, the rollback and the conflict, not only the insert.
`#[sqlx::test]` creates and drops databases on the server in `DATABASE_URL` with elevated privileges: confirm that the server is disposable before running it.
**Why**: Types, locking and constraint errors differ between engines, and a wrong URL points destructive setup at shared data.

## Constraints & Tradeoffs

- Compile-time checks need schema metadata at build time. For runtime-built queries, cover each variant with a test.
- `rusqlite` and synchronous Diesel block: isolate them as described in [rust-performance](../rust-performance/SKILL.md).
- Do not add a repository trait per table. Introduce a port when the domain needs isolation or a real second adapter.

## Anti-Patterns

- Holding a transaction or connection across an external call.
- Printing the connection string in a startup log or an error.
- Using `unwrap()` on a decoded column that can be null.

## Progressive Disclosure

- Read [Diesel and SeaORM](references/diesel-and-seaorm.md) when the project uses either ORM.
- Read [rust-security](../rust-security/SKILL.md) for connection secrets and untrusted input.
- Read [rust-conventions](../rust-conventions/SKILL.md) for error types and cancellation.

## Resources

- [SQLx query!](https://docs.rs/sqlx/latest/sqlx/macro.query.html) · [AssertSqlSafe](https://docs.rs/sqlx/latest/sqlx/struct.AssertSqlSafe.html) · [Transaction](https://docs.rs/sqlx/latest/sqlx/struct.Transaction.html) · [PoolOptions](https://docs.rs/sqlx/latest/sqlx/pool/struct.PoolOptions.html) · [sqlx::test](https://docs.rs/sqlx/latest/sqlx/attr.test.html)
- [Diesel guides](https://diesel.rs/guides/) · [SeaORM](https://www.sea-ql.org/SeaORM/) · [PostgreSQL error codes](https://www.postgresql.org/docs/current/errcodes-appendix.html) · [EXPLAIN](https://www.postgresql.org/docs/current/sql-explain.html)
- Distilled from: [po4yka rust-database](https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-database) · [rust-powers sea-orm-postgres](https://github.com/DenysMoskalenko/rust-powers/tree/6c61cae742285b30e55d2d0b8fd6524d23b5f333/skills/sea-orm-postgres)

## Changelog

- 1.0 (2026-12-21): Initial data-access rules.
