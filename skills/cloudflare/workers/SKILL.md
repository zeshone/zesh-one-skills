---
name: workers
description: >
  Operational defaults for Cloudflare Workers code and configuration: handlers, bindings,
  Wrangler configuration, request lifetime, local development and observability.
  Trigger: When writing, reviewing or configuring a Cloudflare Worker, its wrangler.jsonc bindings or its local development and deployment workflow.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0/skills/workers-best-practices; https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0/skills/wrangler; https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0/skills/workers-development"
  catalog:
    descriptionEs: "Criterios operativos para código y configuración de Cloudflare Workers: handlers, bindings, configuración de Wrangler, ciclo de vida de la solicitud, desarrollo local y observabilidad. Se aplica al escribir, revisar o configurar un Worker, sus bindings en wrangler.jsonc o su flujo de desarrollo local y despliegue."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

- Write or review a Worker `fetch`, `scheduled` or `queue` handler.
- Add or rename a binding in the Wrangler configuration.
- Configure environments, observability, compatibility settings or local development.
- Diagnose a Worker that behaves differently locally and when deployed.

Storage-specific rules live in [d1](../d1/SKILL.md) and [r2](../r2/SKILL.md); secrets, authentication and edge protection in [security](../security/SKILL.md).

## Critical Patterns

### Rule 1 — Do: inspect the project first; Don't: assume a fresh template

Read the installed Wrangler version, the config file the build actually uses, its compatibility date and flags, the generated types and the package scripts. They are the baseline for existing code; run commands through the project's scripts so its local Wrangler is used.
**Why**: flags, fields and defaults differ between Wrangler versions and compatibility dates.

### Rule 2 — Do: Prefer retrieval over memory for APIs, limits and fields

Check config fields against the installed `node_modules/wrangler/config-schema.json` and current Cloudflare docs; check limits and pricing in the docs before stating them.
**Why**: the platform changes faster than model knowledge; a newer types package does not change the project's configured target.

### Rule 3 — Do: `wrangler types` for `Env`; Don't: hand-write binding interfaces

Regenerate types after every binding change and type the default export with `satisfies ExportedHandler<Env>`.
**Why**: a hand-written `Env` drifts from the configuration and hides binding errors until runtime.

### Rule 4 — Do: tie every promise to the request; Don't: fire and forget

Await or return it, or attach background work with `ctx.waitUntil()`. Do not destructure `ctx` (`const { waitUntil } = ctx`): call methods on it.
**Why**: unattached work can be cancelled when the response ends, and a destructured method loses its receiver.

### Rule 5 — Do: pass request data explicitly; Don't: keep module-level mutable state

Module scope may hold immutable configuration or reusable clients, never per-request values.
**Why**: an isolate serves many requests; module-level mutable state leaks data between users.

### Rule 6 — Do: Stream large or unbounded bodies; Don't: buffer them

Pass `request.body`/`response.body` streams through; buffer with `text()`/`json()` only bounded payloads.
**Why**: buffering unbounded data can exhaust the Worker's memory limit.

### Rule 7 — Do: use bindings, not the REST API, for Cloudflare services

Use D1, R2, KV, Queues and service bindings from `env`; use service bindings (RPC or `fetch`) for Worker-to-Worker calls; move long or multi-step work to Queues or Workflows.
**Why**: bindings avoid extra network hops and API tokens inside the Worker.

### Rule 8 — Do: explicit error handling; Don't: `ctx.passThroughOnException()` as a strategy

Catch at the handler boundary, log a structured error and return a generic response without internal details.
**Why**: pass-through fails open to the origin and hides Worker defects.

### Rule 9 — Do: enable logs and traces before production

Set `observability.enabled` and `observability.traces.enabled` with a sampling rate suited to the workload, and emit structured JSON logs without secrets or personal data.
**Why**: the top-level flag alone does not enable traces, and unstructured logs cannot be queried.

### Rule 10 — Do: keep local, remote and deployment actions distinct

Know which bindings are simulated locally and which use `remote: true` before testing writes. Deploys, remote resource changes and rollbacks require explicit user approval; validate packaging with `wrangler deploy --dry-run` when supported.
**Why**: a local Worker with a remote binding writes real data, and a rollback is not rolled back for connected data: D1 rows and R2 objects stay as they are.

## Constraints & Tradeoffs

- **Compatibility date**: new Workers use today's date; advancing an existing date is maintenance that needs a review of the intervening changes and the existing tests, not a drive-by edit.
- **Config format**: prefer `wrangler.jsonc` for new projects; keep an existing `wrangler.toml` unless the user approves a migration.
- **Environments**: some fields are not inherited by named environments; verify each target instead of assuming the top-level config applies.
- **Dashboard drift**: Wrangler deploys can overwrite dashboard-only variables and routes; reconcile them into the config first.
- **Placement**: configure explicit placement only for Workers that make several sequential calls to one regional database, and preserve existing placement choices.
- **Testing**: use the project's existing tests and test runner (for example the Cloudflare Vitest integration when already installed); do not add a test stack without approval.

## Anti-Patterns

- `Math.random()` for identifiers or tokens (see [security](../security/SKILL.md)).
- `any` on `Env` or handlers, or `as unknown as T` to force a platform type.
- `implements` instead of extending a platform base class, or `env.X` instead of `this.env.X` inside it.
- Calling the Cloudflare REST API from a Worker for a service that has a binding.
- One serialization rule assumed for Queues, Workflow steps, storage and WebSockets.
- Editing generated output instead of the config source a framework or build step reads.

## Progressive Disclosure

1. **First**: Rules 1–4 for any Worker change.
2. **Handler or runtime review**: Rules 5–8 and Anti-Patterns.
3. **Before production or deployment**: Rules 9–10 and Constraints & Tradeoffs.
4. **Storage, secrets or exposed routes**: load the sibling skill listed in Resources.

## Resources

- Domain routing: [AGENTS.cloudflare.md](../../../AGENTS.cloudflare.md)
- Shared security baseline: [../../shared/security/baseline.md](../../shared/security/baseline.md)
- Cloudflare security: [../security/SKILL.md](../security/SKILL.md); D1: [../d1/SKILL.md](../d1/SKILL.md); R2: [../r2/SKILL.md](../r2/SKILL.md)
- Bug diagnosis: [../../shared/diagnosing-bugs/SKILL.md](../../shared/diagnosing-bugs/SKILL.md)
- Workers best practices: https://developers.cloudflare.com/workers/best-practices/workers-best-practices/
- Wrangler configuration and environments: https://developers.cloudflare.com/workers/wrangler/configuration/
- Local development and remote bindings: https://developers.cloudflare.com/workers/local-development/
- Observability: https://developers.cloudflare.com/workers/observability/
- Adapted from `cloudflare/skills` at `47dfc2ce969bf62acf8bc231198ade4bb02712e0` (Apache-2.0): workers-best-practices, wrangler, workers-development.

## Changelog

### v1.0 — 2026-12-04
- Initial first-party adaptation of the upstream Cloudflare Workers guidance into the repository's operational format.
