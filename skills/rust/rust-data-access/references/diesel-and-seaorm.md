# Diesel and SeaORM specifics

Read when the installed stack is Diesel, `diesel-async` or SeaORM. The rules of the parent skill still apply; confirm names against the locked version.

## Diesel

- Synchronous Diesel blocks its thread. In an async service run the whole unit of work, including pool acquisition, inside one `spawn_blocking` call, or use `diesel-async` when the project already does. Do not mix both on the same path.
- `connection.transaction(|conn| ...)` commits on `Ok` and rolls back on `Err`. A nested call becomes a savepoint, so an inner success is still undone by an outer failure.
- Pass the closure's `conn` to every helper. A helper that takes the pool works outside the transaction.
- `sql_query` is not checked against the schema. Bind values with `.bind::<SqlType, _>(...)`, and test each row type it loads.
- Regenerate `schema.rs` with the project's CLI version after a migration, and review the diff rather than editing it by hand.
- Derive `Selectable` and select with `as_select()`, so that column order cannot silently mismatch a `Queryable` struct.
- In an `AsChangeset` struct a `None` field means "leave unchanged" by default, not "set to null". Decide which one the operation needs.

## SeaORM

- Check the major version first: 2.0 renamed and restructured APIs, and most published examples still target 1.x.
- Write operations as `async fn f<C: ConnectionTrait>(db: &C, ...)`, so that they compose inside a transaction. A parameter of type `&DatabaseConnection` prevents that.
- Set only the changed fields on an `ActiveModel`; the rest stay `NotSet`. Do not build an update from a complete client payload.
- Loading related rows in a loop is an N+1. Page the parents in a deterministic order, load the children for that page, and assert the statement count in a test.
- Map constraint violations through `DbErr::sql_err()`, not by matching message text.
- Generate entities from the migrated schema. Do not let entity definitions and migrations become two sources of truth.

## Migrations for both

- PostgreSQL `CREATE INDEX CONCURRENTLY` cannot run inside a transaction. Put it alone in a migration with the tool's transaction wrapper disabled, and plan how to remove an invalid index if it fails.
- Embedding migrations in the binary does not require running them at startup. Keep a separate, approved command or job.
- Review the lock taken by each statement against the production table size, and set a lock timeout.

## Resources

- [Diesel connection](https://docs.rs/diesel/latest/diesel/connection/trait.Connection.html) · [sql_query](https://docs.rs/diesel/latest/diesel/fn.sql_query.html) · [AsChangeset](https://docs.rs/diesel/latest/diesel/query_builder/trait.AsChangeset.html) · [diesel-async](https://docs.rs/diesel-async) · [SeaORM transactions](https://docs.rs/sea-orm/latest/sea_orm/trait.TransactionTrait.html) · [CREATE INDEX](https://www.postgresql.org/docs/current/sql-createindex.html)
