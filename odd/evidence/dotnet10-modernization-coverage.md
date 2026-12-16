# Phase 7 — .NET modernization coverage audit evidence
These checks validate instruction text, routes and catalog metadata, not a .NET SDK, an API, IIS, OpenTelemetry, Verify, oasdiff, Teams or model behavior. Scope: [task document](../tasks/dotnet10-modernization-coverage.md) (the 15 topics and their "Must cover" items are quoted verbatim in L1). Baseline: `2c0ac07` (stacked on the unpublished `feat/dotnet10-migration-review-skills`).

## Method
- **Audit (T1).** A read-only explorer read the .NET 10 skills, their references, `AGENTS.dotnet-10.md` and the relevant `skills/backend` and `skills/shared` files, and judged every must-cover item as present, absent or inaccurate with path:line evidence. Absence claims rest on a corpus-wide grep; the parent re-ran it for `FallbackPolicy`, `IExceptionHandler`, `traceparent`, `Hosting Bundle`, `Verify.Xunit`, `oasdiff`, `ServiceModel`, `systemd`, `ForwardedHeaders` and `Compliance.Redaction` (0 hits each).
- **Search (T2).** A second explorer searched only the known stores (`dotnet/skills`, `codewithmukesh/dotnet-agent-kit`, `github/awesome-copilot`, `dotnet/efcore`, `midudev/autoskills`, `mattpocock/skills`, `Hainrixz/cyber-neo`, gentleman-programming and the skills.sh directory) with the generic search terms only. The parent re-ran the skills.sh queries that hit the rate limit (topics 7, 8, 11–14) and read the new hits. Every chosen candidate's LICENSE was read at its pinned SHA, and its last-update date comes from the latest commit touching the skill path.
- **Add (T4).** Five parallel writers worked on disjoint surfaces with a shared brief: first-party adaptation, house rules, facts verified against primary docs, every cited URL returning HTTP 200, RED before GREEN. The parent owned shared files, then reviewed each diff against its surface and scanned it for house-rule violations.

## Coverage matrix
| # | Before | Now covered by | Source store | After |
|---|---|---|---|---|
| 1 | Partial (IIS Hosting Bundle absent) | `dotnet-migrate-8-to-10` (unchanged) | — | Partial: in-house gap |
| 2 | Partial (FallbackPolicy absent; resource handlers partial) | `security` Rules 21–23 + `references/authorization.md` | duendesoftware/duende-skills | Covered |
| 3 | Partial (no OTel setup, traceparent or background propagation) | `observability-operations` Rules 9, 24 + `references/tracing-and-background-work.md` | codewithmukesh/dotnet-agent-kit | Covered |
| 4 | Covered | `performance` (unchanged) | — | Covered |
| 5 | Partial (no characterization workflow, no Verify) | `testing` Rules 14–16 + `references/characterization-snapshots.md` | codewithmukesh/dotnet-agent-kit | Covered |
| 6 | Partial (no breaking-change diff, no contract tests) | `api-rest-minimal-apis` Rule 16 + `references/contract-diff.md`; contract tests in `testing` | testland/qa | Covered |
| 7 | Missing | — | — | Missing: in-house gap |
| 8 | Partial (no redaction API, PAN/CVV rules) | — | — | Partial: in-house gap |
| 9 | Partial (RFC 7807 cited, no `IExceptionHandler`) | `api-rest-minimal-apis` Rule 6 + `references/error-contract.md`; RFC 9457 catalog-wide | codewithmukesh/dotnet-agent-kit | Covered |
| 10 | Partial (no outbox, no `ShutdownTimeout`) | `observability-operations` Rules 17, 21 + `data-access-persistence/references/outbox.md` (two partial sources) | envoydev/alfred-code + codewithmukesh/dotnet-agent-kit | Covered |
| 11 | Missing | — | — | Missing: in-house gap |
| 12 | Missing | — | — | Missing: in-house gap |
| 13 | Missing | new `teams-alerts` | ccheney/robust-skills | Covered |
| 14 | Missing | — | — | Missing: in-house gap |
| 15 | Covered | `security`, `api-rest-minimal-apis` (unchanged) | — | Covered |

## Open gaps by decision
The user decided not to write catalog skills for topics 1 (IIS Hosting Bundle item), 7, 8, 11, 12 and 14: they are too project-specific and each project resolves them manually when it needs them. They remain open in the matrix above.

## Unit results
| Unit | Contract | RED → GREEN | Notes |
|---|---|---|---|
| W1 observability | `test-dotnet10-tracing-shutdown-instructions.js` | 0/7 → 7/7 | 6/7 until W3's `outbox.md` existed; 18 URLs at 200. `HostOptions.ShutdownTimeout` default (30 s) read from `HostOptions.cs` at v10.0.0; IIS `shutdownTimeLimit` (90 s) and ANCM `shutdownTimeLimit` (10 s) from Learn. |
| W2 API contract | `test-dotnet10-contract-errors-instructions.js` | 0/6 → 6/6 | oasdiff pinned to `v1.46.0` (parent checked: tag exists, Apache-2.0); a bare `oasdiff breaking` is not used as a gate. |
| W3 authorization + outbox | `test-dotnet10-authz-outbox-instructions.js` | 1/9 → 9/9 | Parent correction: the kit's outbox detail lives in `skills/modular-slices/references/outbox.md`, not `skills/messaging`; attribution, `inspired-by`, contract and CREDITS fixed. |
| W4 Teams alerts | `test-dotnet10-teams-alerts-instructions.js` | fail → 8/8 | Parent spot check on Learn: "Teams supports Adaptive Card features up to version 1.6". The upstream's day-level retirement dates were dropped (Learn gives only the month). |
| W5 characterization | `test-dotnet10-characterization-instructions.js` | 0/7 → 7/7 | Verify's readme announces an Open Source Maintenance Fee for revenue-generating organizations on versions after 2026-09-01; the reference requires approval and a license check before adding it, with a golden-file fallback. |

## Integration (parent)
- **RFC 9457.** `AGENTS.dotnet-10.md`, `architecture` and `dotnet-conventions` (versions bumped) now cite RFC 9457. The frozen `api-rest-minimal-apis` description was updated together with both its `source` and `es` entries in `cli/skill_descriptions_es.json`, so the bundle-freshness check stays meaningful.
- **Routes, scripts and catalog.** Routing rows for the new coverage plus `teams-alerts` were added. The five scripts are registered once each in `test` and `verify`, and `skills-index.json` was regenerated (46 skills).
- **Tests that pinned old wording.** `tools/test-dotnet10-enrichment-instructions.js` now requires a version of at least 2.2 and the retained v2.2 entry, instead of an exact `"2.2"`. `tools/test-cli-instructions.js` still requires the testing route and its original terms, but allows added terms.

## Rejected candidates
| Candidate | Source | Reason |
|---|---|---|
| `configuring-opentelemetry-dotnet` | dotnet/skills | Removed upstream as weak (commit `8599a06757`, #1210); not maintained. |
| `distributed-tracing-correlation` | agenticpawan/fullstack-pilot | Review checklist, not setup guidance. |
| `aspnet-deployment` | magh97/opencode-skills | Too generic: IIS is a two-line checklist in a Docker-focused file, and Web Deploy, side-by-side runtimes and rollback are absent. |
| `victorialogs-query` | victoriametrics/skills | Query only. Its frontmatter pre-grants `Bash(curl:*)`, `Bash(jq:*)` and `Bash(date:*)`. |
| `pci-dss-audit` | kalshamsi/claude-security-skills | Multi-language audit checklist. It masks PAN to the last four only and covers no .NET redaction API. |
| `logging` (redaction part) | codewithmukesh/dotnet-agent-kit | Generic; no `Microsoft.Extensions.Compliance.Redaction` and no PAN/CVV rules. |
| `wcf` | managedcode/dotnet-skills | Too generic and .NET Framework oriented; no `System.ServiceModel` client timeouts or faults. |
| `secure-linux-web-hosting` | xixu-me/skills | Generic Nginx server hardening; no .NET systemd unit or forwarded headers. |
| `csharp-xunit`, `dotnet-upgrade` | github/awesome-copilot | Too generic. |
| `resource-authorization`, `authentication` | codewithmukesh/dotnet-agent-kit | Duplicate: the catalog already covers BOLA and roles; Duende fills the missing items. |
| `migrate-dotnet9-to-dotnet10`, `convert-to-cpm` | dotnet/skills | Duplicate of the migration skill adopted in the previous phase; no IIS coverage. |
| `resilience`, `rate-limiting` | codewithmukesh/dotnet-agent-kit | Duplicate: topics 4 and 15 were already covered. |
| `api-breaking-change-detector` | github/awesome-copilot | Alternative only: source-based C#/TypeScript comparison, not a diff between two builds. |
| `wshaddix/dotnet-skills`, `microsoft/upgrade-agent-plugins` | — | Previously rejected (no license; preview terms). |

## Limits
Not performed: building or running any .NET code from the new snippets, installing Verify or oasdiff, sending a Teams message, or loading the skills in an agent against a real legacy API. The writers verified C# signatures against documentation, not a compiler. Instruction contracts check text presence and cannot prove model compliance. Licenses were read from LICENSE files at the pinned revisions, without legal review.
