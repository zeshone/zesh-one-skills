---
name: rust-performance
description: >
  Diagnose and improve Rust CPU, memory, async throughput and build-profile performance with measurements.
  Trigger: When Rust code is slow, allocates heavily, blocks an async runtime, or a benchmark or release profile changes.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-performance, https://github.com/rewrite-rs/skills/tree/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/rust-performance, https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293"
  catalog:
    topics: ["performance"]
    descriptionEs: "Diagnostica y mejora con mediciones el uso de CPU, la memoria, la concurrencia asíncrona y los perfiles de compilación en Rust."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Use for a measured slowdown, a stated performance budget or a benchmark review. Without either, follow [rust-conventions](../rust-conventions/SKILL.md) and keep the clearer code.
Load the [security baseline](../../shared/security/baseline.md).

## Critical Patterns

### Rule 1 — Do: record a baseline in an optimized build; Don't: judge a debug build

Fix the workload, input size, metric and target, then measure with `--release` or the bench profile. Compare on the same machine with the same toolchain, features and flags.
Change one thing per measurement. Report median and spread, or tail latency for services, not the best run.
**Why**: Debug builds distort relative costs, so the hot spot they show may not exist in production.

### Rule 2 — Do: profile before editing; Don't: optimize by reading

Keep symbols in a dedicated profile:

```toml
[profile.profiling]
inherits = "release"
debug = true
strip = "none"
```

Classify the cost first: CPU, allocation, lock contention, I/O wait or queries. Use the profiler already available on the platform and an allocation profiler for memory.
**Why**: Removing clones does not help a service that waits on the database.

### Rule 3 — Do: benchmark the real operation; Don't: let the optimizer delete it

Use the project's harness, or Criterion or Divan when one is approved. Pass inputs and results through `std::hint::black_box`, keep setup outside the timed section and cover realistic sizes.
Run two sizes 10x apart: if the time barely moves, the work was optimized away or fixed costs dominate.
Confirm that a microbenchmark gain also appears in the end-to-end metric.
**Why**: Constant folding produces impressive numbers for work that never ran.

### Rule 4 — Do: fix algorithms and allocations first; Don't: start with `unsafe` or SIMD

In order: remove repeated work, choose the right structure, reserve known capacity, reuse buffers, borrow instead of cloning, and stream instead of collecting.
Consider `Cow`, `Box<str>` or small-vector crates only where the profile shows the allocation. Bounds checks usually disappear with iterators or one early slice.
**Why**: These changes keep the code safe and usually outweigh instruction-level tuning.

### Rule 5 — Do: buffer I/O and finish it; Don't: rely on `Drop`

Wrap many small reads or writes in `BufReader` or `BufWriter`, and call `flush()` and handle its error. For heavy output, lock `stdout` once instead of calling `println!` in a loop.
**Why**: `BufWriter` ignores errors when dropped, so a faster program can lose data silently.

### Rule 6 — Do: keep blocking work off async workers; Don't: use `spawn_blocking` as a compute pool

Use `spawn_blocking` for short blocking calls. For sustained CPU work use a dedicated or Rayon pool sized to the cores and return the result through a channel.
A `spawn_blocking` closure cannot be aborted once it starts, so a timeout frees the caller and not the thread.
**Why**: One blocked worker delays every task scheduled on it, which looks like slow I/O elsewhere.

### Rule 7 — Do: bound concurrency; Don't: spawn per item without a limit

Use bounded channels, a `Semaphore` or `buffer_unordered(n)`, with `n` taken from the scarcest downstream resource. Define what happens when the queue is full: wait, reject or drop.
Shorten critical sections before changing the lock type.
**Why**: Unbounded queues turn a slowdown into memory exhaustion and hide the overload.

### Rule 8 — Do: treat build settings as measured changes; Don't: paste a "fast" profile

| Setting | Gain | Check before adopting |
|---|---|---|
| `lto = "thin"` or `"fat"`, `codegen-units = 1` | Runtime or size | Compile time and CI memory |
| `panic = "abort"` | Smaller binary | Behavior: `catch_unwind` and per-task panic isolation stop working |
| `target-cpu` | Vector instructions | Every deployment CPU supports it, otherwise the process crashes; never commit `target-cpu=native` |
| Alternative global allocator | Allocation-heavy workloads | Memory footprint, platform support and a new native dependency |

Change one at a time. Only the workspace root's profile applies.
**Why**: Two of these change failure behavior, not only speed.

### Rule 9 — Do: keep the default hasher for external keys; Don't: swap it globally

Use a faster hasher only for trusted keys where hashing appears in the profile.
**Why**: The default `HashMap` hasher resists HashDoS; most faster ones do not.

### Rule 10 — Do: prove the result and the behavior; Don't: keep a neutral optimization

Re-run the same baseline and the tests, including adverse inputs that must still give identical results.
Read the confidence interval of the change, not its midpoint; if it crosses zero, nothing was shown. Report before, after, spread and conditions, and revert changes within the noise.
**Why**: Complexity with no measurable gain is only cost.

## Constraints & Tradeoffs

- Criterion reports a regression and still exits 0, so running it in CI is not a gate. Shared runners are also noisy: gate on instruction counts or an explicit comparison with a budget.
- `unsafe` for speed needs a benchmark that shows the gain and the review in [rust-security](../rust-security/SKILL.md).
- Installing profilers or benchmark crates requires approval; report measurements not taken.

## Anti-Patterns

- Comparing Rust in release mode with another language's debug build.
- Setting a global allocator or building the global Rayon pool inside a library; both belong to the application.
- Adding `#[inline(always)]` broadly, or replacing every `String` with `&'static str` or leaked memory.
- Making synchronous CPU-bound code `async` and expecting it to run faster.

## Progressive Disclosure

- Read [rust-data-access](../rust-data-access/SKILL.md) when queries or pool waits dominate.
- Read [diagnosing-bugs](../../shared/diagnosing-bugs/SKILL.md) when the slowdown is an unexplained regression.

## Resources

- [Cargo profiles](https://doc.rust-lang.org/cargo/reference/profiles.html) · [black_box](https://doc.rust-lang.org/std/hint/fn.black_box.html) · [BufWriter](https://doc.rust-lang.org/std/io/struct.BufWriter.html) · [Rust Performance Book](https://nnethercote.github.io/perf-book/)
- [spawn_blocking](https://docs.rs/tokio/latest/tokio/task/fn.spawn_blocking.html) · [Criterion](https://docs.rs/criterion) · [Divan](https://docs.rs/divan)
- Distilled from: [po4yka rust-performance](https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0/skills/rust-performance) · [rewrite-rs rust-performance](https://github.com/rewrite-rs/skills/tree/3401e9684565e101c8da6c196f66c01160f77c9a/skills/rust/rust-performance) · [Microsoft Rust Guidelines](https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293)

## Changelog

- 1.0 (2026-12-21): Initial measurement-first performance rules.
