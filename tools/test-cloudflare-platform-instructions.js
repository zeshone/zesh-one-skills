'use strict';
// Instruction contracts only: no Worker, Wrangler command or Cloudflare account is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const workersPath = 'skills/cloudflare/workers/SKILL.md';
const securityPath = 'skills/cloudflare/security/SKILL.md';
const workers = load(workersPath);
const security = load(securityPath);
const guide = load('AGENTS.cloudflare.md');
const pinned = 'cloudflare/skills/tree/47dfc2ce969bf62acf8bc231198ade4bb02712e0';
const includes = (text, values) => values.forEach(value => assert.ok(text.includes(value), `Missing: ${value}`));
const excludes = (text, values) => values.forEach(value => assert.ok(!text.includes(value), `Forbidden: ${value}`));

test('new skills follow first-party sanitized frontmatter and sections', () => {
  for (const [text, name] of [[workers, 'workers'], [security, 'security']]) {
    includes(text, [`name: ${name}`, 'Trigger:', 'author: Zesh-One', 'version: "1.0"', 'license: Apache-2.0',
      'allowed-tools: Read Edit Write Bash Glob Grep', pinned, 'descriptionEs:',
      '## When to Use', '## Critical Patterns', '## Constraints & Tradeoffs', '## Anti-Patterns',
      '## Progressive Disclosure', '## Resources', '## Changelog', '../../shared/security/baseline.md']);
    const lines = text.split(/\r?\n/).length;
    assert.ok(lines >= 60 && lines <= 200, `${name}: ${lines} lines outside 60-200`);
    excludes(text, ['[DEFICIENCY FIX]', 'TODO']);
  }
});

test('workers inspects installed configuration and prefers retrieval over memory', () => {
  includes(workers, ['installed Wrangler version', 'compatibility date', 'wrangler types', 'Prefer retrieval over memory',
    'config-schema.json', 'wrangler.jsonc']);
});

test('workers runtime rules cover request lifetime, state, streaming and bindings', () => {
  includes(workers, ['ctx.waitUntil()', 'Do not destructure `ctx`', 'module-level mutable state', 'Stream', 'bindings, not the REST API',
    'service bindings', 'Queues or Workflows', 'passThroughOnException', 'observability.traces.enabled', 'structured JSON logs']);
});

test('workers keeps local, remote and deployment actions behind approval', () => {
  includes(workers, ['`remote: true`', 'explicit user approval', '--dry-run', 'not rolled back', 'existing tests']);
  excludes(workers, ['Always deploy', 'run `wrangler deploy` after every change', 'npm install wrangler@latest']);
});

test('security owns secrets, comparisons, verification and edge protection without duplicating the baseline', () => {
  includes(security, ['wrangler secret put', 'Secrets Store', 'crypto.subtle.timingSafeEqual', 'crypto.getRandomValues()',
    'Math.random()', 'Siteverify', 'single-use', 'hostname', 'action', 'WAF', 'rate limiting', 'narrowest',
    'Cloudflare Access', 'aud', 'CORS', 'Preview URLs are public']);
});

test('security keeps credentials out of output and remote changes behind approval', () => {
  includes(security, ['never print', 'explicit user approval', 'rotation', 'secret put` deploys']);
  excludes(security, ['paste the secret', 'disable the WAF', 'Access-Control-Allow-Origin: * with credentials is fine']);
});

test('domain wiring registers the cloudflare root, catalog scope and routes', () => {
  includes(load('tools/lint-skills.js'), ["'skills', 'cloudflare'"]);
  includes(load('tools/skill-catalog.js'), ["cloudflare: ['backend', 'frontend']"]);
  includes(guide, [workersPath, securityPath, 'skills/cloudflare/d1/SKILL.md', 'skills/cloudflare/r2/SKILL.md',
    'skills/frontend/astro-7/SKILL.md', 'skills/shared/security/baseline.md', 'Prefer retrieval over memory',
    'explicit user approval', 'wrangler types']);
  excludes(guide, ['Always deploy']);
});
