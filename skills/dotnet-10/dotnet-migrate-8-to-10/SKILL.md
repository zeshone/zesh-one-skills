---
name: dotnet-migrate-8-to-10
description: >
  Plan and verify a direct .NET 8 to .NET 10 upgrade for REST APIs, CLIs and Windows Forms.
  Trigger: When retargeting .NET 8 projects or diagnosing .NET 9 and 10 compatibility breaks.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9/plugins/dotnet-upgrade/skills/migrate-dotnet8-to-dotnet9, https://github.com/dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9/plugins/dotnet-upgrade/skills/migrate-dotnet9-to-dotnet10, https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/migrate"
  catalog:
    topics: ["framework"]
    descriptionEs: "Guía la migración directa de .NET 8 a .NET 10 y verifica compatibilidad, publicación y reversión de API REST, CLI y aplicaciones de Windows Forms."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

Use for an upgrade plan, implementation or release review, not a simultaneous architecture rewrite.
Load the [security baseline](../../shared/security/baseline.md); preserve the selected architecture.
These gates request evidence, not permission to install tools, migrate databases or deploy.

## Critical Patterns

### Rule 1 — Do: capture an inventory and baseline; Don't: start with a target edit

Record SDK selection, project graph, target frameworks, runtime identifiers (RIDs), package sources, CI images and deployment units.
Save the last green build, test counts, API documents, CLI transcripts and Windows UI checks. Mark inherited failures separately.
**Why**: Without an observable .NET 8 baseline, a green build can hide lost tests or changed client behavior.

### Rule 2 — Do: target `net10.0` directly; Don't: stage a production hop

.NET 8 and 9 reached end of support on 2026-11-10; never deploy a `net9.0` waypoint. .NET 10 LTS support ends 2028-11-14.
Pin an exact serviced 10.0.x SDK version in `global.json`, not a runtime patch or literal wildcard. Align CI and check roll-forward policy.
Preserve `-windows`, any platform version and `UseWindowsForms`; route desktop changes to [winforms-net10](../winforms-net10/SKILL.md).
**Why**: SDK selection, target framework and deployed runtime are independent choices.

### Rule 3 — Do: audit packages before restore; Don't: accept an unbounded major

Pin .NET-aligned `Microsoft.*`, EF Core and Npgsql provider packages to compatible, concrete 10.0.x releases.
Check independently versioned libraries separately. An unversioned add can select 11.x; reject wildcard major bumps.
With Central Package Management, edit the effective `Directory.Packages.props`, not each project. Review resolved transitive changes,
advisories and license terms; flag unknowns for owners rather than assuming approval.
**Why**: A compatible restore can still cross a support or licensing boundary.

### Rule 4 — Do: check both release inventories; Don't: stop at compiler errors

After restore, walk the .NET 9 then .NET 10 checklists below. For each applicable change record the affected path, probe and result.
Diff OpenAPI per version and exercise cookie challenges, hosted startup and external payloads where present.
**Why**: A direct retarget inherits both generations of behavioral changes without an intermediate build.

### Rule 5 — Do: separate schema delivery; Don't: run `MigrateAsync()` at startup

For schema changes, generate reviewed idempotent scripts for PostgreSQL with Npgsql; apply only through authorized CI/CD.
Rehearse on disposable PostgreSQL from the deployed schema and repeat against the resulting schema. Never substitute EF InMemory.
**Why**: Concurrent application starts must not own DDL or require production schema privileges.

### Rule 6 — Do: reconcile test execution; Don't: trust a green summary

Require a clean restore and build, then compare discovered versus executed tests by project and target with the baseline.
Explain skips, missing adapters and changed filters before accepting a lower count.
**Why**: A runner change can remove coverage without producing a failing assertion.

### Rule 7 — Do: exercise release artifacts; Don't: infer deployment success from tests

Publish per supported RID. Compare old and new published CLI transcripts for identical arguments, stdin and environment:
exit code, stdout, stderr and resulting files on success and failure. For containers, smoke the final image including readiness and native dependencies.
Gate deployment on recorded results; report untested platforms.
**Why**: Packaging and base-image changes surface only in the shipped environment.

### Rule 8 — Do: establish rollback before rollout; Don't: assume a database downgrade

Name the owner, measurable trigger and immutable prior artifact. Prove the old binary works with the new schema
before rollout; otherwise split destructive changes or block release pending an approved recovery plan.
**Why**: Restoring an image does not restore data or reverse a schema change.

## Constraints & Tradeoffs

- .NET Upgrade Assistant is deprecated. GitHub Copilot app modernization is optional; review generated changes against the same gates.
- Preserve manual mapping and existing boundaries; no MediatR, generic repositories or parallel API documentation stack.

## Anti-Patterns

- Suppressing all restore diagnostics to make the target change appear isolated.
- Declaring rollback ready with only a mutable image tag or an untested reverse script.

## Progressive Disclosure

- Read [the .NET 9 checklist](references/net9-breaking-changes.md) first for inherited runtime, hosting, database and desktop breaks.
- Read [the .NET 10 checklist](references/net10-breaking-changes.md) next for restore, API, provider and packaging changes.
- Use the full indexes below for dependencies outside those checklists.

## Resources

- [Support dates](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core) · [SDK selection](https://learn.microsoft.com/en-us/dotnet/core/tools/global-json) · [Upgrade tooling](https://learn.microsoft.com/en-us/dotnet/core/porting/upgrade-assistant-overview)
- [.NET 9](https://learn.microsoft.com/en-us/dotnet/core/compatibility/9.0) · [.NET 10](https://learn.microsoft.com/en-us/dotnet/core/compatibility/10.0) · [ASP.NET Core 9](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/9/overview) · [ASP.NET Core 10](https://learn.microsoft.com/en-us/aspnet/core/breaking-changes/10/overview)
- [Package selection](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-package-add) · [Central versions](https://learn.microsoft.com/en-us/nuget/consume-packages/central-package-management) · [SQL script delivery](https://learn.microsoft.com/en-us/ef/core/managing-schemas/migrations/applying)
- [Restore](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-restore) · [Build](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-build) · [Test](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-test) · [Publish](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-publish)
- Adapted from: [migrate-dotnet8-to-dotnet9](https://github.com/dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9/plugins/dotnet-upgrade/skills/migrate-dotnet8-to-dotnet9) · [migrate-dotnet9-to-dotnet10](https://github.com/dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9/plugins/dotnet-upgrade/skills/migrate-dotnet9-to-dotnet10) · [migrate](https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/migrate)

## Changelog

- 1.0 (2026-12-16): Initial first-party adaptation for direct upgrades with PostgreSQL and artifact verification.
