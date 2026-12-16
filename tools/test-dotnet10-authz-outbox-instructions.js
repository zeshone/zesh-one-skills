'use strict';
// Instruction contracts only: no .NET SDK, database or HTTP client is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const files = {
  security: 'skills/dotnet-10/security/SKILL.md',
  authz: 'skills/dotnet-10/security/references/authorization.md',
  data: 'skills/dotnet-10/data-access-persistence/SKILL.md',
  outbox: 'skills/dotnet-10/data-access-persistence/references/outbox.md',
};
const text = Object.fromEntries(Object.entries(files).map(([key, file]) => [key, load(file)]));
const includes = (value, parts) => parts.forEach(part => assert.ok(value.includes(part), `Missing: ${part}`));
const frontmatter = value => (value.match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || '';
const body = value => value.replace(/^---\r?\n[\s\S]*?\r?\n---/, '');
const AUTHZ_SOURCE_PIN = 'duendesoftware/duende-skills/tree/ffd906b476ec1580dfbf1e73018ef942c6cf9d9f/skills/aspnetcore-authorization';
const OUTBOX_SOURCE_PIN = 'codewithmukesh/dotnet-agent-kit/blob/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/modular-slices/references/outbox.md';

test('security and data skills stay within the ceiling with frozen descriptions and pinned sources', () => {
  for (const key of ['security', 'data']) {
    assert.ok(text[key].trim().length > 0, `${files[key]}: missing or empty`);
    const lines = text[key].split(/\r?\n/).length;
    assert.ok(lines <= 220, `${files[key]}: ${lines} lines`);
  }
  includes(frontmatter(text.security), ['Security rules for .NET 10 Minimal API backends',
    'no-leakage error design.', 'input validation, account enumeration, ProblemDetails error, token storage, dependencies, infrastructure, CI/CD.']);
  includes(frontmatter(text.data), ['EF Core 10 + Npgsql data-access rules for .NET 10 REST APIs',
    'Trigger: DbContext, EF Core, IEntityTypeConfiguration, migration, Npgsql, AsNoTracking,']);
  assert.ok(frontmatter(text.security).includes(AUTHZ_SOURCE_PIN), 'security inspired-by pin');
  assert.ok(frontmatter(text.data).includes(OUTBOX_SOURCE_PIN), 'data inspired-by pin');
  assert.ok(frontmatter(text.data).includes('optimizing-ef-core-queries'), 'existing data source kept');
});

test('security keeps a fallback policy with an explicit anonymous allowlist', () => {
  includes(text.security, ['FallbackPolicy', 'SetFallbackPolicy', 'RequireAuthenticatedUser', 'AllowAnonymous', 'allowlist']);
  includes(text.authz, ['EndpointDataSource', 'IAllowAnonymous', 'allowlist', 'FallbackPolicy']);
});

test('security covers resource-based authorization', () => {
  includes(text.security, ['IAuthorizationService', 'AuthorizeAsync', 'AuthorizationHandler<']);
  includes(text.authz, ['AuthorizeAsync(', 'AuthorizationHandler<', 'load the resource', 'OperationAuthorizationRequirement']);
});

test('security covers BOLA/IDOR with owner-scoped queries, deliberate 404 vs 403 and cross-user tests', () => {
  includes(text.security, ['BOLA', 'IDOR', 'API1:2023', '404', '403']);
  includes(text.authz, ['owner-scoped', 'Testcontainers', 'user A', 'user B', '404', '403', 'API1:2023']);
});

test('security routes role checks through policies and cites BFLA', () => {
  includes(text.security, ['RequireRole', 'IsInRole', 'API5:2023']);
  includes(text.authz, ['BFLA', 'RequireRole', 'IsInRole']);
});

test('security body cites RFC 9457, not RFC 7807, and links its reference', () => {
  assert.ok(!body(text.security).includes('7807'), 'body still cites RFC 7807');
  includes(text.security, ['RFC 9457', 'references/authorization.md']);
  includes(text.authz, ['https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/',
    'https://owasp.org/API-Security/editions/2023/en/0xa5-broken-function-level-authorization/',
    'Adapted from: [duende-skills', '(MIT)']);
});

test('outbox reference writes business change and message together and relays with SKIP LOCKED', () => {
  includes(text.outbox, ['SaveChangesAsync', 'same transaction', 'BackgroundService', 'FOR UPDATE SKIP LOCKED',
    'FromSqlInterpolated', 'at-least-once', 'idempotent', 'message id', 'backoff', 'dead-letter', 'TimeProvider',
    'cleanup', 'Testcontainers', 'no message without commit', 'no commit without message', 'CreateScope']);
  assert.ok(!/using MediatR|IPublisher|INotificationHandler/.test(text.outbox), 'no MediatR types');
  includes(text.outbox, ['Adapted from: [dotnet-agent-kit', '(MIT)']);
  const lines = text.outbox.split(/\r?\n/).length;
  assert.ok(lines > 40, `outbox reference too thin: ${lines}`);
});

test('data skill points to the outbox reference without losing existing rules', () => {
  includes(text.data, ['references/outbox.md', 'references/ef-query-review.md', 'Rule 14', 'MigrateAsync()']);
});

test('relative links in the touched files resolve', () => {
  for (const key of Object.keys(files)) {
    const dir = path.dirname(path.join(root, files[key]));
    for (const match of text[key].matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)/g)) {
      assert.ok(fs.existsSync(path.resolve(dir, match[1])), `${files[key]}: broken link ${match[1]}`);
    }
  }
});

test('outbox reference keeps one LastError rule that never stores exception messages', () => {
  includes(text.outbox, ['`LastError` holds the exception type only']);
  assert.ok(!text.outbox.includes('short bounded message'), 'conflicting LastError rule');
});
