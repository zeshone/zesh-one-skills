---
name: winforms-net10
description: >
  Keep .NET 10 Windows Forms changes designer-safe, responsive and accessible.
  Trigger: When editing WinForms startup, forms, controls, bindings, clipboard or drag-and-drop behavior.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9/plugins/dotnet-winforms/skills/winforms-expert"
  catalog:
    topics: ["framework"]
    descriptionEs: "Se aplica al cambiar el inicio, el diseñador, los controles, el enlace de datos o el portapapeles de Windows Forms en .NET 10."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Use for desktop implementation and Windows-specific upgrade checks. Start with the [security baseline](../../shared/security/baseline.md).
Preserve the project's structure. No MediatR or convention mappers; use manual mapping at UI boundaries.

## Critical Patterns

### Rule 1 — Do: configure startup once; Don't: mix scaling policies

Target `net10.0-windows` with `UseWindowsForms` true, retaining any required platform version.
Set high-DPI policy through `ApplicationHighDpiMode` and call `ApplicationConfiguration.Initialize()` before creating controls.
Check layout on monitors with different scaling, including moving an open form between them.
**Why**: Changing the DPI policy after controls exist cannot validate their initial layout.

### Rule 2 — Do: preserve Designer serialization; Don't: refactor generated code as ordinary C#

Keep `InitializeComponent` in the Designer partial with simple generated assignments and wiring.
Move service calls, loops and dynamic control creation into user-owned code. Keep design-time construction free of I/O.
On Windows, open the form, change a reversible property, save, reopen and inspect the round-trip diff.
Report Designer verification as pending unless the form was actually opened and checked.
**Why**: Compilable code can fail to deserialize or disappear on the next Designer save.

### Rule 3 — Do: declare property persistence; Don't: suppress WFO1000

For each custom control property, choose an accurate default or explicit serialization visibility.
Use `DesignerSerializationVisibility.Hidden` for runtime-only state; verify it is absent from generated assignments.
**Why**: A design-time value can otherwise become a source-controlled literal, including sensitive data.

### Rule 4 — Do: await UI work; Don't: block the message loop

Reserve `async void` for event handlers with try/catch; return `Task` from helpers. Handle cancellation separately,
restore enabled state on completion if still open, and cancel outstanding work on close.
From worker code await `Control.InvokeAsync` (.NET 9+) for the UI update. Never use `.Result` or `.Wait()` on the UI thread.
**Why**: A blocked UI cannot run a queued continuation; a delayed callback can also outlive its form.

### Rule 5 — Do: align DI with form lifetime; Don't: retain closed dialogs

When DI is needed, compose the Generic Host at startup. Keep `Application.Run` in charge of the UI loop.
Resolve the main form in an application-lifetime scope and each short-lived dialog in its own scope.
For a modeless window, dispose its scope on close, not when the opening method returns. Stop hosted work and dispose the host on exit.
**Why**: Root resolution retains disposable dependencies; premature disposal breaks later events.

### Rule 6 — Do: notify through the binding source; Don't: duplicate state in handlers

Use `BindingSource` with `INotifyPropertyChanged` on mutable items. Publish bound changes on the UI thread.
If using `ButtonBase.Command` with `ICommand`, keep one execution path; test a click and keyboard activation for duplicate effects.
**Why**: Changing a field alone can leave stale values, while a second click handler can submit twice.

### Rule 7 — Do: exchange explicit data formats; Don't: revive BinaryFormatter

Treat clipboard and drag-and-drop data as untrusted. Use typed `TryGetData<T>` reads and `SetDataAsJson<T>` for custom JSON payloads.
Validate the format, size and fields before use. Reject unsupported legacy payloads with a safe re-export path.
**Why**: The in-box formatter stopped working in .NET 9; re-enabling unsafe deserialization is not a compatibility strategy.

### Rule 8 — Do: test color modes; Don't: carry preview suppressions forward

.NET 10 dark mode is no longer experimental. Set `Application.SetColorMode` before creating forms when required.
Remove obsolete .NET 9 WFO5001 suppressions for this feature; inspect custom drawing, disabled text and selected rows.
**Why**: Built-in theming does not guarantee contrast for owner-drawn content.

### Rule 9 — Do: verify keyboard navigation; Don't: rely on visible labels alone

Give icon-only controls a meaningful `AccessibleName`. Check tab order inside each container, reverse traversal,
focus after validation failures and keyboard access to primary and cancel actions.
**Why**: Visual position does not determine focus sequence or the name announced by assistive technology.

## Constraints & Tradeoffs

- A build can confirm signatures, not Designer persistence, focus behavior or monitor transitions.

## Anti-Patterns

- Injecting runtime dependencies into generated initialization or opening a database in a control constructor.
- Reporting UI success from a screenshot without exercising the changed interaction.

## Progressive Disclosure

- For a framework upgrade, use [the migration gates](../dotnet-migrate-8-to-10/SKILL.md) before changing targets.
- For custom data formats, read the clipboard migration guide below before choosing type and fallback policies.

## Resources

- [Desktop properties](https://learn.microsoft.com/en-us/dotnet/core/project-sdk/msbuild-props-desktop) · [Generic Host](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/advanced/how-to-use-host-builder) · [Disposal](https://learn.microsoft.com/en-us/dotnet/core/extensions/dependency-injection-guidelines)
- [Designer code generation](https://devblogs.microsoft.com/dotnet/winforms-codegen-update/) · [WFO1000](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/compiler-messages/wfo1000) · [.NET 9 analyzers](https://learn.microsoft.com/en-us/dotnet/core/compatibility/windows-forms/9.0/security-analyzers)
- [UI threading](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/how-to-make-thread-safe-calls) · [Async returns](https://learn.microsoft.com/en-us/dotnet/csharp/asynchronous-programming/async-return-types) · [.NET 9](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/whats-new/net90) · [.NET 10](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/whats-new/net100)
- [BindingSource](https://learn.microsoft.com/en-us/dotnet/api/system.windows.forms.bindingsource?view=windowsdesktop-10.0) · [Change notification](https://learn.microsoft.com/en-us/dotnet/api/system.componentmodel.inotifypropertychanged?view=net-10.0) · [Commands](https://learn.microsoft.com/en-us/dotnet/api/system.windows.forms.buttonbase.command?view=windowsdesktop-10.0)
- [Clipboard migration](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/migration/clipboard-dataobject-net10) · [Color mode](https://learn.microsoft.com/en-us/dotnet/api/system.windows.forms.application.setcolormode?view=windowsdesktop-10.0) · [Status strip](https://learn.microsoft.com/en-us/dotnet/core/compatibility/windows-forms/10.0/statusstrip-renderer)
- [Accessibility](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/providing-accessibility-information-for-controls-on-a-windows-form) · [Tab order](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/how-to-set-the-tab-order-on-windows-forms)
- Adapted from: [winforms-expert](https://github.com/dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9/plugins/dotnet-winforms/skills/winforms-expert)

## Changelog

- 1.0 (2026-12-16): Initial first-party adaptation for Designer-safe .NET 10 desktop changes.
