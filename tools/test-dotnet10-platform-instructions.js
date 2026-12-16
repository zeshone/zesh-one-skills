// Instruction contracts only; no .NET SDK is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '../skills/dotnet-10');
const upstream = 'https://github.com/dotnet/skills/tree/39efde2d4369230af3e5f430c8c65d79e5287ea9/plugins/';
const kit = 'https://github.com/codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/';
const migration = 'dotnet-migrate-8-to-10';
const forms = 'winforms-net10';
const cli = 'dotnet-cli';
const sections = ['When to Use', 'Critical Patterns', 'Constraints & Tradeoffs', 'Anti-Patterns',
  'Progressive Disclosure', 'Resources', 'Changelog'];
const load = (name, file = 'SKILL.md') => {
  const target = path.join(root, name, file);
  return fs.existsSync(target) ? fs.readFileSync(target, 'utf8').replace(/\r\n/g, '\n') : '';
};
const includes = (text, tokens) => tokens.forEach(token => assert.ok(text.includes(token), `Missing: ${token}`));

for (const [name, topic, sources] of [
  [migration, 'framework', [upstream + 'dotnet-upgrade/skills/migrate-dotnet8-to-dotnet9',
    upstream + 'dotnet-upgrade/skills/migrate-dotnet9-to-dotnet10', kit + 'migrate']],
  [forms, 'framework', [upstream + 'dotnet-winforms/skills/winforms-expert']],
  [cli, 'cli', [kit + 'console-cli', 'https://github.com/github/awesome-copilot/blob/09282f29d6d8c7d54a4b503fb9aa02b606f49cf4/skills/system-commandline-cli/SKILL.md']],
]) {
  test(`${name}: first-party metadata, structure and local links`, () => {
    const text = load(name);
    const header = text.split('\n---\n')[0];
    includes(header, [`name: ${name}\n`, 'description: >', 'Trigger:', 'author: Zesh-One', 'version: "1.0"',
      'license: Apache-2.0', 'allowed-tools: Read Edit Write Bash Glob Grep', 'inspired-by:', ...sources,
      `topics: ["${topic}"]`, 'descriptionEs:']);
    assert.deepEqual([...text.matchAll(/^## (.+)$/gm)].map(match => match[1]), sections);
    const lines = text.trimEnd().split('\n').length;
    assert.ok(lines >= 60 && lines <= 200, `${lines} lines`);
    assert.doesNotMatch(text, /TODO|\[DEFICIENCY FIX\]/);
    const rules = text.match(/^### Rule \d+ — Do: .+; Don't: .+$/gm) || [];
    assert.ok(rules.length > 0);
    assert.equal(rules.length, text.match(/^\*\*Why\*\*:/gm)?.length);
    includes(text, ['../../shared/security/baseline.md', 'https://learn.microsoft.com/', '- 1.0 (2026-12-16):']);
    for (const [, file] of text.matchAll(/\]\((?!https?:)([^)#]+\.md)(?:#[^)]*)?\)/g)) {
      assert.ok(load(name, file).trim(), `Missing or empty: ${file}`);
    }
  });
}

function rule(name, label, tokens, file) {
  test(`${name}: ${label}`, () => includes(load(name, file), tokens));
}

rule(migration, 'direct target and support window', ['inventory', 'baseline', 'net10.0', 'never deploy', 'net9.0', '2026-11-10', '2028-11-14']);
rule(migration, 'SDK and desktop preservation', ['global.json', '10.0.x', '-windows', 'UseWindowsForms', 'winforms-net10']);
rule(migration, 'bounded package and license audit', ['Microsoft.*', 'EF Core', 'Npgsql', '11.x', 'Directory.Packages.props', 'license', 'wildcard']);
rule(migration, 'review both inventories', ['references/net9-breaking-changes.md', 'references/net10-breaking-changes.md']);
rule(migration, '9 compatibility checks', ['BinaryFormatter', 'pending model changes', 'zlib', 'OpenAPI', 'WFO1000', 'https://learn.microsoft.com/'], 'references/net9-breaking-changes.md');
rule(migration, '10 restore and runtime checks', ['NuGetAuditMode', 'NU1510', 'NU1015', 'BackgroundService', 'ExecuteAsync', '401', '403', 'WithOpenApi', 'Ubuntu'], 'references/net10-breaking-changes.md');
rule(migration, '10 provider and tooling checks', ['--framework', 'Npgsql', 'PostgreSQL', 'Contains', 'ANY'], 'references/net10-breaking-changes.md');
rule(migration, 'schema release boundary', ['reviewed idempotent', 'CI/CD', 'MigrateAsync()', 'PostgreSQL']);
rule(migration, 'test and artifact gates', ['clean restore', 'build', 'discovered', 'executed', 'RID', 'smoke', 'image', 'exit code', 'stdout', 'stderr']);
rule(migration, 'rollback readiness', ['rollback', 'owner', 'trigger', 'immutable', 'old binary', 'new schema']);
rule(migration, 'optional tooling', ['Upgrade Assistant', 'deprecated', 'GitHub Copilot', 'optional']);

rule(forms, 'startup and scaling', ['net10.0-windows', 'UseWindowsForms', 'ApplicationConfiguration.Initialize()', 'ApplicationHighDpiMode']);
rule(forms, 'Designer round trip', ['serialization', 'InitializeComponent', 'round-trip', 'opened', 'WFO1000']);
rule(forms, 'UI scheduling and errors', ['async void', 'event handlers', 'try/catch', 'Control.InvokeAsync', '.NET 9', '.Result', '.Wait()']);
rule(forms, 'form ownership', ['Generic Host', 'scope', 'dispose', 'MediatR', 'manual mapping']);
rule(forms, 'live bindings', ['BindingSource', 'INotifyPropertyChanged', 'ButtonBase.Command']);
rule(forms, 'color mode status', ['SetColorMode', 'dark mode', 'WFO5001']);
rule(forms, 'clipboard and drag/drop', ['TryGetData<T>', 'SetDataAsJson', 'BinaryFormatter', 'legacy', 'drag']);
rule(forms, 'accessible navigation', ['AccessibleName', 'tab order', 'keyboard']);

rule(cli, 'contract and architecture routes', ['../../shared/cli-design/SKILL.md', '../architecture/SKILL.md', 'HTTP', 'persistence']);
rule(cli, 'stable parser actions', ['System.CommandLine 2.x', 'RootCommand', 'Option<T>', 'Argument<T>', 'SetAction', 'ParseResult', 'exit code']);
rule(cli, 'cooperative cancellation', ['Ctrl+C', 'CancellationToken', 'InvokeAsync']);
rule(cli, 'one-shot host and streams', ['Generic Host', 'one-shot', 'RunAsync', 'stdout', 'stderr']);
rule(cli, 'interactive rendering only', ['Spectre.Console', 'redirected', 'parser']);
rule(cli, 'distribution and warning gates', ['PackAsTool', 'local', 'global', 'single-file', 'Native AOT', 'warnings as errors']);
rule(cli, 'script boundary', ['file-based', 'dotnet project convert']);
rule(cli, 'in-process and shipped tests', ['in-process', 'InvocationConfiguration', 'StringWriter', 'published', 'dotnet run']);
