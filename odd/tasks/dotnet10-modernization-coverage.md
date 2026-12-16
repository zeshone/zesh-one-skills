# .NET modernization coverage audit
Objective: audit the catalog against 15 modernization topics, then close Partial/Missing topics from already-explored skill stores through the normal adoption process. Branch: `feat/dotnet10-modernization-coverage`, stacked on `feat/dotnet10-migration-review-skills` (`2c0ac07`). Delivery: ask-on-risk. Runner: Node instruction contracts (`node tools/test-*.js`), `npm run verify`, `go test ./cli/...`.

## Specs
- **S1 — Audit.** "For each topic, find the catalog skills that cover it. Read each skill's content, not just its title." Classify as "**Covered:** every "Must cover" item is present and accurate for .NET 8/10", "**Partial:** some items are missing, or the content is outdated" or "**Missing:** nothing covers it." "If you did not read a skill's content, mark the topic Unverified, not Covered." Topics 1–15 and their "Must cover" items are quoted verbatim in L1.
- **S2 — Search.** "For every Partial or Missing topic, search the stores you already explored, using the search terms above. Do not search new sources unless none of the known stores has a candidate." "Do not put client, company or project names in any search query or external request. Use only the generic search terms."
- **S3 — Evaluate.** "Covers the "Must cover" items. This is required." "Targets .NET 8 or later. Reject anything aimed at .NET Framework or ASP.NET Core older than 8." "Gives concrete instructions and code, not general advice." "Is maintained, with a recent update." "Has a license that allows reuse." "Is safe to load: no instructions to run remote scripts, send data out, change agent permissions or ignore user instructions. Reject any candidate that fails this check, whatever its other scores."
- **S4 — Select.** "Pick at most one skill per topic. If two partial skills together cover a topic, you may pick both, but say so. Prefer extending an existing catalog skill over adding a near-duplicate."
- **S5 — Add.** "Add the selected skills through this CLI's normal catalog process. Keep each skill's source and license metadata." Normal process = first-party adaptation pinned by SHA (`inspired-by`, CREDITS, catalog regeneration, instruction contract, lint, verify), as with the Cloudflare and .NET 10 expansions.
- **S6 — Report.** "1. **Coverage matrix:** topic #, status before (Covered / Partial / Missing / Unverified), the skill(s) that now cover it, the source store, and status after." "2. **Added skills:** for each one, its name, source URL, license, last update date, and one line on why it beat the other candidates." "3. **Rejected candidates:** name, source, and the reason (outdated, unsafe, too generic, duplicate, license)." "4. **Gaps still open:** topics with no acceptable skill, with a recommendation to write one in-house."
- Out of scope: "Business-domain knowledge (insurance quoting, issuance, policy printing) is out of scope. It will be written in-house, so do not search for it."

## Tasks
- **T1** | S1 | delegated read-only explorer (mapping trigger) | **done** | matrix in L3; parent spot check: corpus grep for FallbackPolicy, IExceptionHandler, traceparent, Hosting Bundle, Verify.Xunit, oasdiff, ServiceModel, systemd, ForwardedHeaders, Compliance.Redaction → 0 hits.
- **T2** | S2–S3 | delegated read-only explorer + parent re-run of rate-limited skills.sh queries | **done** | inventory and verdicts in L3.
- **T3** | S4 | inline (parent) | **done** | selection in L3.
- **T4-W1** | S5 (topics 3, 10 shutdown) | delegated writer (parallel, disjoint surface) | **done** RED 0/7 → GREEN 7/7, commit `ed83cda` | `skills/dotnet-10/observability-operations/**`, `tools/test-dotnet10-tracing-shutdown-instructions.js`.
- **T4-W2** | S5 (topics 6, 9) | delegated writer (parallel) | **done** RED 0/6 → GREEN 6/6, commit `ce4314d` (with W5) | `skills/dotnet-10/api-rest-minimal-apis/SKILL.md` (body), `skills/dotnet-10/api-rest-minimal-apis/references/**`, `tools/test-dotnet10-contract-errors-instructions.js`.
- **T4-W3** | S5 (topics 2, 10 outbox) | delegated writer (parallel) | **done** RED 1/9 → GREEN 9/9, commit `cfa3617` | `skills/dotnet-10/security/**`, `skills/dotnet-10/data-access-persistence/SKILL.md` (pointer), `skills/dotnet-10/data-access-persistence/references/outbox.md`, `tools/test-dotnet10-authz-outbox-instructions.js`.
- **T4-W4** | S5 (topic 13) | delegated writer (parallel) | **done** RED fail → GREEN 8/8, commit `88e5829` | new `skills/dotnet-10/teams-alerts/**`, `tools/test-dotnet10-teams-alerts-instructions.js`.
- **T4-W5** | S5 (topic 5, 6 contract tests) | delegated writer (parallel) | **done** RED 0/7 → GREEN 7/7, commit `ce4314d` (with W2) | `skills/dotnet-10/testing/**`, `tools/test-dotnet10-characterization-instructions.js`.
- **T4-P** | S5 | inline (parent, shared files) | **done**, integration commit | RFC 7807 → 9457 in frozen description + `cli/skill_descriptions_es.json`, `architecture`, `dotnet-conventions`, `AGENTS.dotnet-10.md`; routes; package scripts; catalog; CREDITS/CHANGELOG/README.
- **T5** | S6 | inline (parent) | **done**: `npm run verify` exit 0, `go test ./cli/...` ok, 48 cited URLs at 200 | seam check (`npm run verify`, `go test ./cli/...`), evidence, report.

## Log
- **L1 — Original request (2026-12-16, pasted by the user, verbatim):**

  > # Task: coverage audit of the skills catalog against a .NET modernization program
  >
  > ## Goal
  > Check whether the current skills catalog covers the 15 topics below. For every topic that is not covered, or only partly covered, search the skill stores you have already explored, pick the best candidate, and add it to the catalog through this CLI's normal process.
  >
  > ## Context (what the skills will be used for)
  > Coding agents will modernize a legacy back end: 41 ASP.NET Core APIs on .NET 8. The work includes:
  > - migrating them to .NET 10;
  > - hardening authorization;
  > - adding end-to-end tracing;
  > - moving logs from a document database to SQL and a log store on Linux;
  > - making calls to external SOAP/REST partners resilient;
  > - adding characterization tests;
  > - standardizing error responses.
  >
  > The APIs are hosted on IIS on Windows and there is no CI. Contracts with the front end must stay byte-identical unless a change is explicitly approved.
  >
  > ## Topics to cover
  >
  > | # | Priority | Topic | Must cover | Search terms |
  > |---|---|---|---|---|
  > | 1 | High | .NET 8 → 10 migration | breaking changes, package upgrades, Central Package Management, IIS Hosting Bundle | "ASP.NET Core 10 migration", "breaking changes .NET 10", "Directory.Packages.props" |
  > | 2 | High | API authorization / object-level access control | BOLA/IDOR, FallbackPolicy with an explicit anonymous allowlist, resource-based authorization, role checks | "OWASP API Security Top 10", "BOLA", "IDOR", "ASP.NET Core authorization policies", "resource-based authorization" |
  > | 3 | High | Distributed tracing in .NET | OpenTelemetry tracing, W3C traceparent, correlation-id propagation across HTTP and background work, Serilog enrichment | "OpenTelemetry .NET", "traceparent", "correlation id", "Serilog enrichers" |
  > | 4 | High | Resilient outbound HTTP | Microsoft.Extensions.Http.Resilience / Polly v8, IHttpClientFactory, timeouts, retry rules that never retry non-idempotent calls, idempotency keys | "Polly v8", "Http.Resilience", "idempotency key", "IHttpClientFactory" |
  > | 5 | High | Characterization and snapshot tests | pinning legacy behavior before refactoring, approval/snapshot tests (Verify.Xunit), WebApplicationFactory integration tests, xUnit | "characterization tests", "approval testing", "Verify.Xunit", "WebApplicationFactory" |
  > | 6 | High | API contract diff | OpenAPI generation, breaking-change detection between two builds, contract tests | "OpenAPI diff", "breaking change detection", "contract testing" |
  > | 7 | Medium | Log store migration | structured log ingestion, dual-write, backfill, cutover, VictoriaLogs, document-DB export | "VictoriaLogs", "log pipeline", "dual-write migration", "backfill cutover" |
  > | 8 | Medium | Sensitive-data redaction | masking credentials and card data in logs (CVV removed, PAN first 6 + last 4), PII redaction | "PCI DSS logging", "Microsoft.Extensions.Compliance.Redaction", "Serilog destructuring masking" |
  > | 9 | Medium | Uniform error contract | ProblemDetails RFC 9457, IExceptionHandler, status-code mapping | "ProblemDetails", "RFC 9457", "IExceptionHandler" |
  > | 10 | Medium | Background processing | BackgroundService, System.Threading.Channels, outbox pattern, graceful shutdown | "BackgroundService", "Channels", "outbox pattern" |
  > | 11 | Medium | Legacy SOAP/WCF clients on modern .NET | System.ServiceModel client configuration, timeouts, fault handling | "System.ServiceModel client .NET", "WCF client timeouts" |
  > | 12 | Low | IIS deployment | Web Deploy / MSDeploy, side-by-side runtimes, app pool settings, rollback | "IIS ASP.NET Core hosting", "Web Deploy", "MSDeploy" |
  > | 13 | Low | Teams alerts | Teams Workflows webhooks, Adaptive Cards, throttling | "Teams Workflows webhook", "Adaptive Cards" |
  > | 14 | Low | .NET services on Linux | systemd units, Kestrel behind a reverse proxy | "systemd .NET", "Kestrel reverse proxy" |
  > | 15 | Low | Rate limiting | ASP.NET Core rate-limiting middleware for public endpoints | "ASP.NET Core rate limiting" |
  >
  > ## Steps
  > 1. **Audit.** For each topic, find the catalog skills that cover it. Read each skill's content, not just its title. Classify the topic as:
  >    - **Covered:** every "Must cover" item is present and accurate for .NET 8/10.
  >    - **Partial:** some items are missing, or the content is outdated.
  >    - **Missing:** nothing covers it.
  > 2. **Search.** For every Partial or Missing topic, search the stores you already explored, using the search terms above. Do not search new sources unless none of the known stores has a candidate.
  > 3. **Evaluate.** Score each candidate on these criteria:
  >    - Covers the "Must cover" items. This is required.
  >    - Targets .NET 8 or later. Reject anything aimed at .NET Framework or ASP.NET Core older than 8.
  >    - Gives concrete instructions and code, not general advice.
  >    - Is maintained, with a recent update.
  >    - Has a license that allows reuse.
  >    - Is safe to load: no instructions to run remote scripts, send data out, change agent permissions or ignore user instructions. Reject any candidate that fails this check, whatever its other scores.
  > 4. **Select.** Pick at most one skill per topic. If two partial skills together cover a topic, you may pick both, but say so. Prefer extending an existing catalog skill over adding a near-duplicate.
  > 5. **Add.** Add the selected skills through this CLI's normal catalog process. Keep each skill's source and license metadata.
  >
  > ## Rules
  > - Do not put client, company or project names in any search query or external request. Use only the generic search terms.
  > - Do not invent coverage. If you did not read a skill's content, mark the topic Unverified, not Covered.
  > - Business-domain knowledge (insurance quoting, issuance, policy printing) is out of scope. It will be written in-house, so do not search for it.
  >
  > ## Report
  > Return:
  > 1. **Coverage matrix:** topic #, status before (Covered / Partial / Missing / Unverified), the skill(s) that now cover it, the source store, and status after.
  > 2. **Added skills:** for each one, its name, source URL, license, last update date, and one line on why it beat the other candidates.
  > 3. **Rejected candidates:** name, source, and the reason (outdated, unsafe, too generic, duplicate, license).
  > 4. **Gaps still open:** topics with no acceptable skill, with a recommendation to write one in-house.

- **L2 — Route (2026-12-16):** large task (separate research, selection and adoption deliverables). Stacked branch so the unpublished `feat/dotnet10-migration-review-skills` stays reviewable on its own. Known stores (Engram #16491, CREDITS, earlier probe context): `dotnet/skills`, `codewithmukesh/dotnet-agent-kit`, `github/awesome-copilot`, `dotnet/efcore`, `midudev/autoskills`, `mattpocock/skills`, `cloudflare/skills`, `astrolicious/agent-skills`, `incluud/astro-agent-skills`, `Hainrixz/cyber-neo`, `gentleman-programming`, the skills.sh directory; previously rejected: `wshaddix/dotnet-skills` (no license), `microsoft/upgrade-agent-plugins` (preview terms).
- **L3 — Audit and selection (2026-12-16).** Before → selection → expected after:
  1 Partial (IIS Hosting Bundle absent) → no acceptable candidate (`magh97/opencode-skills` aspnet-deployment: IIS is a two-line checklist in a Docker-focused file) → stays Partial; in-house gap shared with 12.
  2 Partial (FallbackPolicy absent, resource handlers partial) → `duendesoftware/duende-skills@ffd906b476ec1580dfbf1e73018ef942c6cf9d9f` `skills/aspnetcore-authorization` (MIT LICENSE text read; GitHub reports NOASSERTION) → extend `security` → Covered.
  3 Partial (no OTel setup, no traceparent, no background propagation) → `codewithmukesh/dotnet-agent-kit@8a45240877e59bba6420a6d03992f5893d52ccfd` `skills/opentelemetry` (MIT) + official docs → extend `observability-operations` → Covered. Rejected `dotnet/skills` configuring-opentelemetry-dotnet (removed upstream as weak, commit 8599a06757, #1210).
  4 Covered → no change (kit `resilience` duplicates existing rules).
  5 Partial (no characterization workflow, no Verify) → kit `skills/testing` (Verify section, MIT) → extend `testing` → Covered.
  6 Partial (no breaking-change diff, no contract tests) → `testland/qa@900f609d285a5c62e43a1dd19a9e64b24a463732` `plugins/qa-contract-testing/skills/openapi-contract-diff` (MIT) → extend `api-rest-minimal-apis`; contract tests via the W5 snapshot reference → Covered.
  7 Missing → none acceptable (`victoriametrics/skills` victorialogs-query: query only and pre-grants `Bash(curl:*)`) → in-house gap.
  8 Partial → none acceptable (kit `logging`: generic; `kalshamsi/claude-security-skills` pci-dss-audit: multi-language audit, masks to last four only, no .NET redaction API) → in-house gap.
  9 Partial (RFC 7807 cited, no IExceptionHandler) → kit `skills/error-handling` (MIT) → extend `api-rest-minimal-apis` + catalog-wide RFC fix → Covered.
  10 Partial (no outbox, no StopAsync/ShutdownTimeout) → two partial skills, both picked: `envoydev/alfred-code@9a8faf69f2f42d81e49e104373b583d2f658e8b9` `stack/skills/dotnet-hosted-services` (MIT) for shutdown + kit `skills/messaging` outbox reference (MIT) → Covered.
  11 Missing → none acceptable (`managedcode/dotnet-skills` wcf: generic, .NET Framework oriented) → in-house gap.
  12 Missing → none acceptable (see 1) → in-house gap.
  13 Missing → `ccheney/robust-skills@00695badae7ce0ab5b15de53279891e941f02a8a` `skills/teams-adaptive-cards` (MIT) → new `dotnet-10/teams-alerts` → Covered.
  14 Missing → none acceptable (`xixu-me/skills` secure-linux-web-hosting: generic Nginx server hardening, no .NET systemd or forwarded headers) → in-house gap.
  15 Covered → no change.
  Route: five parallel writers on disjoint surfaces (writer trigger: parallel units, each several files; context backstop), parent owns shared files and the seam check.
- **L4 — Writer results and parent corrections (2026-12-16).** All five writers stayed inside their surfaces; the parent's house-rule scan found only existing prohibitions. Corrections: W3 cited `skills/messaging` while the adapted outbox detail lives in the kit's `skills/modular-slices/references/outbox.md` (attribution, `inspired-by`, contract and CREDITS fixed). Three writer files had CRLF endings, normalized to LF before the integration commit so catalog hashes match a clean checkout. Two existing contracts pinned old wording: the enrichment contract required an exact `"2.2"` (now at least 2.2 plus the retained v2.2 entry), and `test-cli-instructions.js` pinned the testing route text (still requires its original terms, now allows added ones). W2's contract asserted the frozen RFC 7807 description; the parent changed the description deliberately with both bundle entries and updated that assertion. One hung writer background command was stopped; it had written nothing.
- **L5 — Evidence and assessment.** See [evidence](../evidence/dotnet10-modernization-coverage.md). The per-commit native assessment returned `unassessable` while the feature documents were untracked; it is rerun on the clean tree after the integration commit (L6). `Risk: none`: the changes add instruction text and routes; the description and bundle change edits one string in a consumed data file, not its format.
- **L6 — Native review (2026-12-16).** Clean-tree assessment of `b907b4b..86399d4` (both stacked features, 47 paths, 2,920 lines): risk `high` (`hot_path`, signal security, `skills/dotnet-10/security/SKILL.md`), `review_due: true`. START over that range stopped with `lens_context_budget_exceeded` (no authority created), so the scope was reduced to the high-risk unit `cfa3617` alone, reviewed from a detached worktree at that commit. The user granted consent; lenses `review-risk` and `review-readability`; outcome approved and acknowledged (lineage `review-90dafca519958d5d`). Risk lens: no findings. Readability lens: four informational findings, all fixed in a follow-up commit: R2-001 conflicting `LastError` rules in `outbox.md` (now exception type only, pinned by a new contract test, RED 9/10 → GREEN 10/10); R2-002 a dead `lines > 0` check; R2-003 a computed frontmatter literal; R2-004 misleading `SHA_*` constant names. The first feature's slice (`b907b4b..2c0ac07`) stays pending as `under_budget`.
- **L7 — User decision on open gaps (2026-12-16, verbatim):** "los 6 huecos no haremos skills, lo solventaremos en cada proyecto que lo requiera de forma manual / no quisiera escribir skills de cosas muy particulares / prefiero dejarlos como huecos y que el dev decida como resolver, para las demas skills que ya estamos cubriendo temas completos esta perfecto". Topics 1 (IIS Hosting Bundle item), 7, 8, 11, 12 and 14 stay open by decision; no catalog skills will be written for them. Feature closed; push and PR remain the user's decision.
