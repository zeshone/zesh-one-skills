---
name: dotnet-cli
description: >
  Implement and ship .NET 10 command-line tools without breaking automation.
  Trigger: When changing System.CommandLine actions, console streams, cancellation, file-based apps or CLI packaging.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/console-cli, https://github.com/github/awesome-copilot/blob/09282f29d6d8c7d54a4b503fb9aa02b606f49cf4/skills/system-commandline-cli/SKILL.md"
  catalog:
    topics: ["cli"]
    descriptionEs: "Se aplica al implementar y publicar herramientas de línea de comandos en .NET 10 con salida automatizable y cancelación segura."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Implement the [shared CLI contract](../../shared/cli-design/SKILL.md); it owns syntax, help, streams, exit codes and compatibility.
Apply the [security baseline](../../shared/security/baseline.md) and [architecture applicability gate](../architecture/SKILL.md).
Keep a local command local: no HTTP, persistence or authentication infrastructure without that capability.

## Critical Patterns

### Rule 1 — Do: bind once with the installed parser; Don't: parse argv twice

Keep an appropriate existing parser. For stable System.CommandLine 2.x, register `Option<T>` and `Argument<T>` on
the relevant `RootCommand` or child command. Call `root.Parse(args)` with the original array.
Inside `SetAction` read typed values with `ParseResult.GetValue` using the registered symbols. Validate before effects.
**Why**: Splitting a reconstructed command string loses argument boundaries and can reinterpret option-like filenames.

### Rule 2 — Do: return the invocation result; Don't: bypass cancellation

Use the `SetAction` overload taking `ParseResult` and `CancellationToken` and returning `Task<int>` for async work.
Return `await root.Parse(args).InvokeAsync(configuration, cancellationToken)` from the entry point.
Pass the action token through I/O and cleanup-aware services. Exercise Ctrl+C during work; map cancellation and failures
to the documented exit codes and verify partial-output policy. Avoid a competing termination handler.
**Why**: Ignoring the invocation result can report success on parse errors; detached work can survive cancellation.

### Rule 3 — Do: scope optional hosting to the action; Don't: wait for process shutdown

Use a Generic Host only for required DI, configuration or logging. Keep help and parse failures independent of service startup.
For a one-shot action, resolve services in a scope, await the operation and dispose resources. If hosted services must start,
pair startup with shutdown in cleanup. Never await host `RunAsync` to finish a one-shot command.
**Why**: Host lifetime waits for a shutdown signal, not for completion of the requested operation.

### Rule 4 — Do: isolate diagnostic writers; Don't: decorate redirected data

Send product data to stdout and logs to stderr. For the console logger set `LogToStandardErrorThreshold` to cover
every enabled level; test startup logs too. Use Spectre.Console only as an interactive renderer, never as a second parser.
Disable prompts and decoration in automation or when relevant streams are redirected; honor explicitly requested stdin.
**Why**: Even one banner, ANSI sequence or host log can corrupt an otherwise valid pipeline.

### Rule 5 — Do: choose distribution by consumer; Don't: conflate packing and publishing

Use `PackAsTool` for a .NET tool. Prefer a manifest-pinned local tool for repository workflows and a global tool
for user-wide commands. For direct distribution, publish single-file per OS and architecture; decide runtime inclusion separately.
Choose Native AOT only for a compatible dependency graph. Treat trimming and AOT warnings as errors in release checks.
**Why**: A package launcher, a bundled executable and native code have different runtime and compatibility constraints.

### Rule 6 — Do: keep disposable scripts small; Don't: hide a project in one file

Use file-based apps for small standalone scripts. When shared sources, repeatable packaging or dedicated tests need
project structure, use `dotnet project convert file.cs` and review the resulting project and publish settings.
**Why**: Implicit file-based defaults are easy to miss when a script becomes a distributed tool.

### Rule 7 — Do: invoke in-process with isolated streams; Don't: test only handlers

Create fresh command instances and separate `StringWriter` objects for `InvocationConfiguration.Output` and `Error`.
Give application writers the same sinks; direct console writes are not captured by those settings.
Pass argument arrays through parse and invocation. Assert exact streams, exit code and unchanged state for rejected input.
**Why**: A handler test misses parser defaults, help routing and validation failures.

### Rule 8 — Do: smoke the published artifact; Don't: substitute `dotnet run`

Exercise the actual packaged tool launcher or published executable on each supported target from outside the source tree.
Compare help, invalid input, successful redirected output and cancellation with the documented contract.
**Why**: Development execution does not exercise the shipped launcher, bundled assets or trimmed code paths.

## Constraints & Tradeoffs

- Preserve existing automation over interactive convenience. Do not introduce a parser or rendering dependency for cosmetic consistency.

## Anti-Patterns

- Building the host before parsing, then requiring production configuration just to display help.
- Redirecting process-wide console state in parallel tests or masking release warnings with blanket suppressions.

## Progressive Disclosure

- Read the shared contract above before changing any public option or output. Check the stable source below when Learn shows a newer major.
- Read the relevant packaging guide below only for the selected distribution model.

## Resources

- [Parsing and invocation](https://learn.microsoft.com/en-us/dotnet/standard/commandline/how-to-parse-and-invoke) · [Command definitions](https://learn.microsoft.com/en-us/dotnet/standard/commandline/get-started-tutorial)
- [Stable 2.0 actions](https://raw.githubusercontent.com/dotnet/command-line-api/v2.0.0/src/System.CommandLine/Command.cs) · [Invocation streams and cancellation](https://raw.githubusercontent.com/dotnet/command-line-api/v2.0.0/src/System.CommandLine/InvocationConfiguration.cs)
- [Generic Host](https://learn.microsoft.com/en-us/dotnet/core/extensions/generic-host) · [Console threshold](https://learn.microsoft.com/en-us/dotnet/api/microsoft.extensions.logging.console.consoleloggeroptions.logtostandarderrorthreshold)
- [Tool packaging](https://learn.microsoft.com/en-us/dotnet/core/tools/global-tools-how-to-create) · [Local and global tools](https://learn.microsoft.com/en-us/dotnet/core/tools/global-tools) · [File-based apps](https://learn.microsoft.com/en-us/dotnet/core/sdk/file-based-apps)
- [Single-file](https://learn.microsoft.com/en-us/dotnet/core/deploying/single-file/overview) · [Native AOT](https://learn.microsoft.com/en-us/dotnet/core/deploying/native-aot) · [Trim diagnostics](https://learn.microsoft.com/en-us/dotnet/core/deploying/trimming/fixing-warnings)
- Adapted from: [console-cli](https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/console-cli) · [system-commandline-cli](https://github.com/github/awesome-copilot/blob/09282f29d6d8c7d54a4b503fb9aa02b606f49cf4/skills/system-commandline-cli/SKILL.md)

## Changelog

- 1.0 (2026-12-16): Initial first-party adaptation of .NET CLI implementation and distribution checks.
