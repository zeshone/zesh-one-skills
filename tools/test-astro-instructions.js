'use strict';
// Instruction contracts, not a build of a consumer's Astro application.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const load = file => {
  const target = path.resolve(__dirname, '..', file);
  return fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
};
const skillPath = 'skills/frontend/astro-7/SKILL.md';
const skill = load(skillPath);
const includes = (text, values) => values.forEach(value => assert.ok(text.includes(value), `Missing: ${value}`));

test('Astro metadata and core fit the first-party contract', () => {
  const front = skill.split(/^---\s*$/m)[1] || '';
  includes(front, ['name: astro-7', 'Trigger: When', 'license: Apache-2.0', 'author: Zesh-One',
    'version: "1.0"', 'inspired-by: "https://github.com/incluud/astro-agent-skills/tree/4b4355ecea8e',
    'descriptionEs: "Se aplica al', 'allowed-tools: Read Edit Write Bash Glob Grep']);
  assert.ok(skill.trimEnd().split(/\r?\n/).length <= 200);
});
test('installed stack and approval precede changes', () => {
  includes(skill, ['package.json', 'lockfile', 'astro.config', 'not on Astro 7', 'explicit approval', '../../shared/security/baseline.md']);
  assert.doesNotMatch(skill, /\bnpm install\b|always deploy/i);
});
test('request-time work stays isolated', () => {
  includes(skill, ['Prerender by default', 'request-time data', 'adapter', 'personalized fragment']);
});
test('only interactive widgets hydrate', () => {
  includes(skill, ['`.astro`', 'least eager', 'whole page', '../react-19/SKILL.md']);
});
test('collection schemas own repeated content', () => {
  includes(skill, ['Zod', 'typed queries', 'ad-hoc glob']);
});
test('actions and secrets stay server-side', () => {
  includes(skill, ['Astro Actions', 'validate input server-side', 'astro:env/server', 'PUBLIC_']);
});
test('runtime bindings belong to the installed adapter', () => {
  includes(skill, ['@astrojs/cloudflare', 'runtime bindings', '../../cloudflare/workers/SKILL.md']);
});
test('images reserve space and changed UI routes to its owner', () => {
  includes(skill, ['image service', 'layout shift', '../../shared/accessibility/SKILL.md']);
});
test('frontend guide routes by runtime without replacing either existing profile', () => {
  includes(load('AGENTS.frontend.md'), ['React 19 SPA / Next.js 15 / Astro 7', `| Astro routes, content collections and islands | [astro-7](${skillPath})`,
    '### Astro profile', '### React SPA', '### Next.js profile', 'Client -> Server Action -> .NET API']);
});
