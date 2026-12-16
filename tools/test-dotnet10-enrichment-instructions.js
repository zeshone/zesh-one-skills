'use strict';
// Instruction contracts only: no .NET SDK, database, HTTP client or cache is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const files = {
  data: 'skills/dotnet-10/data-access-persistence/SKILL.md',
  queryReview: 'skills/dotnet-10/data-access-persistence/references/ef-query-review.md',
  conventions: 'skills/dotnet-10/dotnet-conventions/SKILL.md',
  api: 'skills/dotnet-10/api-rest-minimal-apis/SKILL.md',
  performance: 'skills/dotnet-10/performance/SKILL.md',
  resilience: 'skills/dotnet-10/performance/references/resilience-and-caching.md',
};
const text = Object.fromEntries(Object.entries(files).map(([key, file]) => [key, load(file)]));
const includes = (value, parts) => parts.forEach(part => assert.ok(value.includes(part), `Missing: ${part}`));
const skills = ['data', 'conventions', 'api', 'performance'];

test('enriched skills stay sanitized, versioned and within the length ceiling', () => {
  for (const key of skills) {
    // Later enrichments may bump the version; the v2.2 enrichment entry must remain recorded.
    assert.match(text[key], /version: "2\.([2-9]|\d{2,})"/, `${files[key]}: version below 2.2`);
    includes(text[key], ['## Changelog', '- v2.2 — 2026-12-16:']);
    const lines = text[key].split(/\r?\n/).length;
    assert.ok(lines <= 220, `${files[key]}: ${lines} lines over 220`);
    assert.ok(!text[key].includes('TODO') && !text[key].includes('[DEFICIENCY FIX]'), files[key]);
  }
});

test('data access routes query work to an Npgsql review checklist and keeps existing rules', () => {
  includes(text.data, ['Rule 14', 'references/ef-query-review.md', 'optimizing-ef-core-queries',
    'MigrateAsync()', 'Testcontainers', 'AddDbContextPool', 'IRepository<T>']);
  includes(text.queryReview, ['keyset', 'citext', 'OPENJSON', 'ExecuteUpdateAsync', 'ChangeTracker.Clear()',
    'EXPLAIN', 'Testcontainers', '23505', 'TagWith', 'do not manufacture a finding']);
});

test('conventions pin 10.0.x packages and cover C# 14 binding and overload changes', () => {
  includes(text.conventions, ['global.json', '10.0.x', 'Directory.Packages.props', '--version', 'CS9258', 'CS9272',
    '@field', '.AsSpan()', 'ArrayTypeMismatchException', 'Assert.Equal', 'extension blocks', 'MediatR']);
});

test('API skill versions OpenAPI 3.1 documents and keeps the built-in provider rule', () => {
  includes(text.api, ['Rule 16', 'AddOpenApi("v1")', 'ShouldInclude', 'OpenApiVersion', 'OpenAPI 3.1',
    'Microsoft.OpenApi 1.x', '2.x', 'docs/openapi', 'Swashbuckle', 'Scalar', '../performance/references/resilience-and-caching.md']);
});

test('performance disables unsafe retries and routes cache correctness to its reference', () => {
  includes(text.performance, ['DisableForUnsafeHttpMethods()', 'references/resilience-and-caching.md', 'measured need']);
  includes(text.resilience, ['all** HTTP methods', 'idempotency key', 'single side effect', 'RemoveByTagAsync',
    'LocalCacheExpiration', 'after a successful commit', 'AddDistributedMemoryCache', 'other servers']);
});

test('every relative link in the enriched skills and references resolves', () => {
  for (const [key, file] of Object.entries(files)) {
    assert.ok(text[key], `Missing file: ${file}`);
    for (const [, target] of text[key].matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(file), target.split('#')[0])), `${file}: ${target}`);
    }
  }
});
