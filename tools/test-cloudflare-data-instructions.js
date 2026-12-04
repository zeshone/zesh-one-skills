'use strict';
// Instruction contracts; no Cloudflare account or runtime is used.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const revision = '47dfc2ce969bf62acf8bc231198ade4bb02712e0';
const groups = {
  d1: {
    'resolve the database': ['installed Wrangler version', 'database_name', 'database_id', 'migrations_dir', 'generated binding types', 'existing ORM or query builder'],
    'bind query values': ['prepare().bind()', 'allowlist', 'never build SQL from request strings'],
    'decode query results': ['first()', 'all()', 'run()', 'raw()', 'row arrays', 'booleans'],
    'preserve atomicity': ['batch()', 'roll back', 'retry only idempotent writes'],
    'apply schema changes safely': ['SQL migration files', 'apply locally first', 'Never edit an applied migration', 'backup/export plan', 'explicit user approval for the named environment'],
    'preserve read-after-write': ['Sessions API', 'bookmark', 'read-after-write'],
    'measure query costs': ['query insights', 'query plan', 'indexes'],
  },
  r2: {
    'resolve bucket settings': ['installed Wrangler version', 'bucket bindings', 'jurisdiction', 'location', 'custom domain', 'r2.dev', 'CORS', 'lifecycle rules'],
    'choose the access path': ['binding inside Workers', 'S3-compatible API', 'presigned URLs', 'never in client code'],
    'enforce object ownership': ['ownership prefix', 'reject traversal', 'authorize the caller', 'before serving private objects'],
    'stream object content': ['stream the body', 'httpMetadata', 'customMetadata'],
    'respect request conditions': ['ETag', 'missing object', 'failed condition'],
    'paginate within scope': ['list()', 'truncated', 'cursor', 'same prefix and delimiter'],
    'finish multipart uploads': ['multipart', 'abort', 'incomplete uploads'],
    'gate remote changes': ['deleting objects or buckets', 'changing public access or CORS', 'explicit user approval'],
  },
};
for (const [id, rules] of Object.entries(groups)) {
  const file = `skills/cloudflare/${id}/SKILL.md`;
  const text = load(file);
  test(`${id}: guide routes the work type`, () => {
    assert.match(load('AGENTS.cloudflare.md'), new RegExp(`^\\| ${id.toUpperCase()}[^|]+\\| \\[${id}\\]\\(${file.replaceAll('.', '\\.')}\\) \\|$`, 'm'));
  });
  test(`${id}: skill metadata, gates and resources`, () => {
    const header = text.split(/^---\s*$/m)[1] || '';
    for (const phrase of [`name: ${id}\n`, 'Trigger: When', 'license: Apache-2.0', 'author: Zesh-One', 'version: "1.0"',
      `inspired-by: "https://github.com/cloudflare/skills/tree/${revision}/skills/cloudflare/references/${id}"`,
      'descriptionEs: "Se aplica', 'allowed-tools: Read Edit Write Bash Glob Grep']) assert.ok(header.replace(/\r/g, '').includes(phrase), phrase);
    for (const phrase of ['../workers/SKILL.md', '../security/SKILL.md', '../../shared/security/baseline.md', 'limits', 'pricing', 'explicit user approval']) assert.ok(text.includes(phrase), phrase);
    assert.ok(text.trimEnd().split('\n').length <= 200);
    assert.doesNotMatch(text, /always deploy|npm install/i);
  });
  for (const [group, phrases] of Object.entries(rules)) test(`${id}: ${group}`, () => {
    for (const phrase of phrases) assert.ok(text.includes(phrase), `Missing: ${phrase}`);
  });
}
