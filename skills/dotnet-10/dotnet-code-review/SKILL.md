---
name: dotnet-code-review
description: >
  Evidence-based review of C#/.NET 10 deliveries (pull requests, branches or local changes) for REST APIs,
  CLIs and Windows Forms apps: immutable review surface, blast-radius depth, routing to the owning skill,
  house-rule blockers and severity-ranked findings with proof.
  Trigger: When asked to review, critique or check a .NET pull request, branch, diff or developer delivery before merge.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/code-review, https://github.com/dotnet/efcore/tree/264cf7a18a6881a98d85fdf7a2796f71a846578c/.agents/skills/code-review"
  catalog:
    topics: ["collaboration"]
    descriptionEs: "Se aplica al revisar un pull request, rama o entrega de C#/.NET 10 antes de integrarla, con hallazgos por severidad y evidencia."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

- A developer delivers a pull request, branch or local change in a .NET 10 API, CLI or Windows Forms app.
- Someone asks "is this ready to merge?" or wants findings ranked by risk, not a style pass.
- Not for writing fixes, running formatters or grading tests alone (use [dotnet-test-review](../dotnet-test-review/SKILL.md)).

## Critical Patterns

### Rule 1 — Do: freeze the review surface; Don't: review a moving target

Record base, head and the immutable head SHA for a pull request; for local work include staged, unstaged and untracked files. Get the complete diff once. Stop with a stated limitation if the surface cannot be established.

**Why**: findings that do not resolve to one revision cannot be reproduced or rechecked.

### Rule 2 — Do: read beyond the diff hunk; Don't: judge isolated hunks

Read each changed member with its callers, implementations, contracts and nearby tests. When logic moves, compare the old and new input domains. Form an independent assessment first; read the PR description afterwards and treat it as claims to verify, never as evidence.

**Why**: most real defects live in the interaction between the hunk and code the diff does not show.

### Rule 3 — Do: set depth by blast radius; Don't: by line count

| Blast radius | Examples | Depth |
|---|---|---|
| Critical | Auth, middleware order, migrations, shared contracts, CI/CD, build props | Every changed path and its consumers |
| High | Public endpoints, EF configuration, message consumers, `.csproj` package changes | Consumers plus behavior |
| Medium | Feature following existing patterns, bug fix | Routed checklist pass |
| Low | Docs, renames, log text | Build and tests evidence only |

**Why**: impact, not line count, decides depth: a one-line middleware change can break every endpoint; a 300-line rename usually breaks nothing.

### Rule 4 — Do: route each changed capability to its owning skill; Don't: restate or invent rules

Each rule has one owner; cite it in the finding.

| Changed capability | Owning skill |
|---|---|
| Endpoints, TypedResults, ProblemDetails, OpenAPI | [api-rest-minimal-apis](../api-rest-minimal-apis/SKILL.md) |
| EF Core, queries, migrations | [data-access-persistence](../data-access-persistence/SKILL.md) |
| Auth, secrets, CORS, rate limits | [security](../security/SKILL.md) and [the shared baseline](../../shared/security/baseline.md) (always) |
| Tests in the delivery | [dotnet-test-review](../dotnet-test-review/SKILL.md) |
| Commands, flags, exit codes | [dotnet-cli](../dotnet-cli/SKILL.md) |
| Forms, Designer, UI thread | [winforms-net10](../winforms-net10/SKILL.md) |
| TFM, SDK or major package upgrades | [dotnet-migrate-8-to-10](../dotnet-migrate-8-to-10/SKILL.md) |
| Logging, hosted services, health | [observability-operations](../observability-operations/SKILL.md) |
| Result unions, Options, DI lifetimes | [design-patterns](../design-patterns/SKILL.md) |
| Project structure, boundaries | [architecture](../architecture/SKILL.md) |
| C# 14 style, async, nullable | [dotnet-conventions](../dotnet-conventions/SKILL.md) |

**Why**: a second copy of a rule drifts; the reviewer's job is to apply the owner, not to fork it.

### Rule 5 — Do: block house-rule violations introduced by the diff; Don't: relabel pre-existing debt as new

Blocker when the change adds MediatR, a generic `IRepository<T>`/`IUnitOfWork`, AutoMapper or Mapster, Swashbuckle or NSwag, `MigrateAsync()` at startup, EF InMemory standing in for PostgreSQL behavior, or a secret in code or committed config. Report the same patterns already on the base as pre-existing follow-ups.

**Why**: the author owns what the diff introduces; mixing in inherited debt hides the merge decision.

### Rule 6 — Do: compare build signal deltas; Don't: repeat what analyzers already report

Compare new warnings, nullable diagnostics and NuGet audit results against the base. New suppressions (`#pragma warning disable`, `<NoWarn>`, lowered `.editorconfig` severities, removed `TreatWarningsAsErrors`) are findings.

**Why**: a deterministic diagnostic is already visible; a silenced one is not.

### Rule 7 — Do: verify before reporting; Don't: report keywords or memory

Confirm each concern against surrounding code and existing defenses, with a realistic trigger and consequence. Check API claims against repository evidence or current documentation. A security finding traces untrusted data to an impact.

**Why**: false positives teach developers to ignore the review.

### Rule 8 — Do: rank by demonstrated impact; Don't: bury a blocker under style

- **blocker**: data loss, security exposure, broken contract or house-rule violation introduced by the diff.
- **major**: concrete defect with limited reach, or a missing regression test for changed behavior.
- **advisory**: real but minor; style only when no tooling owns it.

Each finding: `path:line → changed behavior → trigger → consequence → smallest fix → proving test`, plus confidence.

**Why**: the merge decision needs the risk order, not file order.

### Rule 9 — Do: demand proof for changed behavior; Don't: infer it

Require a test that fails without the change; persistence changes need real PostgreSQL via Testcontainers. List checks not run separately from findings and never present inference as an observed result.

**Why**: "tests pass" says nothing about a failure mode no test exercises.

### Rule 10 — Do: stay read-only and end with a verdict; Don't: approve on the user's behalf

No edits, checkout changes, stash or reset. Verdict: **Ready to merge**, **Needs changes**, or **Needs human review** naming the uncertain findings. Post comments only with explicit authorization; never approve or request changes on the user's behalf.

**Why**: the reviewer advises; humans own the merge.

## Constraints & Tradeoffs

- Running `dotnet build` or `dotnet test` is optional evidence; report only what was observed and on which revision.
- Roslyn-based or MCP tooling is welcome when available, never a precondition for the review.
- Low-blast-radius changes get a short review; do not pad it with speculative findings.
- Performance claims need a measurement (benchmark or profile), not intuition.

## Anti-Patterns

- Reviewing only the hunks, or trusting the PR narrative over the code.
- Duplicating domain rules inside review comments instead of citing the owning skill.
- Flagging pre-existing debt as a blocker for the current author.
- Severity by file type ("it is a test file, so advisory") instead of impact.
- "LGTM" when the build or tests were never observed.
- Praise or filler that dilutes the findings.

## Progressive Disclosure

- Read [review-dimensions.md](references/review-dimensions.md) for the per-dimension checklist (build and dependencies, HTTP, security, persistence, operations, CLI and Windows Forms, proof) when the blast radius is medium or higher.
- Load an owning skill from Rule 4 only when the diff touches that capability.

## Resources

- [Code analysis configuration](https://learn.microsoft.com/dotnet/fundamentals/code-analysis/configuration-options)
- [.NET 10 compatibility](https://learn.microsoft.com/dotnet/core/compatibility/10.0)
- [Choosing a testing strategy (EF Core)](https://learn.microsoft.com/ef/core/testing/choosing-a-testing-strategy)
- Adapted from `dotnet-agent-kit` `code-review` (MIT) and `dotnet/efcore` `code-review` (MIT); see `metadata.inspired-by`.

## Changelog

- 1.0 (2026-12-16): Initial first-party adaptation for .NET 10 delivery review.
