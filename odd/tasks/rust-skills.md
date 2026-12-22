# Rust skill domain
Objective: add a first-party `rust` skill domain (conventions, migration, security, performance, data access), sanitized to the rubric.
Branch: `feat/rust-skills`, based on `1d3b010`; delivery: ask-on-risk (local work-unit commits only). Checks: `node tools/test-rust-instructions.js`, `npm run verify`, `go test ./cli/...`.

## Specs
- **S1 — Scope:** User: "quiero agregar un bloque de skills de rust\n- migracion a rust\n- convenciones y buenas practicas", extended with "- seguridad\n- performance\n- datos". Skills: `rust-migration`, `rust-conventions`, `rust-security`, `rust-performance`, `rust-data-access`.
- **S2 — Domain:** `skills/rust/`, `AGENTS.rust.md`, lint root, catalog scope, records. Follows the Cloudflare domain precedent.
- **S3 — Assumptions (not user statements):** migration is source-language agnostic, with a semantics reference for C#, TypeScript/JavaScript, Go and C/C++; "datos" means data access and persistence; names carry the `rust-` prefix to avoid colliding with the existing `security` and `performance` skills.
- **S4 — Quality:** `docs/skills-review-rubric.md`; version-dependent facts checked against primary documentation; no installs, migrations or deploys implied.

- **S5 — Distillation:** User: "destilalas\nintegralas al catalogo\nactualiza el proyecto\nactualiza documentacion\ntodo en automatico". Distill the surveyed sources into our own versions; catalog, project wiring and documentation included.

## Tasks
- **T1** | S1,S3,S4,S5 | inline | **done** | RED 0/18 → 16/24 → GREEN 24/24; five skills and four references.
- **T2** | S2,S5 | inline | **done** | Domain wiring, catalog, pipelines and records; `npm run verify` exit 0.
- **T3** | S5 | inline | **done** | CLI detects `Cargo.toml`; RED then GREEN; `go test ./cli/...` ok.

## Log
- **L1 — Original request (2026-12-21):** "quiero agregar un bloque de skills de rust\n- migracion a rust\n- convenciones y buenas practicas"
- **L2 — Extension (2026-12-21):** "- seguridad\n- performance\n- datos"
- **L3 — Sources:** Rust 1.100.1 stable (2026-11-27), edition 2024 (since 1.85), SQLx 0.9.1, Tokio 1.55.0. Conceptual: `microsoft/rust-guidelines@28f83063c12243ff21247bf19f7d746328b5c293` (MIT), `apollographql/skills@7bb6475737811c4e20d6cee177d582b091ad44e0` (MIT). No Rust toolchain is installed locally, so nothing is compiled.
- **L4 — Probes (2026-12-21):** User: "para ello lanza 4 sondas de busqueda en los almacenes utilizados anteriormente\n2 tuyas\n2 de Pi\ntodas con el mismo goal distinta redaccion". All four recommended distilling and none adding a skill unchanged. Engram #16716.
- **L5 — Approval (2026-12-22):** "si\ndestilalas\nintegralas al catalogo\nactualiza el proyecto\nactualiza documentacion\ntodo en automatico". Push, PR, merge and release are not included and stay the user's decision.
- **L6 — Evidence:** see [evidence](../evidence/rust-skills-adoption.md). Risk: none of items 1–6 (additive domain and one additive manifest detection).
- **L7 — Review and publication (2026-12-21):** User asked "necesitas algo para hacer el goal y publicar la nueva release?", then chose to review the change and "Publicar todo": issue, push, PR and admin merge, followed by the v2.12.0 release with a temporary `gh` account switch. Native review `review-647a8ecfbb401048` approved with no blocking findings; its non-blocking findings are fixed in a follow-up commit.
