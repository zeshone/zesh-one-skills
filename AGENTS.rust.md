# Rust Domain Agent Guide (services, CLIs, libraries, native modules)

## Scope
Use this file when a project contains a `Cargo.toml` or an explicit request to write or migrate code to Rust. Inspect the pinned toolchain, edition, `rust-version`, workspace members, features and `Cargo.lock` first; they are the baseline for existing code. This guide does not authorize installing toolchains or Cargo tools, adding dependencies, running database migrations, publishing crates or deploying: each requires explicit user approval. For new structural choices, use the [shared selection procedure](skills/shared/architecture-selection.md). If a domain skill conflicts with this file, the skill wins.

Crate APIs change between minor versions. Verify API and configuration claims against the locked version's documentation before stating them.

## Always-on security baseline
Load [the shared security baseline](skills/shared/security/baseline.md) at the start of every development task. Load matching [application checks](skills/shared/security/application-checks.md) or [delivery checks](skills/shared/security/delivery-checks.md) only for affected boundaries, and [rust-security](skills/rust/rust-security/SKILL.md) when a change reaches untrusted input, `unsafe`, FFI, secrets, cryptography, processes or dependencies. Preserve existing controls.

Copy `skills/shared/` with this domain and adjust paths when installed elsewhere. The host must actually load these references; links are not automatic activation or isolation.

## Mandatory Skill Routing (load first, when applicable)

| Work Type | Skill |
|---|---|
| Rust code, public APIs, errors, lints, async ownership, tests, Cargo manifests | [rust-conventions](skills/rust/rust-conventions/SKILL.md) |
| Porting or replacing C#, TypeScript, Python, Go, C or C++ code, or calling Rust from it | [rust-migration](skills/rust/rust-migration/SKILL.md) |
| Untrusted input, `unsafe`, FFI, secrets, cryptography, processes, dependency changes | [rust-security](skills/rust/rust-security/SKILL.md) |
| Measured slowness, benchmarks, blocking or unbounded async work, release profiles | [rust-performance](skills/rust/rust-performance/SKILL.md) |
| Queries, transactions, pools, schema migrations and database tests | [rust-data-access](skills/rust/rust-data-access/SKILL.md) |
| CLI commands, flags, help, exit codes and streams | [cli-design](skills/shared/cli-design/SKILL.md) plus `rust-conventions` |
| Bug reproduction, diagnosis, regression investigation | [diagnosing-bugs](skills/shared/diagnosing-bugs/SKILL.md) |
| PR preparation/review | `github-pr` |

## Operational Defaults
- Run the project's own commands first. Otherwise use `cargo fmt --check`, `cargo clippy --workspace --all-targets --locked -- -D warnings` and `cargo test --workspace --locked`.
- Vet new packages before the first build: build scripts and procedural macros run at compile time.
- Verify the release artifact when the change affects overflow, panic strategy, native libraries or a supported target.
- A narrow edit does not require a full workspace audit. Report checks that could not run.

## Non-Negotiables
- Do not add `unsafe` to satisfy the borrow checker.
- Do not raise the edition, `rust-version` or a major dependency as a side effect of another task.
- Do not apply migrations to shared databases, publish crates or deploy without explicit user approval.
