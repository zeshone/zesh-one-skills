// Instruction contract only; no .NET SDK or network is used.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const dir = path.resolve(__dirname, '../skills/dotnet-10/teams-alerts');
const pinned = 'https://github.com/ccheney/robust-skills/tree/00695badae7ce0ab5b15de53279891e941f02a8a/skills/teams-adaptive-cards';
const sections = ['When to Use', 'Critical Patterns', 'Constraints & Tradeoffs', 'Anti-Patterns',
  'Progressive Disclosure', 'Resources', 'Changelog'];
const load = (file = 'SKILL.md') => {
  const target = path.join(dir, file);
  return fs.existsSync(target) ? fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : '';
};
const includes = (text, tokens) => tokens.forEach(token => assert.ok(text.includes(token), `Missing: ${token}`));

test('teams-alerts: first-party metadata, structure and local links', () => {
  const text = load();
  const header = text.split('\n---\n')[0];
  includes(header, ['name: teams-alerts\n', 'description: >', 'Trigger:', 'author: Zesh-One', 'version: "1.0"',
    'license: Apache-2.0', 'allowed-tools: Read Edit Write Bash Glob Grep', `inspired-by: "${pinned}"`,
    'topics: ["observability"]', 'descriptionEs:']);
  assert.deepEqual([...text.matchAll(/^## (.+)$/gm)].map(m => m[1]), sections);
  const lines = text.trimEnd().split('\n').length;
  assert.ok(lines >= 60 && lines <= 200, `${lines} lines`);
  assert.doesNotMatch(text, /TODO|\[DEFICIENCY FIX\]/);
  const rules = text.match(/^### Rule \d+ — Do: .+; Don't: .+$/gm) || [];
  assert.ok(rules.length > 0);
  assert.equal(rules.length, text.match(/^\*\*Why\*\*:/gm)?.length);
  includes(text, ['- 1.0 (2026-12-16):', '- Adapted from: [teams-adaptive-cards](' + pinned.replace('/tree/', '/tree/') + ') (MIT)']);
  for (const [, file] of text.matchAll(/\]\((?!https?:)([^)#]+\.md)(?:#[^)]*)?\)/g)) {
    const target = path.resolve(dir, file);
    if (file.startsWith('../')) continue; // sibling skills are checked by lint-skills
    assert.ok(fs.existsSync(target), `Missing: ${file}`);
  }
});

const rule = (label, tokens) => test(`teams-alerts: ${label}`, () => includes(load(), tokens));

rule('Workflows webhook replaces retired connectors', ['Workflows', 'When a Teams webhook request is received', 'Office 365', 'May 2026', 'retired',
  'learn.microsoft.com/en-us/microsoftteams/platform/webhooks-and-connectors/how-to/add-incoming-webhook']);
rule('message wrapper and card version', ['"type": "message"', 'application/vnd.microsoft.card.adaptive', 'attachments', '1.6', 'adaptivecards.io/schemas/adaptive-card.json']);
rule('size limit and throttling', ['28 KB', 'four requests', '429', 'Retry-After', 'exponential backoff', 'jitter']);
rule('webhook is not a bot', ['not a bot', 'Action.OpenUrl', 'Action.Submit', 'Workflows bot']);
rule('.NET sender', ['IHttpClientFactory', 'AddHttpClient', 'AddStandardResilienceHandler', 'TotalRequestTimeout', 'Retry-After', '../performance/SKILL.md']);
rule('webhook URL is a secret', ['secret', 'user-secrets', 'rotate', 'logs']);
rule('alert hygiene', ['deduplicate', 'aggregate', 'alert key', 'PII', 'card data', 'Channel', '../observability-operations/SKILL.md', 'request path']);
