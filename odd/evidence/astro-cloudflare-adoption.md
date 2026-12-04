# Phase 5 — Astro and Cloudflare adoption evidence
These checks validate instruction text, routes and catalog metadata, not Astro, Wrangler, Worker, D1, R2 or model behavior. Scope: [task document](../tasks/astro-cloudflare-skills.md). Baseline: `e5c8849`.

## Method
A read-only survey (Engram #16046) pinned the sources: `cloudflare/skills@47dfc2ce969bf62acf8bc231198ade4bb02712e0` (Apache-2.0, LICENSE inspected), `incluud/astro-agent-skills@4b4355ecea8e` (MIT, LICENSE inspected), `astrolicious/agent-skills@cb4839f3794189ebf35c55d3ba5d3876dff7acf0` (no LICENSE file: topic discovery only) and the discovery map `midudev/autoskills@579bc98`. The user approved a new Cloudflare domain, first-party adaptation and the sanitization rules, then asked for a 50/50 split with Pi. Two Pi writers ran in parallel through `pi-host` (full gentle-pi setup, default configured model) on disjoint edit surfaces; the parent wrote the domain wiring, Workers and Security, and integrated shared records. Each unit ran test-first with its own Node instruction contract, followed by the full `npm run verify`. No BEFORE/AFTER model observers were run: these are new capabilities, so no behavioral-gain claim is made.

## T0 — domain wiring (parent)
`tools/lint-skills.js` gained the `skills/cloudflare` root; `tools/skill-catalog.js` maps the `cloudflare` domain to scopes `backend` and `frontend`; `AGENTS.cloudflare.md` routes Workers, D1, R2, Security and the Astro adapter case, keeps the shared security baseline always on and requires explicit approval for deploys, remote migrations, deletions and secret changes. Lint and catalog freshness passed before any skill was added. The routes are pinned by the platform contract below (the wiring test passed in its RED run because the wiring preceded it).

## T1 — Astro 7 (Pi writer A)
Surface: `skills/frontend/astro-7/**`, `AGENTS.frontend.md`, `tools/test-astro-instructions.js`. RED: `node tools/test-astro-instructions.js`, exit 1, 0 passed / 9 failed. GREEN: exit 0, 9/9. Lint: 0 errors, 0 warnings.
Parent review: the frontend guide diff only adds Astro 7 to the title, one route row and a three-bullet Astro profile; the React SPA and Next.js profiles are unchanged. Parent spot checks against docs.astro.build: the v7 upgrade guide lists "Removed: @astrojs/db" and "Removed: Astro.locals.runtime API"; the Cloudflare adapter guide imports `env` from `cloudflare:workers`; the content collections guide uses `astro/zod` and `src/content.config.ts`; the linked guides returned HTTP 200. Versions observed by the writer with `npm view`: `astro` 7.4.14, `@astrojs/cloudflare` 14.4.10, Astro 7.0.0 published 2026-06-22. The writer reported that `https://docs.astro.build/llms.txt` returned 404, so individual guides were used.

## T2 — D1 and R2 (Pi writer B)
Surface: `skills/cloudflare/{d1,r2}/**`, `tools/test-cloudflare-data-instructions.js`. RED: exit 1, 2 passed (existing routes) / 17 failed. GREEN: exit 0, 19/19. Lint initially reported three missing `../security/SKILL.md` links because the parent's sibling was not yet written; after T3, lint showed 0 errors and 0 warnings.
Parent review: rules cover bound parameters, result shapes, batches, idempotent retries, approved local-first and remote migrations, Sessions bookmarks, measured indexes (D1); exposure inspection, server-authorized presigned URLs, ownership-derived keys, streaming, conditional requests, scoped pagination, multipart cleanup and approval for remote changes (R2). Parent added `metadata.catalog.topics: ["data-access"]` to both; the contract stayed 19/19.

## T3 — Workers and Security (parent)
Surface: `skills/cloudflare/{workers,security}/SKILL.md`, `tools/test-cloudflare-platform-instructions.js`. RED: exit 1, 1 passed (wiring) / 6 failed. GREEN: exit 0, 7/7 (Workers 118 lines, Security 116 lines). Facts beyond the pinned sources were checked against developers.cloudflare.com: the Access JWT guide documents the `Cf-Access-Jwt-Assertion` header, the application `aud` tag and team certificates; all cited documentation URLs returned HTTP 200.

## T4 — integration (parent)
- Registered the three scripts once each in `test` and `verify`; README, ADOPTING, CHANGELOG, CREDITS and `docs/MAINTAINING.md` (six skill roots, Cloudflare route) updated; `skills-index.json` regenerated (40 skills).
- `tools/test-maintainer-instructions.js`: pinned "six skill roots" and the Cloudflare guide link. RED exit 1, 15 passed / 2 failed → GREEN 17/17.
- `tools/test-skill-catalog.js` assumed every skill has an entry in the frozen 35-entry Spanish bundle. The repository's own CLI documentation says new skills use `metadata.catalog.descriptionEs`, so the check now compares bundle entries with their source as before, requires a catalog Spanish description for skills outside the bundle and rejects bundle entries without a skill. Observed failure before the change: `TypeError` reading `source` for a new skill; after: "Catalog checks passed (40 skills ...)".

## Sanitization review (rubric layers and P1 Definition of Done)
| Skill | Lines | Layer 1 | Layer 2 | Layer 3 |
|---|---:|---|---|---|
| `frontend/astro-7` | 95 | PASS | GOOD | ALIGNED |
| `cloudflare/workers` | 118 | PASS | GOOD | ALIGNED |
| `cloudflare/d1` | 93 | PASS | GOOD | ALIGNED |
| `cloudflare/r2` | 97 | PASS | GOOD | ALIGNED |
| `cloudflare/security` | 116 | PASS | GOOD | ALIGNED |

All five use the seven-section structure, atomic Do/Don't rules with a reason, `allowed-tools` as one string, `author: Zesh-One`, quoted version `1.0`, pinned `inspired-by` sources and no audit-history markers. Verdicts are the writers' self-review plus the parent's read; no independent reviewer was run.

## Limits
Not performed: creating or running an Astro or Workers project, Wrangler commands, D1/R2 operations, browser checks, or loading the collection in another consumer. Instruction contracts check text presence and cannot prove model compliance. Upstream licenses were read from LICENSE files at the pinned revisions, without legal review.
