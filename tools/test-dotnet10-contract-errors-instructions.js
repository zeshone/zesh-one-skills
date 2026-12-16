'use strict';
// Instruction contracts only: no .NET SDK, HTTP client or oasdiff binary is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const files = {
  api: 'skills/dotnet-10/api-rest-minimal-apis/SKILL.md',
  errors: 'skills/dotnet-10/api-rest-minimal-apis/references/error-contract.md',
  diff: 'skills/dotnet-10/api-rest-minimal-apis/references/contract-diff.md',
};
const text = Object.fromEntries(Object.entries(files).map(([key, file]) => [key, load(file)]));
const includes = (value, parts) => parts.forEach(part => assert.ok(value.includes(part), `Missing: ${part}`));
const KIT = 'https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/error-handling';
const QA = 'https://github.com/testland/qa/tree/900f609d285a5c62e43a1dd19a9e64b24a463732/plugins/qa-contract-testing/skills/openapi-contract-diff';

test('API skill stays within the ceiling, cites RFC 9457 in its description and records both sources', () => {
  const lines = text.api.split(/\r?\n/).length;
  assert.ok(lines <= 220, `${lines} lines over 220`);
  const description = text.api.match(/^description: >\r?\n([\s\S]*?)\r?\nlicense:/m)[1];
  // The description changes only together with its cli/skill_descriptions_es.json entry (checked by test-skill-catalog).
  assert.ok(description.includes('ProblemDetails (RFC 9457)') && !description.includes('7807'), 'description must cite RFC 9457');
  const inspired = text.api.match(/inspired-by: (.*)/);
  assert.ok(inspired, 'inspired-by missing');
  assert.ok(inspired[1].includes(KIT) && inspired[1].includes(QA), 'pinned source URLs missing');
  includes(text.api, ['## Changelog', '2026-12-16']);
  assert.ok(!text.api.includes('TODO'));
});

test('topic 9: body cites RFC 9457 and routes to the error contract reference', () => {
  const body = text.api.split(/^---$/m).slice(2).join('---');
  assert.ok(!body.includes('7807'), 'body still cites RFC 7807');
  includes(body, ['RFC 9457', 'references/error-contract.md', 'IExceptionHandler', 'AddExceptionHandler', 'UseExceptionHandler']);
});

test('topic 9: error contract reference covers handler wiring, mapping table and production hygiene', () => {
  includes(text.errors, ['RFC 9457', 'AddProblemDetails()', 'IExceptionHandler', 'AddExceptionHandler<', 'UseExceptionHandler()',
    'IProblemDetailsService', 'CustomizeProblemDetails', 'traceId', 'TryHandleAsync', 'UseStatusCodePages',
    '400', '401', '403', '404', '409', '422', '429', '500', 'Result', 'stack trace', 'exception message',
    'byte-identical', 'contract diff', 'explicit approval', 'Status-code mapping']);
  assert.ok(!text.errors.includes('7807'));
});

test('topic 6: Rule 16 and the contract-diff reference cover generation, breaking-change detection and contract tests', () => {
  includes(text.api, ['references/contract-diff.md', 'oasdiff', 'Microsoft.Extensions.ApiDescription.Server']);
  includes(text.diff, ['Microsoft.Extensions.ApiDescription.Server', 'OpenApiGenerateDocuments', 'OpenApiDocumentsDirectory',
    'oasdiff breaking', '--fail-on ERR', 'ERR', 'WARN', 'exit code', 'v1.46.0', 'explicit user approval', 'pre-merge',
    'Swashbuckle', 'BASE', 'byte-identical', 'property order', 'casing', 'null', 'error bodies',
    '../../testing/references/characterization-snapshots.md', 'recorded']);
  assert.ok(!/@latest|curl[^\n]*\|\s*(sh|bash)|iwr[^\n]*iex/.test(text.diff), 'unpinned install');
});

test('Resources cite primary sources and end with the adapted-from lines', () => {
  includes(text.api, ['https://www.rfc-editor.org/rfc/rfc9457.html',
    'https://learn.microsoft.com/en-us/aspnet/core/fundamentals/error-handling',
    'https://github.com/oasdiff/oasdiff', '- Adapted from:', '(MIT)']);
});

test('every relative link in the skill and references resolves (sibling W5 link may be pending)', () => {
  for (const [key, file] of Object.entries(files)) {
    assert.ok(text[key], `Missing file: ${file}`);
    for (const [, target] of text[key].matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(file), target.split('#')[0])), `${file}: ${target}`);
    }
  }
});
