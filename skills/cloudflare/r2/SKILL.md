---
name: r2
description: >
  Set access, streaming and cleanup rules for Cloudflare R2 objects.
  Trigger: When changing bucket bindings, private delivery, direct uploads, listings or lifecycle rules.
license: Apache-2.0
metadata:
  author: Zesh-One
  version: "1.0"
  inspired-by: "https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0/skills/cloudflare/references/r2"
  catalog:
    topics: ["data-access"]
    descriptionEs: "Se aplica al modificar enlaces de buckets R2, entrega privada de objetos, cargas directas, listados o reglas de ciclo de vida."
allowed-tools: Read Edit Write Bash Glob Grep
---

## When to Use

- A Worker serves private objects, signs direct transfers or lists keys for a tenant.
- A change affects where uploads land, who can read them or how abandoned uploads are cleaned up.

## Critical Patterns

### Rule 1 — Do: identify the bucket and its exposure; Don't: assume local isolation

Inspect the installed Wrangler version, compatibility settings, bucket bindings and generated types first. For the selected environment check local vs remote data, jurisdiction and location settings, public access via a custom domain or `r2.dev`, CORS and lifecycle rules.

**Why**: a local Worker can use a remote bucket; changing a local handler does not close a separate public access path.

### Rule 2 — Do: use the binding inside Workers; Don't: distribute signing credentials

For direct client uploads or downloads, authorize the specific operation on the server, then issue short-lived presigned URLs through the S3-compatible API. Keep credentials scoped to the required bucket and operations, server-side only, never in client code.

**Why**: the client needs temporary access to one object, not the power to sign requests for other keys.

### Rule 3 — Do: derive keys from verified ownership; Don't: trust a supplied path

Normalize and validate the user-controlled suffix; reject traversal segments, ambiguous encodings and unexpected separators rather than silently repairing them. Derive the ownership prefix from authenticated identity, not a request parameter. In the Worker, authorize the caller for the final key and operation before serving private objects or issuing a signed URL.

**Why**: a syntactically valid key can still identify another tenant's data.

### Rule 4 — Do: stream the body; Don't: buffer an object of unknown size

Pass request bodies to the binding and object body streams to the response. Use `httpMetadata` for intended HTTP properties and `customMetadata` for application attributes; do not echo arbitrary attributes as headers.

**Why**: buffering makes memory use grow with object size, while streaming lets the transfer proceed incrementally.

### Rule 5 — Do: honor ETag conditions; Don't: confuse absence with a precondition

Pass request conditions to the binding. On a conditional read distinguish a missing object from a metadata-only result for a failed condition. Select the response from the request's condition, and use `httpEtag` for the quoted ETag header.

**Why**: returning not-found for an unchanged object breaks conditional clients.

### Rule 6 — Do: continue a scoped listing; Don't: infer completion from page size

For `list()`, continue while `truncated` is true. Use the returned cursor with the same prefix and delimiter and retain any metadata options on each page.

**Why**: dropping the tenant prefix changes what is listed; a short page does not establish that the listing is complete.

### Rule 7 — Do: plan multipart completion and cleanup; Don't: leave abandoned parts

For large uploads use multipart, track the upload ID and part results, and complete only the intended upload. On abandonment, abort it under the approved cleanup policy; check lifecycle coverage for incomplete uploads.

**Why**: a failed client cannot be relied on to send a final cleanup request.

### Rule 8 — Do: obtain approval for remote changes; Don't: widen access to fix authorization

In a remote account, deleting objects or buckets or changing public access or CORS requires explicit user approval naming the target and change. Keep private buckets private; correct the authorization decision instead.

**Why**: a new public route bypasses the Worker rather than fixing its access checks.

## Constraints & Tradeoffs

- Keep installed types and configuration as the baseline. Verify needed S3 operations; do not assume every S3 feature is supported.
- Installing dependencies, deploying, applying remote migrations or rotating secrets requires separate explicit user approval.

## Anti-Patterns

- Treating a browser CORS success as evidence that a caller owns an object.
- Caching a private response for shared public reuse after checking only the first caller.

## Progressive Disclosure

- For conditions, metadata or a listing change, consult the [binding API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/index.md).
- Before signing browser transfers, check [presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/index.md) and [CORS](https://developers.cloudflare.com/r2/buckets/cors/index.md) separately.
- Before choosing part sizes or estimating storage cost, retrieve current [limits](https://developers.cloudflare.com/r2/platform/limits/index.md) and [pricing](https://developers.cloudflare.com/r2/pricing/index.md).

## Resources

- [Worker runtime and bindings](../workers/SKILL.md)
- [Cloudflare security](../security/SKILL.md) and [shared security baseline](../../shared/security/baseline.md)
- [Pinned upstream R2 references](https://github.com/cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0/skills/cloudflare/references/r2)

## Changelog

### v1.0 — 2026-12-04
- Established R2 access, transfer, pagination and cleanup rules.
