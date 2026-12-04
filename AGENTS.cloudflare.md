# Cloudflare Domain Agent Guide (Workers, D1, R2)

## Scope
Use this file when a project targets Cloudflare Workers: a Wrangler configuration (`wrangler.jsonc`, `wrangler.json` or `wrangler.toml`), `@cloudflare/workers-types`, a framework adapter such as `@astrojs/cloudflare`, or an explicit request. Inspect the installed Wrangler version, compatibility date and flags, generated binding types and existing bindings first; they are the baseline for existing code. This guide does not authorize creating Cloudflare resources, applying remote migrations, deploying, rotating secrets or installing dependencies: each requires explicit user approval. For new structural choices, use the [shared selection procedure](skills/shared/architecture-selection.md). If a domain skill conflicts with this file, the skill wins.

Cloudflare APIs, limits and pricing change often. Prefer retrieval over memory: verify API, configuration and limit claims against current Cloudflare documentation or the installed types before stating them.

## Always-on security baseline
Load [the shared security baseline](skills/shared/security/baseline.md) at the start of every development task. Load matching [application checks](skills/shared/security/application-checks.md) or [delivery checks](skills/shared/security/delivery-checks.md) only for affected boundaries, and [Cloudflare security](skills/cloudflare/security/SKILL.md) when a Worker's secrets, authentication, bot protection, WAF/rate limiting or exposed routes change. Preserve existing controls.

Copy `skills/shared/security/` with this domain and adjust paths when installed elsewhere. The host must actually load these references; links are not automatic activation or isolation.

## Mandatory Skill Routing (load first, when applicable)

| Work Type | Skill |
|---|---|
| Worker handlers, bindings, `wrangler.jsonc`, compatibility dates, local dev, observability | [workers](skills/cloudflare/workers/SKILL.md) |
| D1 schema, queries, migrations, read replication, local vs remote databases | [d1](skills/cloudflare/d1/SKILL.md) |
| R2 objects, uploads, listing, presigned URLs, CORS, lifecycle | [r2](skills/cloudflare/r2/SKILL.md) |
| Secrets, Secrets Store, authentication, Turnstile, WAF and rate limiting, exposed routes | [security](skills/cloudflare/security/SKILL.md) (Cloudflare) |
| Astro site or SSR app deployed with the Cloudflare adapter | [astro-7](skills/frontend/astro-7/SKILL.md) plus `workers` for the runtime |
| Bug reproduction, diagnosis, regression investigation | [diagnosing-bugs](skills/shared/diagnosing-bugs/SKILL.md) |
| PR preparation/review | `github-pr` |

## Operational Defaults
- Access Cloudflare services through bindings, not the REST API, from inside a Worker.
- Generate the `Env` type with `wrangler types` after binding changes; do not hand-write duplicates.
- Keep local and remote resources distinct: local development state is not production data, and commands that target remote resources need explicit approval.
- Run the project's existing type-check and runtime tests for affected behavior; a narrow edit does not require a full platform audit.

## Non-Negotiables
- Do not hardcode secrets in source or Wrangler configuration.
- Do not apply D1 migrations, delete R2 objects or buckets, or deploy without explicit user approval.
- Do not assume production limits, pricing or plan features from memory.
