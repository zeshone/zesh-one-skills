'use strict';
// Instruction contracts only: no .NET SDK, database or HTTP client is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const files = {
  testing: 'skills/dotnet-10/testing/SKILL.md',
  ref: 'skills/dotnet-10/testing/references/characterization-snapshots.md',
};
const text = Object.fromEntries(Object.entries(files).map(([key, file]) => [key, load(file)]));
const includes = (value, parts) => parts.forEach(part => assert.ok(value.includes(part), `Missing: ${part}`));
const pinned = 'https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/testing';

test('testing skill stays versioned, bounded and keeps its frozen description', () => {
  includes(text.testing, ['version: "2.4"', pinned, '## Changelog', '- v2.4 — 2026-12-16:']);
  const lines = text.testing.split(/\r?\n/).length;
  assert.ok(lines <= 220, `${lines} lines over 220`);
  includes(text.testing, ['Testing conventions, tier strategy, library choices, and real-database (Testcontainers)',
    'test coverage.\nlicense: Apache-2.0']);
  includes(text.testing, ['Rule 13', 'Rule 14', 'Rule 15', 'Rule 16']);
});

test('characterization workflow pins current behavior before refactoring', () => {
  includes(text.testing, ['references/characterization-snapshots.md', 'characterization']);
  includes(text.ref, ['pin the CURRENT behavior', 'even if it looks wrong', 'suspected bugs',
    'separately', 'snapshots unchanged', 'explicit approval']);
});

test('Verify with xUnit names both packages, VCS rules and non-interactive runs', () => {
  includes(text.ref, ['Verify.Xunit', 'Verify.XunitV3', '*.verified.*', '*.received.*', '.gitignore',
    'DiffEngine_Disabled', 'ModuleInitializer', 'Open Source Maintenance Fee', 'explicit user approval']);
});

test('HTTP snapshots keep the raw body byte-identical and list every scrubber', () => {
  includes(text.ref, ['WebApplicationFactory<Program>', 'Testcontainers', 'RAW response body', 're-serialized',
    'property order', 'casing', 'null', 'number formatting', 'status code', 'headers',
    'narrowest scrubber', 'ScrubReplace', 'list every scrubber', 'timestamps', 'trace ids']);
});

test('snapshots double as consumer contract tests next to the OpenAPI diff', () => {
  includes(text.ref, ['consumer contract', '../../api-rest-minimal-apis/references/contract-diff.md']);
});

test('native Assert stays the unit-test rule and Verify is scoped', () => {
  includes(text.testing, ['Verify', 'characterization/contract snapshots', 'native `Assert`', 'unit tests']);
  includes(text.testing, ['UseInMemoryDatabase', 'FluentAssertions', 'Moq']);
});

test('every relative link in the skill and reference resolves (contract-diff is a sibling file)', () => {
  for (const [key, file] of Object.entries(files)) {
    assert.ok(text[key], `Missing file: ${file}`);
    for (const [, target] of text[key].matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(file), target.split('#')[0])), `${file}: ${target}`);
    }
  }
});
