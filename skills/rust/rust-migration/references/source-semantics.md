# Source semantics that change silently in Rust

Read before estimating or porting. Each row can compile, pass a happy-path test and still change results.
Record the decision for every row that applies and add a characterization case for it.

## All origins

| Topic | Rust behavior | Decide |
|---|---|---|
| Integer overflow | Panics in the dev profile, wraps in the release profile unless `overflow-checks` is on | `checked_*`, `wrapping_*` or `saturating_*` per operation |
| Narrowing with `as` | Integers truncate; float to integer saturates and NaN becomes 0 | `try_from`, or an explicit rounding rule |
| Text | `String` is UTF-8; `len()` counts bytes and slicing inside a character panics | Which unit the limits and offsets of the contract mean |
| Division and rounding | Integer `/` and `%` truncate toward zero; `f64::round` rounds halves away from zero | The origin's rule, for example floor division or `round_ties_even` |
| Parsing | `str::parse` rejects surrounding whitespace, `_` and trailing text | Which malformed input the origin accepted |
| Sorting | `sort_unstable*` can swap equal items; floats have no total `Ord` | `sort_by_key` for ties, `f64::total_cmp` and a defined place for NaN |
| Map order | `HashMap` iteration order is random per map | `Vec` or `indexmap` to keep insertion order; `BTreeMap` only if the origin sorted |
| Regular expressions | The `regex` crate has no look-around or backreferences | Rewrite the pattern and test its edge cases |
| Decimal numbers | No decimal type in `std` | A decimal crate for money; confirm scale and rounding mode |
| Cleanup | `Drop` runs at end of scope, cannot be async and cannot return an error | An explicit `close`, `flush` or `commit` when failure matters |
| JSON | `serde` ignores unknown fields by default; an `Option` field merges missing and null | Whether the contract distinguishes them |

## C#

- Arithmetic is `unchecked` by default, so existing code may rely on wrapping, for example in hash functions.
- `string` is UTF-16: `Length`, `Substring` and column limits do not match UTF-8 byte counts.
- `decimal` keeps scale and `Math.Round` defaults to banker's rounding. Compare both explicitly.
- `Task` starts when called; a Rust future does nothing until it is awaited or spawned.
- `CancellationToken` is cooperative; dropping a Rust future stops it at an `.await`. Reproduce cleanup that lived in `finally`.
- Culture-sensitive formatting, parsing and comparison have no `std` equivalent.

## TypeScript and JavaScript

- `number` is an `f64`: check integers above 2^53, `-0`, `NaN` and division that used to produce fractions.
- Strings are UTF-16 and may hold lone surrogates, which are invalid in a Rust `String`.
- `Map` keeps insertion order. Plain objects do too, except integer-like keys, which come first in ascending order.
- `undefined`, `null` and a missing property are three states.
- Promises start immediately, and one thread made check-then-act safe between awaits; a multithreaded runtime does not.
- `Array.prototype.sort` without a comparator compares as strings.

## Python

- `//` and `%` floor, so negative operands differ from Rust. `div_euclid` matches only for a positive divisor.
- `int` has no size limit, and `round()` rounds halves to even.
- `len(str)` counts code points, not bytes. `dict` keeps insertion order.
- Truthiness treats `0`, `""` and empty collections as missing; an `Option` does not.

## Go

- Integer overflow wraps, and zero values stand in for missing data; decide where `Option` is correct.
- A nil slice encodes to JSON as `null`, while an empty `Vec` encodes as `[]`.
- Strings may contain invalid UTF-8; use bytes where the origin did not validate.
- Goroutines are preemptive. A Tokio task that blocks or computes without yielding stalls its worker.
- `context.Context` carries deadlines explicitly; add the timeouts back.

## C and C++

- Signed overflow is undefined and unsigned wraps: find which one the code relied on.
- Aliased mutable pointers have no direct translation; choose an owner or use indexes into a collection.
- Replace shared ownership with `Arc` or `Rc`, breaking cycles with `Weak`. Both leak on cycles, as `shared_ptr` does.
- C++ exceptions cannot cross a plain `extern "C"` boundary; convert them to status codes on the C++ side.
- Implicit struct padding, bit-fields and endianness matter wherever bytes were written directly to disk or the wire.

## Resources

- [Overflow](https://doc.rust-lang.org/reference/expressions/operator-expr.html#overflow) · [Casts](https://doc.rust-lang.org/reference/expressions/operator-expr.html#type-cast-expressions) · [HashMap](https://doc.rust-lang.org/std/collections/struct.HashMap.html) · [regex](https://docs.rs/regex/latest/regex/) · [Serde attributes](https://serde.rs/container-attrs.html)
