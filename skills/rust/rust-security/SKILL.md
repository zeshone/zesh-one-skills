---
name: rust-security
description: >
  Secure Rust input handling, unsafe code, secrets, cryptography and the Cargo supply chain.
  Trigger: When Rust code parses untrusted input, uses unsafe or FFI, handles secrets, runs processes or changes dependencies.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-security, https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-unsafe, https://github.com/JSBtechnologies/rustkb/tree/f9e8a464b53084a3d75e670e75c7f854e8ce1ba7/skills/rust-security, https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293"
  catalog:
    topics: ["security"]
    descriptionEs: "Protege entradas no confiables, código unsafe, secretos, criptografía y dependencias de Cargo en proyectos Rust."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Use when a Rust change reaches a trust boundary, `unsafe`, secrets, cryptography or dependencies.
Load the [security baseline](../../shared/security/baseline.md) first; it owns scope, evidence and secret-handling rules. This skill adds only the Rust-specific traps.

## Critical Patterns

### Rule 1 — Do: use checked conversions on external numbers; Don't: cast with `as`

Use `try_from` and `checked_*` for lengths, offsets, quantities and money. Set this in binaries that process untrusted input:

```toml
[profile.release]
overflow-checks = true
```

**Why**: `as` truncates silently, and the release profile wraps on overflow by default, so a size check can pass with a wrong value.

### Rule 2 — Do: bound every untrusted input; Don't: let its size drive allocation or indexing

Limit body, collection and decompressed sizes before reading, and set timeouts. Check a declared length against a documented maximum and the remaining input before allocating. Limit recursion depth and the output of decompression, not only its input.
Use `get` rather than indexing or slicing with external values. Use `#[serde(deny_unknown_fields)]` where the contract is closed, and validate through `#[serde(try_from = "...")]`.
**Why**: A reachable panic or allocation is a denial of service even though memory stays safe; deriving `Deserialize` on a validated type bypasses its constructor.

### Rule 3 — Do: confine paths after resolving them; Don't: trust `Path::join`

`Path::join` with an absolute argument discards the base. Reject any component that is not `Component::Normal`, or map an identifier to a server-chosen name.
Do the same for every archive entry; an extraction helper is not a traversal check. When symbolic links are possible, canonicalize and compare with `Path::starts_with`; where others can write to the directory, use a capability-based directory API because check-then-open is a race.
**Why**: `base.join(user_input)` can return `/etc/passwd` without containing `..`.

### Rule 4 — Do: pass process arguments separately; Don't: build a shell line

Use `Command::new(program).arg(value)` with a fixed program. Reject values with a leading `-`, or add `--` before them when the tool supports it, and avoid `sh -c`, `cmd /C` and batch files with external data.
**Why**: `Command` skips the shell, but option injection still works and Windows batch files re-parse their arguments.

### Rule 5 — Do: wrap secrets in a redacting type; Don't: derive `Debug` on them

Use `secrecy` or a newtype with a manual redacted `Debug`, and no `Serialize`. Check `#[derive(Debug)]` on configuration structs, `tracing` fields (`#[instrument(skip(...))]`) and error text.
Zeroizing is defense in depth: it does not reach copies made by moves, reallocation or the operating system.
**Why**: One `{:?}` in a log line exposes every derived field.

### Rule 6 — Do: use maintained cryptography; Don't: compare or generate secrets with ordinary tools

Hash passwords with `argon2` in PHC format, compare tokens and MACs with `subtle` or the library's verify function, and take key material from the operating system generator.
Read [crypto and secrets](references/crypto-and-secrets.md) before choosing algorithms, storing keys or rotating them. Prefer the project's existing TLS stack. Never ship `danger_accept_invalid_certs`, not even behind a runtime flag.
**Why**: `==` returns early on the first difference, and seeded or fast generators are predictable.

### Rule 7 — Do: justify and isolate `unsafe`; Don't: use it to bypass the type system

Accept it for FFI, a sound new abstraction or a measured need. Keep it in a small module with a safe API, one unsafe operation per block with a `// SAFETY:` comment stating why its preconditions hold, and `unsafe_op_in_unsafe_fn` denied.
Review the whole module that owns the invariant, including its safe helpers. Guard with `assert!`, not `debug_assert!`.
Reject `transmute` for lifetimes or enums, and `unsafe impl Send` or `Sync` that only silences an error.
Run the affected tests under Miri when its nightly toolchain is available; it reports only executed paths and does not run most foreign code. Name every unsafe path that no tool executed.
**Why**: A safe function that can cause undefined behavior from any safe caller is unsound, however unlikely the input.

### Rule 8 — Do: treat a build as code execution; Don't: open untrusted crates casually

`build.rs` and procedural macros run with your privileges during `cargo check`, `cargo build` and usually when an editor's language server loads the project.
Vet every package that is new in the `Cargo.lock` diff, transitive ones included, before any compile: exact name, publisher, age, features, build script and macro source, read from the published package rather than the repository.
Until then, keep the language server closed on that workspace. `cargo metadata` and `cargo tree` do not run package code. Adding a crate needs explicit approval.
**Why**: Reviewing only runtime code misses the step that reaches developer machines and CI credentials.

### Rule 9 — Do: lock and audit dependencies; Don't: resolve afresh in CI

Commit `Cargo.lock` for applications and use `--locked` in CI. Run the project's `cargo audit` or `cargo deny` check for advisories, sources and licenses.
Run `cargo deny` from the workspace root and treat a warning that it uses the default config as a failure: the project policy did not run. An argument or parse error is not a pass either.
Never ignore a malicious-package advisory; its code has already run, so stop builds and escalate.
Record each ignored advisory with a reason, an owner and a review date. From Cargo 1.100, a minimum publish age can delay freshly published versions.
**Why**: An advisory match is a lead: confirm that the vulnerable function and features are reachable before stating impact.

## Constraints & Tradeoffs

- `overflow-checks` turns wrong values into panics. Pair it with Rule 2 so that a request fails, not the service.
- Miri, `cargo audit` and `cargo deny` may need installation or network access; ask first and report checks not run.
- SQL injection rules belong to [rust-data-access](../rust-data-access/SKILL.md).

## Anti-Patterns

- "It is Rust, so it is safe": authorization, injection, races and logic flaws remain.
- Using `catch_unwind` as the main protection against malformed input.
- `std::env::set_var` at runtime to pass secrets; it is unsafe in edition 2024 because of concurrent readers.

## Progressive Disclosure

- Read [crypto and secrets](references/crypto-and-secrets.md) for passwords, tokens, encryption, TLS or secret lifetime.
- Load [application checks](../../shared/security/application-checks.md) for authentication, authorization or input changes.
- Load [delivery checks](../../shared/security/delivery-checks.md) for dependency, container or CI changes.
- Read [rust-migration](../rust-migration/SKILL.md) for the FFI contract.

## Resources

- [Nomicon](https://doc.rust-lang.org/nomicon/) · [Path::join](https://doc.rust-lang.org/std/path/struct.Path.html#method.join) · [Command](https://doc.rust-lang.org/std/process/struct.Command.html) · [Miri](https://github.com/rust-lang/miri)
- [RustSec](https://rustsec.org) · [cargo-deny](https://embarkstudios.github.io/cargo-deny/) · [Publish age](https://doc.rust-lang.org/cargo/reference/resolver.html#publish-age) · [secrecy](https://docs.rs/secrecy) · [subtle](https://docs.rs/subtle) · [argon2](https://docs.rs/argon2)
- Distilled from: [po4yka rust-security](https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-security) · [po4yka rust-unsafe](https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-unsafe) · [rustkb rust-security](https://github.com/JSBtechnologies/rustkb/tree/f9e8a464b53084a3d75e670e75c7f854e8ce1ba7/skills/rust-security) · [Microsoft Rust Guidelines](https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293)

## Changelog

- 1.0 (2026-12-21): Initial Rust-specific security rules.
