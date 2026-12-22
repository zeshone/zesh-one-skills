---
name: rust-conventions
description: >
  Apply code-level Rust conventions for toolchain policy, lints, errors, API types, async ownership and tests.
  Trigger: When writing, reviewing or refactoring .rs files, Cargo.toml, workspace lints or Rust public APIs.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-discipline, https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293, https://github.com/leonardomso/rust-skills/tree/0e94a9e517cb2539bfd30694f5d785f610c27374, https://github.com/apollographql/skills/tree/7bb6475737811c4e20d6cee177d582b091ad44e0/skills/rust-best-practices"
  catalog:
    topics: ["framework"]
    descriptionEs: "Aplica convenciones de Rust para toolchain, lints, errores, tipos de API, propiedad en código asíncrono y pruebas."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Use when creating, changing or reviewing Rust code or Cargo manifests.
Load the [security baseline](../../shared/security/baseline.md). For ports from another language use [rust-migration](../rust-migration/SKILL.md).

## Critical Patterns

### Rule 1 — Do: read the toolchain policy first; Don't: write for the newest compiler

Check `rust-toolchain.toml`, `edition`, `rust-version`, workspace members, feature flags and the committed `Cargo.lock` before using an API.
New crates default to edition 2024 with an explicit `rust-version`. Raising either in an existing crate is a separate, approved change:
`cargo fix --edition` rewrites syntax but does not prove that changed temporary scopes and drop order are safe.
**Why**: An API newer than `rust-version` compiles locally and breaks consumers on the declared minimum.

### Rule 2 — Do: declare lints once in the workspace; Don't: assume members inherit them

```toml
# Workspace root Cargo.toml
[workspace.lints.rust]
unsafe_code = "deny"

[workspace.lints.clippy]
all = { level = "warn", priority = -1 }
await_holding_lock = "deny"
unwrap_used = "warn"

# Every member Cargo.toml
[lints]
workspace = true
```

Enforce with `cargo fmt --check` and `cargo clippy --workspace --all-targets --locked -- -D warnings` over the project's supported feature sets.
That command also lints tests, so put `allow-unwrap-in-tests = true` in `clippy.toml` when `unwrap_used` is on; it covers test functions and `#[cfg(test)]` code.
Add `--all-features` only when the features are designed to combine. Suppress narrowly with `#[expect(lint, reason = "...")]`, not `#[allow]`.
**Why**: A member without the `[lints]` table silently skips the policy; `expect` warns when a suppression goes stale.

### Rule 3 — Do: return typed errors from libraries; Don't: erase what callers must handle

Use `thiserror` enums or structs in crates others call, and `anyhow` with context only at the application edge. Propagate with `?` and keep the source.
Do not both embed a source in the `Display` text and return it from `source()`: chain printers then show it twice.
Log an error once, where it is handled.
**Why**: Callers cannot branch on an erased error, and matching message text is not a contract.

### Rule 4 — Do: panic only for broken invariants; Don't: use panics as control flow

Input, I/O and configuration failures return `Result`. Outside tests, replace `unwrap()` with handling or with `expect("<invariant that holds>")`.
State the poison policy at each `lock()`: `expect("<name> mutex poisoned")` to stop, or recover only after revalidating the data.
**Why**: Under `panic = "abort"` one panic ends the process, whatever the caller planned.

### Rule 5 — Do: encode validity in types; Don't: pass interchangeable primitives

Wrap identifiers, units and validated input in a newtype with a private field and a fallible constructor. Replace flag combinations with an enum.
Match crate-private enums without a `_ =>` wildcard, so that a new variant fails to compile where it is not handled.
Mark public enums and structs that will grow `#[non_exhaustive]` in their first release; adding it later is a breaking change. Keep third-party types out of public signatures unless interoperability requires them.
**Why**: Public fields and exposed dependency types turn internal changes into breaking releases.

### Rule 6 — Do: borrow to read and take ownership to store; Don't: clone to silence the borrow checker

Accept `&str`, `&[T]` or `&Path` for reading and an owned value when the function keeps it. When a clone removes a compiler error, first check who should own the value.
Return `&[T]` plus named operations rather than `&mut Vec<T>`, which exposes the container and lets callers break its invariants.
`Arc::clone(&x)` for deliberate sharing is fine; `Arc<Mutex<T>>` everywhere is a design signal.
**Why**: Hidden clones cost allocations and can leave two diverging copies of one state.

### Rule 7 — Do: give every task an owner; Don't: fire and forget

Dropping a Tokio `JoinHandle` detaches the task and hides its panic. Track tasks in a `JoinSet` or keep the handle, and define shutdown.
Never hold a `std::sync::MutexGuard` across `.await`; narrow the scope or move the state behind one owning task.
Before placing a future in `select!` or a timeout, check its cancellation safety: a losing future is dropped at its last `.await`.
**Why**: Partial writes, lost messages and deadlocks here compile cleanly and pass happy-path tests.

### Rule 8 — Do: keep the surface small; Don't: add traits or features speculatively

Default to private or `pub(crate)`. Introduce a trait for a real second implementation or test boundary, not for every struct.
Cargo features must be additive: enabling one never removes or changes an existing public item.
For a published crate, run `cargo semver-checks` when it is installed and still review by hand a concrete parameter that became generic.
**Why**: Cargo unifies features across the graph, so an exclusive feature can break an unrelated dependent.

### Rule 9 — Do: test through the public interface; Don't: only assert `is_ok()`

Assert the value or the exact error variant plus side effects. Keep unit tests beside the code and contract tests in `tests/`.
Run doc tests explicitly when using a runner that skips them, such as `cargo nextest`.
**Why**: `is_ok()` passes with a wrong result, and skipped doc tests let published examples rot.

## Constraints & Tradeoffs

- This skill does not authorize installing toolchains, adding dependencies or raising the edition; follow existing project choices first.
- `unsafe_code = "deny"` lets a dedicated FFI crate opt out locally; `forbid` cannot be overridden. Unsafe rules belong to [rust-security](../rust-security/SKILL.md).
- For new crate or module boundaries, use the [architecture selection procedure](../../shared/architecture-selection.md).

## Anti-Patterns

- One global error enum shared by unrelated operations.
- `#![deny(warnings)]` in source: a newer compiler then breaks the build. Deny warnings in CI instead.
- Mixing async runtimes, or starting a runtime inside a library.
- Relying on `Drop` for correctness: `mem::forget`, reference cycles and aborts skip it.

## Progressive Disclosure

- Read [rust-performance](../rust-performance/SKILL.md) only with a measured problem or a stated budget.
- Read [rust-data-access](../rust-data-access/SKILL.md) when the change touches a database.

## Resources

- [Rust API Guidelines](https://rust-lang.github.io/api-guidelines/checklist.html) · [Edition guide](https://doc.rust-lang.org/edition-guide/rust-2024/index.html) · [Workspace lints](https://doc.rust-lang.org/cargo/reference/workspaces.html#the-lints-table) · [rust-version](https://doc.rust-lang.org/cargo/reference/rust-version.html)
- [Features](https://doc.rust-lang.org/cargo/reference/features.html) · [Tokio cancellation safety](https://docs.rs/tokio/latest/tokio/macro.select.html#cancellation-safety)
- Distilled from: [po4yka rust-discipline](https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-discipline) · [Microsoft Rust Guidelines](https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293) · [leonardomso rust-skills](https://github.com/leonardomso/rust-skills/tree/0e94a9e517cb2539bfd30694f5d785f610c27374) · [Apollo Rust best practices](https://github.com/apollographql/skills/tree/7bb6475737811c4e20d6cee177d582b091ad44e0/skills/rust-best-practices)

## Changelog

- 1.0 (2026-12-21): Initial first-party conventions.
