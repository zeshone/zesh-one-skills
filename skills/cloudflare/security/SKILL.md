---
name: security
description: >
  Cloudflare-specific security defaults for Workers: secrets and Secrets Store, token generation and comparison,
  Turnstile verification, Cloudflare Access, CORS and edge protection with WAF and rate limiting.
  Trigger: When a Worker's secrets, authentication, bot verification, exposed routes, CORS, WAF or rate limiting change.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0/skills/workers-best-practices; https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0/skills/cloudflare/references; https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0/skills/turnstile-spin"
  catalog:
    descriptionEs: "Criterios de seguridad específicos de Cloudflare para Workers: secrets y Secrets Store, generación y comparación de tokens, verificación de Turnstile, Cloudflare Access, CORS y protección en el borde con WAF y rate limiting. Se aplica cuando cambian los secrets, la autenticación, la verificación de bots, las rutas expuestas, CORS, el WAF o el rate limiting de un Worker."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

- Add, read or rotate a credential used by a Worker.
- Generate tokens or compare secrets, signatures or API keys.
- Protect a form or endpoint with Turnstile, Cloudflare Access, WAF rules or rate limiting.
- Expose a new route, Preview URL or cross-origin API.

The [shared security baseline](../../shared/security/baseline.md) stays active; this skill only adds Cloudflare mechanisms. Application authorization, validation and logging rules still come from the baseline and its checks.

## Critical Patterns

### Rule 1 — Do: Worker secrets or Secrets Store; Don't: credentials in `vars`, source or config

Use `wrangler secret put` for credentials that belong to one Worker and Secrets Store for account-level credentials several services share and rotate together. Keep non-secret settings in `vars`. Keep local secret files ignored by version control.
**Why**: `vars` and config files are committed and visible to anyone with repository access.

### Rule 2 — Do: never print secret values; Don't: pass them as command arguments

Use the documented interactive or stdin input for secret commands, and diagnose failures with names, bindings and environments, never values. Do not ask the user to share a secret in chat.
**Why**: arguments, logs and transcripts persist far beyond the operation.

### Rule 3 — Do: treat secret changes as deployments

`wrangler secret put` deploys a new version immediately; use the versions-based secret workflow when the change must be staged. A secret change, deletion or rotation in a remote account requires explicit user approval, the target environment named and every consumer identified.
**Why**: deleting or editing a shared credential breaks every consumer at once.

### Rule 4 — Do: Web Crypto for randomness; Don't: `Math.random()`

Use `crypto.randomUUID()` for identifiers and `crypto.getRandomValues()` for token bytes.
**Why**: `Math.random()` is predictable and unsafe for session IDs, nonces or tokens.

### Rule 5 — Do: constant-time comparison; Don't: `===` on secrets

Hash both values to a fixed length, then compare with `crypto.subtle.timingSafeEqual`; do not return early on a length mismatch.
**Why**: direct comparison leaks timing information about the expected value.

### Rule 6 — Do: verify Turnstile server-side with Siteverify

The browser sends the token to the application's backend, which calls Siteverify with the secret, requires `success`, and checks the expected `action` and `hostname` before running the existing handler. Tokens are single-use and expire; reset the widget when the page stays open after a submission.
**Why**: a token checked only in the browser, or without action/hostname checks, can be forged or replayed from another surface.

### Rule 7 — Do: validate Cloudflare Access tokens in the Worker

When a route sits behind Cloudflare Access, verify the `Cf-Access-Jwt-Assertion` JWT against the team's certificates, issuer and the application `aud` tag, then apply the application's own authorization.
**Why**: a route reachable outside Access, or a header trusted without verification, bypasses the policy.

### Rule 8 — Do: explicit CORS allowlists

Return allowed origins from a configured list, answer preflight requests deliberately, and never combine a wildcard origin with credentials.
**Why**: a reflected or wildcard origin with cookies lets any site act as the user.

### Rule 9 — Do: the narrowest WAF or rate limiting change the evidence supports

Inspect the zone or account and existing rules first; scope new rules and exceptions to specific hosts, paths and methods; protect login and token endpoints with rate limiting keyed on suitable characteristics. Changes to remote rulesets require explicit user approval.
**Why**: broad skip rules disable protections for unrelated traffic, and replacing a ruleset can remove existing rules.

### Rule 10 — Do: decide access for every exposed URL

Preview URLs are public unless access controls are configured; the same applies to `workers.dev` routes and public R2 buckets. Tell the user and let them choose the protection.
**Why**: preview and default routes often bypass the production domain's protections.

## Constraints & Tradeoffs

- **Worker secret vs Secrets Store**: per-Worker secrets are simpler; Secrets Store centralizes sharing, permissions and audit, but a change affects every consumer.
- **Rotation**: plan for old and new credential validity, consumer rollout, verification, rollback and revocation; the platform's secret operations alone are not a zero-downtime rotation protocol.
- **Edge vs application controls**: WAF, rate limiting, Turnstile and Access reduce exposure; they do not replace authentication, authorization and validation in the application.
- **Plan features**: WAF capabilities, attack scores and rate limiting options vary by plan; retrieve them instead of assuming availability.

## Anti-Patterns

- API keys in `vars`, `wrangler.toml`/`wrangler.jsonc`, client bundles or test fixtures.
- Returning raw upstream or internal errors that include credentials or stack traces.
- Calling Siteverify from the browser, or skipping it when the token is missing.
- Trusting identity headers (`Cf-Access-Authenticated-User-Email`, `CF-Connecting-IP`) for authorization without verifying the request path.
- A blanket WAF exception to fix one false positive.

## Progressive Disclosure

1. **First**: the shared baseline, then Rules 1–3 for any credential change.
2. **Tokens, signatures or webhooks**: Rules 4–5.
3. **Forms, bots or protected apps**: Rules 6–7.
4. **New public routes, cross-origin APIs or edge rules**: Rules 8–10 and Constraints & Tradeoffs.

## Resources

- Shared security baseline: [../../shared/security/baseline.md](../../shared/security/baseline.md)
- Application and delivery checks: [../../shared/security/application-checks.md](../../shared/security/application-checks.md), [../../shared/security/delivery-checks.md](../../shared/security/delivery-checks.md)
- Workers runtime rules: [../workers/SKILL.md](../workers/SKILL.md)
- Worker secrets: https://developers.cloudflare.com/workers/configuration/secrets/
- Secrets Store: https://developers.cloudflare.com/secrets-store/
- Web Crypto: https://developers.cloudflare.com/workers/runtime-apis/web-crypto/
- Turnstile server-side validation: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- Cloudflare Access JWT validation: https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/validating-json/
- WAF and rate limiting rules: https://developers.cloudflare.com/waf/
- Adapted from `cloudflare/skills` at `47dfc2ce969bf62acf8bc231198ade4bb02712e0` (Apache-2.0): workers-best-practices security section, secrets-store and waf references, turnstile-spin.

## Changelog

### v1.0 — 2026-12-04
- Initial first-party adaptation of the upstream Cloudflare security guidance into the repository's operational format.
