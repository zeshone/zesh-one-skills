'use strict';
// Instruction contracts only: no .NET SDK, build, test run or pull request is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const reviewPath = 'skills/dotnet-10/dotnet-code-review/SKILL.md';
const testReviewPath = 'skills/dotnet-10/dotnet-test-review/SKILL.md';
const dimensionsPath = 'skills/dotnet-10/dotnet-code-review/references/review-dimensions.md';
const rubricPath = 'skills/dotnet-10/dotnet-test-review/references/grading-rubric.md';
const review = load(reviewPath);
const testReview = load(testReviewPath);
const dimensions = load(dimensionsPath);
const rubric = load(rubricPath);
const includes = (text, values) => values.forEach(value => assert.ok(text.includes(value), `Missing: ${value}`));
const excludes = (text, values) => values.forEach(value => assert.ok(!text.includes(value), `Forbidden: ${value}`));

test('review skills follow first-party sanitized frontmatter and sections', () => {
  for (const [text, name] of [[review, 'dotnet-code-review'], [testReview, 'dotnet-test-review']]) {
    includes(text, [`name: ${name}`, 'Trigger:', 'author: Zesh-One', 'version: "1.0"', 'license: Apache-2.0',
      'allowed-tools: Read Edit Write Bash Glob Grep', 'inspired-by:', 'descriptionEs:',
      '## When to Use', '## Critical Patterns', '## Constraints & Tradeoffs', '## Anti-Patterns',
      '## Progressive Disclosure', '## Resources', '## Changelog']);
    const lines = text.split(/\r?\n/).length;
    assert.ok(lines >= 60 && lines <= 200, `${name}: ${lines} lines outside 60-200`);
    excludes(text, ['[DEFICIENCY FIX]', 'TODO']);
  }
  includes(review, ['codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd',
    'dotnet/efcore/tree/264cf7a18a6881a98d85fdf7a2796f71a846578c']);
  includes(testReview, ['dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9']);
});

test('code review establishes an immutable surface and reads beyond the diff', () => {
  includes(review, ['head SHA', 'untracked', 'beyond the diff hunk', 'callers', 'independent assessment',
    'claims to verify', 'blast radius', 'not line count']);
});

test('code review routes each changed capability to its owning skill', () => {
  includes(review, ['../api-rest-minimal-apis/SKILL.md', '../data-access-persistence/SKILL.md', '../security/SKILL.md',
    '../../shared/security/baseline.md', '../dotnet-test-review/SKILL.md', '../dotnet-cli/SKILL.md',
    '../winforms-net10/SKILL.md', '../dotnet-migrate-8-to-10/SKILL.md', '../observability-operations/SKILL.md',
    '../design-patterns/SKILL.md', '../architecture/SKILL.md', '../dotnet-conventions/SKILL.md', 'one owner']);
});

test('code review blocks newly introduced house-rule violations and separates pre-existing ones', () => {
  includes(review, ['MediatR', 'IRepository<T>', 'AutoMapper', 'Swashbuckle', 'MigrateAsync()', 'InMemory',
    'introduced by the diff', 'pre-existing']);
});

test('code review findings are evidence-backed, severity-ranked and proof-seeking', () => {
  includes(review, ['blocker', 'major', 'advisory', 'path:line', 'trigger', 'consequence', 'smallest fix',
    'proving test', 'realistic', 'current documentation', 'Testcontainers', 'checks not run', 'Needs human review']);
});

test('code review stays read-only and never approves on the user behalf', () => {
  includes(review, ['read-only', 'never approve', 'explicit authorization', 'suppressions', 'NoWarn']);
});

test('review dimensions reference covers build, HTTP, security, persistence, operations and workloads', () => {
  includes(review, ['references/review-dimensions.md']);
  includes(dimensions, ['Directory.Packages.props', '10.0.x', 'TreatWarningsAsErrors', 'NuGet audit', 'TypedResults',
    'ProblemDetails', 'resource-based', 'AsNoTracking', '../../data-access-persistence/references/ef-query-review.md',
    'CancellationToken', 'Serilog', 'stdout', 'InvokeAsync', 'https://learn.microsoft.com/']);
});

test('test review bounds scope, stays read-only and decides before grading', () => {
  includes(testReview, ['explicit list', 'changed tests', 'whole suite', 'read-only', 'do not run',
    'Pass', 'Failed', 'Uncertain', 'Not applicable', 'A–F', 'secondary']);
});

test('test review applies house test rules through the owning testing skill', () => {
  includes(testReview, ['../testing/SKILL.md', 'Testcontainers', 'InMemory', 'FakeTimeProvider', 'native `Assert`',
    'MethodName_Condition_ExpectedResult', 'Assert.IsType<T>']);
});

test('test review labels inference and grades with a deterministic rubric', () => {
  includes(testReview, ['Likely killed (inferred)', 'Candidate survivor (unverified)', 'references/grading-rubric.md',
    'Location → claimed behavior']);
  includes(rubric, ['Assertion strength', 'Structure', 'Anti-pattern', 'swallowed', 'Thread.Sleep', 'over-mocking',
    'capped at the worst sub-grade', '0.45']);
});

test('every relative link in the review skills and references resolves', () => {
  for (const [file, text] of [[reviewPath, review], [testReviewPath, testReview], [dimensionsPath, dimensions], [rubricPath, rubric]]) {
    assert.ok(text, `Missing file: ${file}`);
    for (const [, target] of text.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(file), target.split('#')[0])), `${file}: ${target}`);
    }
  }
});
