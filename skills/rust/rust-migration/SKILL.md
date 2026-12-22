---
name: rust-migration
description: >
  Plan and verify an incremental migration of existing code to Rust, preserving behavior across the language boundary.
  Trigger: When porting, rewriting or replacing C#, TypeScript, Python, Go, C or C++ code with Rust, or exposing Rust through FFI.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/rewrite-rs/skills/tree/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-to-rust, https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-port, https://github.com/luckberonne/rewrite-it-in-rust/tree/1b0f9edc307a6c171a1d517955e54b08a24ff20f/skills/rust-parity-testing, https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293/src/guidelines/ffi"
  catalog:
    topics: ["framework"]
    descriptionEs: "Planifica y verifica la migración incremental de código existente a Rust, conservando el comportamiento y la posibilidad de revertir."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Use to assess, plan, implement or review a port to Rust. For Rust edition upgrades use [rust-conventions](../rust-conventions/SKILL.md).
Load the [security baseline](../../shared/security/baseline.md). An assessment request authorizes no code, toolchain install or deployment.

## Critical Patterns

### Rule 1 — Do: demand a measurable reason; Don't: port for the language itself

Record the problem, its current measurement and the target: latency, memory, startup, a memory-safety defect class or a distribution constraint.
Compare against fixing the existing code. If I/O or queries dominate the time, say that Rust will not solve it.
**Why**: Without a target there is no point at which the migration is finished or should stop.

### Rule 2 — Do: agree a parity contract and capture characterization tests; Don't: trust the old source as the specification

Write the parity contract before any Rust: the unit compared (request, invocation, function or file), the differences allowed, and those that are not.
Record real inputs and outputs of the old component: results, error cases, exit codes, bytes on the wire, files and database effects.
Keep the cases language-neutral, such as JSON fixtures or CLI transcripts, so both implementations run the same set. Sanitize production data.
Keep known defects in the port and list them for the owner. Fixes and improvements go in separate commits after parity is shown.
**Why**: Consumers depend on observed behavior, and a port that also fixes bugs makes every difference ambiguous.

### Rule 3 — Do: move one seam at a time; Don't: attempt a full rewrite

Settle the end state first: full replacement, a permanent Rust core with bindings, or bindings as scaffold that will be deleted. Permanent bindings are a versioned public API; scaffold is not.
Then present the applicable seams with their costs and wait for the user choice:

| Seam | Prefer when | Main cost |
|---|---|---|
| Process boundary (HTTP, queue, CLI, sidecar) | Calls are coarse and a contract exists or can be written | Serialization, deployment and operations |
| In-process FFI library | Calls are frequent, data is small or flat, one deployment is required | Unsafe boundary and per-platform native builds |
| Whole small tool | One owner, bounded behavior and a complete characterization set | Everything switches at once |

Default to the process boundary.
Start with a leaf component that depends on nothing still unported.
**Why**: Every seam can ship and be reverted alone; a full rewrite delivers nothing until the end.

### Rule 4 — Do: map semantics explicitly; Don't: translate line-by-line

Read [source semantics](references/source-semantics.md) for the origin language and record a decision for each difference that applies.
Redesign ownership instead of reproducing an object graph: aggregates own children, relations become identifiers, exceptions become `Result`, inheritance becomes enums or traits.
**Why**: A literal port compiles after enough `Rc<RefCell<T>>` and `clone()`, then keeps the old design and adds runtime borrow panics.

### Rule 5 — Do: keep FFI in a thin crate; Don't: spread `extern` through the domain

Keep logic in a safe core crate and translation in a separate one. For each exported function document and test:

- Layout: only `#[repr(C)]` types, primitives, pointers with lengths and opaque handles cross. Never `String`, `Vec` or a default-layout struct.
- Inputs: check for null, length and valid UTF-8; receive enums as integers and validate them.
- Ownership: memory is released by the same allocator that created it. Export a matching free function.
- Failures: return a status code. Wrap the body in `catch_unwind` when the host must survive; it catches nothing under `panic = "abort"`, and an escaping panic aborts at `extern "C"`.
- Symbols: edition 2024 requires `#[unsafe(no_mangle)]` and `unsafe extern` blocks.

For .NET hosts read [the interop reference](references/dotnet-interop.md). Prefer the maintained binding generator for the host, such as napi-rs, PyO3, csbindgen, cbindgen or cxx, over handwritten declarations.
**Why**: The compiler checks neither side against the other; a mismatch corrupts memory instead of failing.

### Rule 6 — Do: compare both versions on the same inputs; Don't: rely on new unit tests alone

Run the shared fixtures against both, then differential or property tests on generated inputs. Expected values come from the original; never let the port become its own oracle.
Run the original twice to find nondeterminism, and mask only that. Report inputs compared and differences found, error paths included, not just pass or fail. In production, shadow only read-only or idempotent paths and compare outputs.
Give each piece of state one writer during coexistence.
**Why**: Tests written from the new code repeat its misunderstandings, and shadowed writes duplicate effects.

### Rule 7 — Do: define cutover and rollback before release; Don't: delete the old path at the first green run

Name the traffic switch, the metric that triggers rollback, its owner and the observation window. For live data use expand, backfill, switch and contract: data written by the new version must stay readable by the old one until the window closes.
Then remove the old code, its flag and the scaffold as part of the same plan. Leave a `PORTING.md` with the API map, preserved quirks, deliberate differences and checks not run.
**Why**: Rollback fails on incompatible data, and an unfinished removal leaves two systems to maintain.

### Rule 8 — Do: verify the shipped artifact and the original target; Don't: stop at `cargo test`

Build each supported target in release mode, run the characterization set against that artifact and measure Rule 1's metric with the original method.
Report targets not tested and an unmet target as such.
**Why**: Integer overflow, native libraries and target differences appear only in the release artifact.

## Constraints & Tradeoffs

- Team ownership is a cost: name who reviews and operates the Rust code after the port.
- C2Rust output is mostly unsafe code. Treat it as a mechanical starting point for C, never as a finished migration.
- Database schema changes are a separate delivery; see [rust-data-access](../rust-data-access/SKILL.md).

## Anti-Patterns

- Combining the port with new features, a new schema or a new wire format.
- Claiming a speedup from a debug build of the old code or a different workload.

## Progressive Disclosure

- Read [source semantics](references/source-semantics.md) before estimating or porting any component.
- Read [.NET interop](references/dotnet-interop.md) when C# code will call Rust in the same process.
- Read [rust-security](../rust-security/SKILL.md) for unsafe code and [rust-performance](../rust-performance/SKILL.md) for measurement.
- Use the [architecture selection procedure](../../shared/architecture-selection.md) for the target structure.

## Resources

- [Nomicon: FFI](https://doc.rust-lang.org/nomicon/ffi.html) · [catch_unwind](https://doc.rust-lang.org/std/panic/fn.catch_unwind.html) · [Unsafe attributes](https://doc.rust-lang.org/edition-guide/rust-2024/unsafe-attributes.html) · [Unsafe extern](https://doc.rust-lang.org/edition-guide/rust-2024/unsafe-extern.html)
- [napi-rs](https://napi.rs) · [PyO3](https://pyo3.rs) · [csbindgen](https://github.com/Cysharp/csbindgen) · [cbindgen](https://github.com/mozilla/cbindgen) · [cxx](https://cxx.rs) · [C2Rust](https://github.com/immunant/c2rust)
- Distilled from: [rewrite-rs port-to-rust](https://github.com/rewrite-rs/skills/tree/3401e9684565e101c8da6c196f66c01160f77c9a/skills/porting/port-to-rust) · [po4yka rust-port](https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-port) · [luckberonne rust-parity-testing](https://github.com/luckberonne/rewrite-it-in-rust/tree/1b0f9edc307a6c171a1d517955e54b08a24ff20f/skills/rust-parity-testing) · [Microsoft Rust Guidelines, FFI](https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293/src/guidelines/ffi)

## Changelog

- 1.0 (2026-12-21): Initial source-agnostic migration procedure.
