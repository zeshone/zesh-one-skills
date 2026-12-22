# Credits

Atribución de assets, skills y herramientas de terceros presentes en este repositorio.

## Assets Vendor

| Asset | Autor | Licencia | Ubicación |
|-------|-------|----------|-----------|
| `github-pr` | [gentleman-programming](https://github.com/gentleman-programming) | — ¹ | `skills/shared/github-pr/` |
| `skill-creator` | [gentleman-programming](https://github.com/gentleman-programming) | — ¹ | `.github/skills/skill-creator/` |

> ¹ **Nota sobre licencia vendor**: La licencia de los assets originales de `gentleman-programming` no está confirmada al momento de esta release interna. Se usan con atribución explícita. Esta nota deberá actualizarse cuando se confirme la licencia upstream.

## Autoría Zesh

Los siguientes skills son de autoría propia del proyecto `zesh-one`:

| Dominio | Ubicación |
|---------|-----------|
| Backend (.NET 8 REST API) | `skills/backend/` |
| Frontend (Next.js 15, React 19, Tailwind 4, Zod 4, Zustand 5, TanStack Query, shadcn/ui, security, TypeScript) | `skills/frontend/` |
| Apps móviles (Ionic Angular, Capacitor) | `skills/apps/` |
| Contratos de interacción CLI | `skills/shared/cli-design/` |
| Diagnóstico de errores | `skills/shared/diagnosing-bugs/` |
| Accesibilidad web e híbrida | `skills/shared/accessibility/` |
| Astro 7 | `skills/frontend/astro-7/` |
| Cloudflare (Workers, D1, R2, seguridad) | `skills/cloudflare/` |
| .NET 10 / C# 14 (APIs, CLI, Windows Forms, migración y revisión) | `skills/dotnet-10/` |
| Rust (convenciones, migración, seguridad, rendimiento y datos) | `skills/rust/` |

Los skills de `skills/frontend/` tienen inspiración conceptual en los originales de `gentleman-programming` pero son obras derivadas con modificaciones sustanciales — arquitectura, convenciones, ejemplos y reglas propias de Zesh-One.

La guía `frontend/testing` es de autoría del proyecto: criterios de evidencia y comportamiento observable adaptados a sus rutas SPA, seguridad y convenciones existentes; no importa una colección externa ni obliga a instalar un runner.

La guía `cli-design` es de autoría del proyecto y reutiliza sus límites de arquitectura, seguridad y pruebas. No incorpora contenido, scripts ni paquetes de una colección CLI externa.

La guía `diagnosing-bugs` es propia del proyecto y articula sus reglas existentes de seguridad, diagnóstico y regresión. No se importó una skill externa ni se inspeccionaron nuevas fuentes externas en esta fase.

La guía `accessibility` también es propia del proyecto: reúne criterios de interacción y límites de evidencia ya presentes en sus guías UI/testing, sin importar contenido externo, añadir herramientas ni certificar conformidad.

## Referencias conceptuales del piloto de adopción

El piloto adapta ideas puntuales a las reglas existentes; no importa colecciones, scripts ni dependencias de estas fuentes.

| Referencia | Uso acotado | Licencia declarada |
|------------|-------------|--------------------|
| [dotnet-claude-kit / architecture-advisor](https://github.com/codewithmukesh/dotnet-claude-kit) — Mukesh Murugan | Contexto, alternativas y costos antes de elegir arquitectura; sin umbrales rígidos | MIT |
| [mattpocock/skills](https://github.com/mattpocock/skills) — Matt Pocock | Abstracciones justificadas y referencias de instrucciones según contexto | MIT |
| [Cyber Neo](https://github.com/Hainrixz/cyber-neo) — Hainrixz | Inspiración del enriquecimiento de seguridad ya integrado; sin importar código ni flujo de auditoría | Sin nueva conclusión de licencia en este piloto |
| [midudev/autoskills](https://github.com/midudev/autoskills) | Descubrimiento de candidatos, sin incorporar contenido | CC BY-NC 4.0 en la raíz; las fuentes registradas varían |

Las revisiones consultadas, prácticas aceptadas/rechazadas y límites de evidencia están en el [registro del piloto](odd/evidence/architecture-adoption-pilot.md).

El enriquecimiento de las guías de testing .NET es propio del proyecto: escenarios de límites, efectos y tiempo/cancelación sobre sus reglas existentes. No importa otra colección ni unifica las convenciones de .NET 8 y .NET 10.

## Fuentes de las skills de Astro y Cloudflare

Las skills de `skills/cloudflare/` y `skills/frontend/astro-7/` son adaptaciones propias: el texto se reescribió con el formato operativo del repositorio y conserva enlaces a la documentación oficial. No se copiaron scripts, plugins ni archivos de referencia completos. Los registros de la adopción están en el [documento de la tarea](odd/tasks/astro-cloudflare-skills.md) y en la [evidencia](odd/evidence/astro-cloudflare-adoption.md).

| Fuente | Revisión inspeccionada | Uso | Licencia declarada |
|--------|------------------------|-----|--------------------|
| [cloudflare/skills](https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0) — Cloudflare | `47dfc2ce969bf62acf8bc231198ade4bb02712e0` | Obra derivada adaptada de `workers-best-practices`, `wrangler`, `workers-development`, `turnstile-spin`, `frameworks-on-cloudflare` y las referencias `d1`, `r2`, `secrets-store` y `waf`; cada skill registra su origen en `inspired-by` | Apache-2.0 (LICENSE inspeccionado) |
| [incluud/astro-agent-skills](https://github.com/incluud/astro-agent-skills/tree/4b4355ecea8e) — Incluud | `4b4355ecea8e` | Conceptual: renderizado estático primero, hidratación deliberada, contenido y accesibilidad; APIs verificadas contra la documentación de Astro 7 | MIT, copyright 2026 Incluud (LICENSE inspeccionado) |
| [astrolicious/agent-skills](https://github.com/astrolicious/agent-skills/tree/cb4839f3794189ebf35c55d3ba5d3876dff7acf0) | `cb4839f3794189ebf35c55d3ba5d3876dff7acf0` | Solo descubrimiento de temas; no se copió contenido | El repositorio no incluye archivo LICENSE; el frontmatter de su skill declara MIT, sin conclusión de licencia |
| [midudev/autoskills](https://github.com/midudev/autoskills/blob/579bc98259b0ba5f8ce0d9702c7d761a8fbd451a/packages/autoskills/skills-map.ts) | `579bc98259b0ba5f8ce0d9702c7d761a8fbd451a` | Descubrimiento de candidatos; no se incorporó contenido | CC BY-NC 4.0 en la raíz |

## Fuentes de las skills de migración, revisión, CLI y Windows Forms de .NET 10

Las skills `dotnet-migrate-8-to-10`, `dotnet-code-review`, `dotnet-test-review`, `dotnet-cli` y `winforms-net10`, y las referencias nuevas de `data-access-persistence` y `performance`, son adaptaciones propias: el texto se reescribió con el formato operativo del repositorio, se verificó contra la documentación oficial de Microsoft y conserva sus enlaces. No se copiaron scripts, plugins ni archivos de referencia completos. Los registros de la adopción están en el [documento de la tarea](odd/tasks/dotnet10-migration-review-skills.md) y en la [evidencia](odd/evidence/dotnet10-migration-review-adoption.md).

| Fuente | Revisión inspeccionada | Uso | Licencia declarada |
|--------|------------------------|-----|--------------------|
| [dotnet/skills](https://github.com/dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9) — .NET Foundation | `39efde2d4369230af3e5f430c8c65d79e5287ea9` | Obra derivada adaptada de `migrate-dotnet8-to-dotnet9`, `migrate-dotnet9-to-dotnet10`, `winforms-expert`, `test-review` y `optimizing-ef-core-queries`; cada skill registra su origen en `inspired-by` | MIT, copyright .NET Foundation and Contributors (LICENSE inspeccionado) |
| [codewithmukesh/dotnet-agent-kit](https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd) — Mukesh Murugan | `8a45240877e59bba6420a6d03992f5893d52ccfd` | Obra derivada adaptada de `code-review` y `console-cli`; idea de auditoría de paquetes y licencias de `migrate` | MIT, copyright 2025 Mukesh Murugan (LICENSE inspeccionado) |
| [github/awesome-copilot](https://github.com/github/awesome-copilot/blob/09282f29d6d8c7d54a4b503fb9aa02b606f49cf4/skills/system-commandline-cli/SKILL.md) — GitHub | `09282f29d6d8c7d54a4b503fb9aa02b606f49cf4` | Conceptual: organización de comandos de `system-commandline-cli` para `dotnet-cli`; las firmas se verificaron contra System.CommandLine 2.0.0 | MIT |
| [dotnet/efcore](https://github.com/dotnet/efcore/tree/264cf7a18a6881a98d85fdf7a2796f71a846578c/.agents/skills/code-review) — .NET Foundation | `264cf7a18a6881a98d85fdf7a2796f71a846578c` | Conceptual: estándar de evidencia, evaluación independiente antes de la narrativa del PR y control de falsos positivos | MIT, copyright .NET Foundation and Contributors (LICENSE inspeccionado) |
| [midudev/autoskills](https://github.com/midudev/autoskills/blob/a45b8d52a36c3b445cb8b9df634bf2242d7154a2/packages/autoskills/skills-map.ts) | `a45b8d52a36c3b445cb8b9df634bf2242d7154a2` | Descubrimiento de candidatos; no se incorporó contenido | CC BY-NC 4.0 en la raíz |

## Fuentes de la cobertura de modernización .NET

La skill `teams-alerts` y las ampliaciones de `security`, `observability-operations`, `api-rest-minimal-apis`, `testing` y `data-access-persistence` son adaptaciones propias: el texto se reescribió con el formato operativo del repositorio, se ajustó a las reglas de la casa y cada API, límite o valor por defecto se verificó contra documentación primaria. La auditoría, la selección y los candidatos descartados están en la [evidencia](odd/evidence/dotnet10-modernization-coverage.md) y en el [documento de la tarea](odd/tasks/dotnet10-modernization-coverage.md).

| Fuente | Revisión inspeccionada | Uso | Licencia declarada |
|--------|------------------------|-----|--------------------|
| [duendesoftware/duende-skills](https://github.com/duendesoftware/duende-skills/tree/ffd906b476ec1580dfbf1e73018ef942c6cf9d9f/skills/aspnetcore-authorization) — Duende Software | `ffd906b476ec1580dfbf1e73018ef942c6cf9d9f` | Obra derivada adaptada de `aspnetcore-authorization` para la política de respaldo, la lista explícita de endpoints anónimos y la autorización basada en recursos de `security` | MIT (texto del LICENSE; GitHub muestra NOASSERTION) |
| [codewithmukesh/dotnet-agent-kit](https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd) — Mukesh Murugan | `8a45240877e59bba6420a6d03992f5893d52ccfd` | Obra derivada adaptada de `opentelemetry`, `error-handling`, `testing` (sección de Verify), `modular-slices` (referencia de outbox) y `messaging` | MIT |
| [testland/qa](https://github.com/testland/qa/tree/900f609d285a5c62e43a1dd19a9e64b24a463732/plugins/qa-contract-testing/skills/openapi-contract-diff) — testland | `900f609d285a5c62e43a1dd19a9e64b24a463732` | Obra derivada adaptada de `openapi-contract-diff` para la detección de cambios incompatibles entre dos compilaciones | MIT |
| [envoydev/alfred-code](https://github.com/envoydev/alfred-code/tree/9a8faf69f2f42d81e49e104373b583d2f658e8b9/stack/skills/dotnet-hosted-services) — envoydev and Alfred Code contributors | `9a8faf69f2f42d81e49e104373b583d2f658e8b9` | Obra derivada adaptada de `dotnet-hosted-services` para el apagado ordenado de `BackgroundService` y canales | MIT |
| [ccheney/robust-skills](https://github.com/ccheney/robust-skills/tree/00695badae7ce0ab5b15de53279891e941f02a8a/skills/teams-adaptive-cards) — robust-skills contributors | `00695badae7ce0ab5b15de53279891e941f02a8a` | Obra derivada adaptada de `teams-adaptive-cards` para `teams-alerts`; no se incorporó su script de validación | MIT |

## Fuentes de las skills de Rust

Las skills de `skills/rust/` son versiones propias destiladas de varias fuentes: el texto se reescribió con el formato operativo del repositorio y las afirmaciones dependientes de versión se contrastaron con documentación primaria de Rust, Cargo, SQLx, Diesel, SeaORM, Tokio y .NET. No se copiaron scripts ni archivos de referencia. La selección, los descartes y los límites están en la [evidencia](odd/evidence/rust-skills-adoption.md).

| Fuente | Revisión inspeccionada | Uso | Licencia declarada |
|--------|------------------------|-----|--------------------|
| [po4yka/rust-skills](https://github.com/po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0) — Nikita Pochaev | `3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0` | Ideas destiladas de `rust-database`, `rust-security`, `rust-unsafe`, `rust-performance`, `rust-port` y `rust-discipline` | BSD-3-Clause, copyright 2026 Nikita Pochaev (LICENSE inspeccionado) |
| [rewrite-rs/skills](https://github.com/rewrite-rs/skills/tree/3401e9684565e101c8da6c196f66c01160f77c9a) — rewrite.rs | `3401e9684565e101c8da6c196f66c01160f77c9a` | Ideas destiladas de `port-to-rust` (contrato de paridad y estado final) y `rust-performance` | BSD-3-Clause, copyright 2026-Present rewrite.rs (LICENSE inspeccionado) |
| [luckberonne/rewrite-it-in-rust](https://github.com/luckberonne/rewrite-it-in-rust/tree/1b0f9edc307a6c171a1d517955e54b08a24ff20f) — luckberonne | `1b0f9edc307a6c171a1d517955e54b08a24ff20f` | Conceptual: pruebas de paridad y puente con C# | MIT, copyright 2026 luckberonne (LICENSE inspeccionado) |
| [JSBtechnologies/rustkb](https://github.com/JSBtechnologies/rustkb/tree/f9e8a464b53084a3d75e670e75c7f854e8ce1ba7/skills/rust-security) — Jeffrie Budde | `f9e8a464b53084a3d75e670e75c7f854e8ce1ba7` | Conceptual: límites de entrada, criptografía y secretos | MIT, copyright 2026 Jeffrie Budde (LICENSE inspeccionado) |
| [DenysMoskalenko/rust-powers](https://github.com/DenysMoskalenko/rust-powers/tree/6c61cae742285b30e55d2d0b8fd6524d23b5f333/skills/sea-orm-postgres) — Denys Moskalenko | `6c61cae742285b30e55d2d0b8fd6524d23b5f333` | Conceptual: transacciones componibles y paginación con SeaORM | Apache-2.0 (LICENSE inspeccionado) |
| [microsoft/rust-guidelines](https://github.com/microsoft/rust-guidelines/tree/28f83063c12243ff21247bf19f7d746328b5c293) — Microsoft | `28f83063c12243ff21247bf19f7d746328b5c293` | Conceptual: panics, solidez, errores y separación de FFI | MIT, copyright Microsoft Corporation |
| [leonardomso/rust-skills](https://github.com/leonardomso/rust-skills/tree/0e94a9e517cb2539bfd30694f5d785f610c27374) | `0e94a9e517cb2539bfd30694f5d785f610c27374` | Conceptual, a partir del informe de las sondas: invariantes con `expect` y tipos validados | MIT |
| [apollographql/skills](https://github.com/apollographql/skills/tree/7bb6475737811c4e20d6cee177d582b091ad44e0/skills/rust-best-practices) — Apollo GraphQL | `7bb6475737811c4e20d6cee177d582b091ad44e0` | Conceptual: `#[expect]` con motivo y organización de temas | MIT |

## Inspiraciones de las skills de apps

El metadato `inspired-by` de las skills de apps registra estas etiquetas. No se registró una URL de origen verificada, por lo que se conservan como identificadores sin enlace.

| Referencia | Uso registrado | Revisión inspeccionada | Licencia upstream |
|------------|----------------|------------------------|-------------------|
| `capawesome-team/ionic-angular` | Inspiración nombrada en [ionic-angular](skills/apps/ionic-angular/SKILL.md) | not recorded | not recorded |
| `ionic-capacitor/angular.md` | Etiqueta adicional en [ionic-angular](skills/apps/ionic-angular/SKILL.md) | not recorded | not recorded |
| `capawesome-team/ionic-capacitor` | Inspiración nombrada en [capacitor](skills/apps/capacitor/SKILL.md) | not recorded | not recorded |

El metadato no establece si el uso fue copiado o conceptual, ni la fuente exacta de `ionic-capacitor/angular.md`. Estas etiquetas y la declaración Apache-2.0 de las skills locales no permiten inferir una revisión upstream, una conclusión de licencia ni una inspección histórica.

## Dependencias del ensayo React DOM

El espécimen propio de `tools/fixtures/frontend-dom/` utiliza React/react-dom, Testing Library (React/DOM) y jsdom solo en su proyecto de pruebas opcional. Sus versiones, dependencias transitivas, licencias declaradas e integridad de descarga quedan en su `package-lock.json`; no se incorporan sus fuentes a la colección ni se añaden al paquete raíz. Esto no modifica la atribución de las skills ni implica una auditoría de licencias o seguridad de dependencias.

## Dependencias del ensayo xUnit

El espécimen propio de `tools/fixtures/dotnet-testing/` utiliza xunit, xunit.runner.visualstudio y Microsoft.NET.Test.Sdk, con sus dependencias transitivas, solo en el ensayo opcional. Su lockfile registra versiones y hashes; no incorpora sus fuentes ni modifica las dependencias raíz. La restauración desde nuget.org fue autorizada por separado, sin auditoría de seguridad o licencias implícita.

## Herramientas del ecosistema

| Herramienta | Autor | Uso en este repo |
|-------------|-------|-----------------|
| OpenCode | opencode.ai | Runtime del agente |
| Engram | gentleman-programming | Memoria persistente entre sesiones |
| Agents Team Lite | gentleman-programming | Orquestación de sub-agentes |
