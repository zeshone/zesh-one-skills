'use strict';
// Instruction contracts only: no Rust toolchain, Cargo command, database or benchmark is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n') : '';
const names = ['rust-conventions', 'rust-migration', 'rust-security', 'rust-performance', 'rust-data-access'];
const skillPath = name => `skills/rust/${name}/SKILL.md`;
const [conventions, migration, security, performance, data] = names.map(name => load(skillPath(name)));
const semanticsPath = 'skills/rust/rust-migration/references/source-semantics.md';
const semantics = load(semanticsPath);
const interopPath = 'skills/rust/rust-migration/references/dotnet-interop.md';
const cryptoPath = 'skills/rust/rust-security/references/crypto-and-secrets.md';
const ormPath = 'skills/rust/rust-data-access/references/diesel-and-seaorm.md';
const [interop, crypto, orm] = [interopPath, cryptoPath, ormPath].map(load);
const credits = load('CREDITS.md');
const guide = load('AGENTS.rust.md');
const includes = (text, values) => values.forEach(value => assert.ok(text.includes(value), `Missing: ${value}`));
const excludes = (text, values) => values.forEach(value => assert.ok(!text.includes(value), `Forbidden: ${value}`));

for (const name of names) {
  test(`${name} follows first-party frontmatter, sections and size`, () => {
    const text = load(skillPath(name));
    includes(text, [`name: ${name}\n`, 'Trigger:', 'author: Zesh-One', 'version: "1.0"', 'license: Apache-2.0',
      'allowed-tools: Read Edit Write Bash Glob Grep', 'descriptionEs:', '## When to Use', '## Critical Patterns',
      '## Constraints & Tradeoffs', '## Anti-Patterns', '## Progressive Disclosure', '## Resources', '## Changelog',
      '../../shared/security/baseline.md']);
    const lines = text.split('\n').length;
    assert.ok(lines >= 60 && lines <= 200, `${name}: ${lines} lines outside 60-200`);
    excludes(text, ['TODO', '[DEFICIENCY FIX]']);
  });
}

test('every relative link in the domain resolves', () => {
  for (const file of [...names.map(skillPath), semanticsPath, interopPath, cryptoPath, ormPath, 'AGENTS.rust.md']) {
    const text = load(file);
    assert.ok(text, `Missing file: ${file}`);
    for (const [, target] of text.matchAll(/\]\(([^\s)#]+)(?:#[^)]*)?\)/g)) {
      if (/^https?:/.test(target)) continue;
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(file), target)), `${file}: broken link ${target}`);
    }
  }
});

test('conventions start from the installed toolchain and enforce lints that members inherit', () => {
  includes(conventions, ['rust-version', 'rust-toolchain.toml', 'Cargo.lock', '[workspace.lints', 'workspace = true',
    '#[expect(', 'does not authorize', 'feature']);
});

test('conventions cover errors, API types, async ownership and test evidence', () => {
  includes(conventions, ['thiserror', 'anyhow', '`?`', 'unwrap()', 'newtype', '#[non_exhaustive]', 'MutexGuard',
    '.await', 'detaches', 'cancellation', 'public interface']);
});

test('migration requires a reason, a baseline and an incremental seam', () => {
  includes(migration, ['measurable reason', 'characterization', 'one seam', 'process boundary', 'user choice',
    'one writer', 'rollback', 'references/source-semantics.md', 'line-by-line']);
  excludes(migration, ['rewrite everything']);
});

test('migration pins the FFI contract', () => {
  includes(migration, ['#[unsafe(no_mangle)]', 'catch_unwind', 'panic = "abort"', 'same allocator', '#[repr(C)]', 'null']);
});

test('source semantics cover the silent behavior changes per origin language', () => {
  includes(semantics, ['C#', 'TypeScript', 'Go', 'C and C++', 'overflow', 'UTF-16', 'HashMap', 'decimal', 'saturat',
    'look-around', 'Arc', 'Weak']);
});

test('security covers input, paths, processes, secrets and panics', () => {
  includes(security, ['try_from', 'overflow-checks = true', 'Path::join', 'Command', 'secrecy', 'Debug', 'subtle',
    'argon2', 'deny_unknown_fields', 'denial of service', 'danger_accept_invalid_certs']);
});

test('security constrains unsafe code and build-time supply chain execution', () => {
  includes(security, ['// SAFETY:', 'unsafe_op_in_unsafe_fn', 'Miri', 'build.rs', 'procedural macros', 'cargo check',
    'cargo audit', 'cargo deny', 'explicit approval', '--locked']);
});

test('performance measures optimized builds before changing code', () => {
  includes(performance, ['--release', 'baseline', 'profil', 'black_box', 'inherits = "release"', 'same machine', 'behavior']);
});

test('performance bounds concurrency and gates risky build and hashing changes', () => {
  includes(performance, ['spawn_blocking', 'cannot be aborted', 'bounded', 'panic = "abort"', 'target-cpu', 'HashDoS',
    'flush()', 'codegen-units']);
});

test('data access preserves the installed stack and binds every value', () => {
  includes(data, ['Diesel', 'SeaORM', 'SQLx', 'bind', 'AssertSqlSafe', 'allowlist', '.sqlx', 'cargo sqlx prepare --check',
    'NOT NULL']);
});

test('data access owns transactions, pools, migrations and real-database tests', () => {
  includes(data, ['commit()', 'rolls back', 'ambiguous', '40001', 'acquire_timeout', 'instances', 'is_unique_violation',
    'at startup', '#[sqlx::test]', 'disposable', 'f64', 'explicit user approval']);
});

test('distilled migration rules cover parity, end state, C# interop and live cutover', () => {
  includes(migration, ['parity contract', 'end state', 'PORTING.md', 'inputs compared', 'its own oracle', 'separate commits',
    'references/dotnet-interop.md', 'expand']);
  includes(interop, ['LibraryImport', 'SafeHandle', 'GC.KeepAlive', 'csbindgen', 'bool', 'exception', 'decimal']);
  includes(semantics, ['Python', 'floor', 'round_ties_even', 'sort_unstable']);
});

test('distilled convention rules cover exhaustiveness, poison policy and container leaks', () => {
  includes(conventions, ['wildcard', 'poison', '&mut Vec<T>', 'mem::forget', 'cargo semver-checks']);
});

test('distilled security rules vet before compiling and cover crypto and secrets', () => {
  includes(security, ['before any compile', 'default config', 'remaining input', 'references/crypto-and-secrets.md', 'Component::Normal']);
  includes(crypto, ['Argon2id', 'nonce', 'rotation', 'zeroize', 'constant time', 'rustls', 'redaction', 'explicit user approval']);
});

test('distilled performance rules reject gates that cannot fail and folded benchmarks', () => {
  includes(performance, ['exits 0', '10x', 'confidence interval', 'strip = "none"', 'target-cpu=native']);
});

test('distilled data rules cover cancellation, unknown commits, budgets and ORM specifics', () => {
  includes(data, ['0.9.0', 'cancel', 'unknown outcome', 'rolling', 'outbox', 'references/diesel-and-seaorm.md']);
  includes(orm, ['Diesel', 'diesel-async', 'SeaORM', 'sql_query', 'ConnectionTrait', 'savepoint', 'spawn_blocking']);
});

test('migration trigger names every source language the domain guide routes', () => {
  const trigger = migration.match(/Trigger: .*/)[0];
  for (const language of ['C#', 'TypeScript', 'Python', 'Go', 'C or C++']) assert.ok(trigger.includes(language), `Missing ${language}`);
});

test('lint policy lets tests unwrap under the prescribed clippy command', () => {
  includes(conventions, ['unwrap_used', 'allow-unwrap-in-tests = true', 'clippy.toml']);
});

test('sources stay pinned and unlicensed or share-alike sources are not adapted', () => {
  includes(credits, ['po4yka/rust-skills/tree/3c5d19079456a3ef89098bb4ba8cc4a0cb6e67e0',
    'rewrite-rs/skills/tree/3401e9684565e101c8da6c196f66c01160f77c9a', 'BSD-3-Clause',
    'luckberonne/rewrite-it-in-rust/tree/1b0f9edc307a6c171a1d517955e54b08a24ff20f']);
  excludes([conventions, migration, security, performance, data, semantics, interop, crypto, orm].join(''), ['actionbook/', 'melonask/', 'trailofbits/', 'oxideterm']);
});

test('domain wiring registers the rust root, catalog scope and conditional routes', () => {
  includes(load('tools/lint-skills.js'), ["'skills', 'rust'"]);
  includes(load('tools/skill-catalog.js'), ["rust: ['backend']"]);
  includes(guide, [...names.map(skillPath), 'skills/shared/security/baseline.md', 'skills/shared/architecture-selection.md',
    'skills/shared/cli-design/SKILL.md', 'explicit user approval', 'Cargo.toml']);
});
