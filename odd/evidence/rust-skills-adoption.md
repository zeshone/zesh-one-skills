# Rust skills adoption evidence
These checks validate instruction text, links, routes and catalog metadata, not Rust code, Cargo, a database or model behavior. Scope: [task document](../tasks/rust-skills.md).

## Method
Four read-only probes shared one goal with different framings: source inventory and need-first (Claude), skeptical engineer and distiller (Pi through `pi-host`). They were told not to read the local drafts. All four concluded that no candidate should be added unchanged. The parent then read these pinned files directly: po4yka `rust-database`, `rust-security`, `rust-performance`, `rust-port`, `rust-discipline` and `rust-unsafe`; rewrite-rs `port-to-rust`; luckberonne `other-languages-to-rust` and part of `rust-parity-testing`; rustkb `rust-security`; excerpts of rust-powers `sea-orm-postgres`; and twelve Microsoft guidelines. Most upstream `references/` files were not read.

## Verified against primary sources (2026-12-21/22)
- Rust stable 1.100.1 (channel manifest); edition 2024 since 1.85; minimum publish age and Cargo lints in the 1.100 release notes.
- SQLx 0.9.1: `SqlSafeStr`, `AssertSqlSafe`, `.sqlx` offline metadata, unchecked bind nullability, queued rollback on drop (`Transaction` source), and the fix for a transaction dropped during `BEGIN` (changelog #3980).
- Tokio `spawn_blocking` and `select!` cancellation safety; `catch_unwind` limits; Cargo profile defaults.
- Diesel nested transactions as savepoints and `sql_query` binding; SeaORM `DbErr::sql_err` and transaction closures; .NET `bool` marshalling, `SafeHandle`, `GC.KeepAlive` and `LibraryImport`.

- `cargo-deny` falls back to its default config with a warning (upstream `cfg.rs`). All 75 cited URLs returned HTTP 200.

## Checks observed
- Contract `node tools/test-rust-instructions.js`: RED 0/18 before the drafts; RED 16/24 after adding the distilled rules and before writing them; GREEN 24/24. After the native review: RED 24/26, GREEN 26/26.
- `TestDetectRustManifest`: failed with empty scopes before the CLI change, then passed; `go test ./cli/...` ok.
- `npm run verify`: exit 0.

## Native review
`review-647a8ecfbb401048` (risk, readability, reliability) over the first two commits: approved and acknowledged, no blocking findings. Its non-blocking findings were fixed afterwards: Python missing from the migration trigger, `unwrap_used` failing in tests under the prescribed command, references left out of the excluded-source check, and an undercounted snippet total.

## Discarded or not adapted
- No license file: `actionbook/rust-skills`, `melonask/sqlx-skills`. Share-alike or copyleft: `trailofbits/skills` (CC-BY-SA-4.0), `AnalyseDeCircuit/oxideterm` (GPL-3.0).
- Claims rejected: `sqlx.toml` replacing `.sqlx` (beagle), every panic across `extern "C"` being undefined behavior (rewrite-rs), and unsupported speedup figures.

## Limits
- No Rust toolchain is installed on the authoring machine. The three TOML snippets and inline Rust fragments were not compiled.
- Taken from the pinned sources or general knowledge without a separate primary check: the Criterion exit code and Diesel `AsChangeset` handling of `None`.
- No model observations were run, so no behavioral gain is claimed.
