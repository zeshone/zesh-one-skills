# Calling Rust from .NET in one process

Read when C# will call a Rust library directly. If calls are coarse, prefer a separate process: a native crash ends the whole .NET process.

## Shape of the boundary

- Keep the existing C# API as a managed facade, so callers and their tests do not change. Generate the declarations with `csbindgen`, or write `[LibraryImport]` methods and review both sides together.
- Pass flat data: primitives, a pointer with a length, or one serialized buffer. Batch small calls, and measure packing, crossing and unpacking together before claiming a gain.
- Expose Rust objects as opaque handles owned by a class derived from `SafeHandle`, whose `ReleaseHandle` calls the Rust free function.

## Contract details that fail silently

| Topic | Rule |
|---|---|
| `bool` | .NET marshals it as a 4-byte value by default. Use `u8` or `i32` in Rust and an explicit marshalling attribute in C# |
| Strings | A C# `string` is UTF-16. Choose UTF-8 with a length, validate it in Rust and never assume a terminator |
| `decimal` | No C ABI equivalent. Send text, or a scaled integer with its scale, and test rounding on both sides |
| Buffers | A pinned span is valid only during the call. Copy it if Rust keeps the data |
| Lifetime | The garbage collector can finalize a wrapper during a native call. `SafeHandle` parameters prevent it; raw `IntPtr` needs `GC.KeepAlive` |
| Callbacks | Keep the delegate referenced while Rust can call it, or use a static `[UnmanagedCallersOnly]` method. Unregister before freeing its context |
| Errors | Return a status and fetch details with a second call. Neither a Rust panic nor a C# exception may cross the boundary |
| Async | Do not share a future with a `Task`. Expose start, completion callback and cancel, and define which thread runs the callback |
| `usize` | Map to `nuint`, never to `int` |

## Packaging and proof

- Build one native library per runtime identifier and ship it under `runtimes/<rid>/native/`. Test the published output, not only the project output.
- Test create, use and dispose in a loop, double dispose, null and empty input, invalid UTF-8 and a callback that throws.
- Run the original C# tests through the facade against both implementations.
- With Entity Framework or another owner of the schema, leave the schema and its migrations where they are until the port ends. Two migration histories on one database will conflict.

## Resources

- [Native interop best practices](https://learn.microsoft.com/en-us/dotnet/standard/native-interop/best-practices) · [LibraryImport](https://learn.microsoft.com/en-us/dotnet/standard/native-interop/pinvoke-source-generation) · [SafeHandle](https://learn.microsoft.com/en-us/dotnet/api/system.runtime.interopservices.safehandle) · [csbindgen](https://github.com/Cysharp/csbindgen)
