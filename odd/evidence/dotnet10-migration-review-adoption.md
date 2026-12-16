# Phase 6 — .NET 8 → 10 migration, review and .NET 10 catalog evidence
These checks validate instruction text, routes and catalog metadata, not a .NET SDK, build, migration, Windows Forms Designer, pull request or model behavior. Scope: [task document](../tasks/dotnet10-migration-review-skills.md). Baseline: `b907b4b`.

## Method
Three read-only probes with different framings surveyed the ecosystem (Engram #16491): a source-first sweep of the previously used catalogs (Claude subagent), a gap-first map from our own catalog and products (Pi), and a skeptical migration/review deep dive against official Microsoft sources (Pi). They agreed on the pinned sources: `dotnet/skills@39efde2d4369230af3e5f430c8c65d79e5287ea9` (MIT, LICENSE inspected), `codewithmukesh/dotnet-agent-kit@8a45240877e59bba6420a6d03992f5893d52ccfd` (MIT, LICENSE inspected), `dotnet/efcore@264cf7a18a6881a98d85fdf7a2796f71a846578c` review skill (MIT, conceptual) and `github/awesome-copilot@09282f29d6d8c7d54a4b503fb9aa02b606f49cf4` (MIT, conceptual for CLI), discovered partly through `midudev/autoskills@a45b8d52a36c3b445cb8b9df634bf2242d7154a2`. The user approved all eight proposals, adoption as with Cloudflare, the sanitization and optimization rules and a 50/50 split with one Pi instance. One Pi writer ran through `pi-host` (full gentle-pi setup, default configured model) on a disjoint surface; the parent wrote the review skills and enrichments and integrated shared records. No BEFORE/AFTER model observers were run: the new skills are new capabilities and the enrichments add rules, so no behavioral-gain claim is made.

## T1 — review skills (parent)
Surface: `skills/dotnet-10/dotnet-code-review/**`, `skills/dotnet-10/dotnet-test-review/**`, `tools/test-dotnet10-review-instructions.js`. RED: exit 1, 0 passed / 11 failed. Intermediate: 10/11 while links to the Pi skills and the EF reference did not exist yet. GREEN: exit 0, 11/11 (code review 140 lines, test review 96 lines, references 61 and 52 lines).

## T2 — migration, Windows Forms and CLI (Pi writer)
Surface: `skills/dotnet-10/{dotnet-migrate-8-to-10,winforms-net10,dotnet-cli}/**`, `tools/test-dotnet10-platform-instructions.js`. Writer-reported RED: 0 passed / 30 failed; GREEN: 30/30; lint 0 errors. Parent rerun: 30/30.
Parent review: the diff stays inside the declared surface; rules target `net10.0` directly with no `net9.0` waypoint, pin a serviced 10.0.x SDK and 10.0.x packages, keep migrations as reviewed idempotent scripts in CI/CD, keep Designer files serializable, restrict `async void` to event handlers and keep stdout/stderr separation for CLIs. Parent spot check against the Npgsql 10.0 release notes: "arrayColumn.Contains(element) now defaults to element = ANY(arrayColumn) (instead of arrayColumn @> ARRAY[element])". Parent normalization: `metadata.inspired-by` turned from a YAML list into the repository's comma-separated string form; the contract stayed 30/30.

## T3 — enrichments (parent)
Surface: `dotnet-conventions`, `api-rest-minimal-apis`, `performance`, `data-access-persistence` (+ `references/ef-query-review.md`, `references/resilience-and-caching.md`), `tools/test-dotnet10-enrichment-instructions.js`. The contract was written after the first edits, so RED was observed against an exported base snapshot (`git archive b907b4b`): exit 1, 0 passed / 6 failed. GREEN on the branch: exit 0, 6/6. Facts checked against primary sources: Roslyn "Compiler Breaking Changes - DotNet 10" (`field` binds to the backing field, CS9258/CS9272; span overloads applicable in more scenarios, including xUnit `Assert.Equal` ambiguity and `ArrayTypeMismatchException` with covariant arrays); ASP.NET Core 10 OpenAPI notes (3.1 is the default, `OpenApiVersion` overrides it, Microsoft.OpenApi 2.0 breaks transformers); .NET HTTP resilience docs (standard handler retries all methods; `DisableForUnsafeHttpMethods()`); HybridCache docs (tag removal is logical; invalidation does not reach other servers' in-memory caches).

## T4 — integration (parent)
- Routes for the five skills in `AGENTS.dotnet-10.md` (title now includes Windows Forms); scripts registered once each in `test` and `verify`; `skills-index.json` regenerated; README, ADOPTING, CHANGELOG and CREDITS updated.
- Regression found and fixed: extending the English trigger text of `data-access-persistence` and `dotnet-conventions` broke `tools/test-skill-catalog.js` ("stale English source"), because both belong to the frozen 35-entry Spanish bundle. The description changes were reverted; the new rules stay in the skill bodies.
- All 88 documentation URLs cited by the new and changed skills returned HTTP 200.

## Sanitization review (rubric layers and P1 Definition of Done)
| Skill | Lines | Layer 1 | Layer 2 | Layer 3 |
|---|---:|---|---|---|
| `dotnet-10/dotnet-migrate-8-to-10` | 103 | PASS | GOOD | ALIGNED |
| `dotnet-10/winforms-net10` | 109 | PASS | GOOD | ALIGNED |
| `dotnet-10/dotnet-cli` | 105 | PASS | GOOD | ALIGNED |
| `dotnet-10/dotnet-code-review` | 140 | PASS | GOOD | ALIGNED |
| `dotnet-10/dotnet-test-review` | 96 | PASS | GOOD | ALIGNED |
| `dotnet-10/dotnet-conventions` (enriched) | 206 | PASS | TRIM | ALIGNED |
| `dotnet-10/api-rest-minimal-apis` (enriched) | 215 | PASS | TRIM | ALIGNED |
| `dotnet-10/performance` (enriched) | 204 | PASS | TRIM | ALIGNED |
| `dotnet-10/data-access-persistence` (enriched) | 188 | PASS | GOOD | ALIGNED |

New skills use the seven-section structure, atomic Do/Don't rules with a reason, `allowed-tools` as one string, `author: Zesh-One`, quoted version `1.0`, pinned `inspired-by` sources and detail in `references/` with when-to-read pointers. Enriched skills stay under the ~220-line ceiling: their changelogs were compacted to one line per version and new detail went to references. TRIM marks pre-existing length above the 180-line comfort zone, not new noise. Verdicts are the writers' self-review plus the parent's read; no independent reviewer was run.

## Limits
Not performed: running a .NET SDK, restoring packages, upgrading a real solution, opening the Windows Forms Designer, publishing a CLI, querying PostgreSQL, or reviewing a real pull request with the new skills. Instruction contracts check text presence and cannot prove model compliance. Upstream licenses were read from LICENSE files at the pinned revisions, without legal review.
