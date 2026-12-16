'use strict';
// Instruction contracts only: no .NET SDK, collector or host is executed.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const load = file => fs.existsSync(path.join(root, file)) ? fs.readFileSync(path.join(root, file), 'utf8') : '';
const files = {
  skill: 'skills/dotnet-10/observability-operations/SKILL.md',
  ref: 'skills/dotnet-10/observability-operations/references/tracing-and-background-work.md',
};
const text = Object.fromEntries(Object.entries(files).map(([key, file]) => [key, load(file)]));
const includes = (value, parts) => parts.forEach(part => assert.ok(value.includes(part), `Missing: ${part}`));

test('skill stays versioned, within the ceiling, with the frozen description and pinned sources', () => {
  const lines = text.skill.split(/\r?\n/).length;
  assert.ok(lines <= 220, `${lines} lines over 220`);
  includes(text.skill, ['version: "2.2"', '- v2.2 — 2026-12-16:',
    'codewithmukesh/dotnet-agent-kit/tree/8a45240877e59bba6420a6d03992f5893d52ccfd/skills/opentelemetry',
    'envoydev/alfred-code/tree/9a8faf69f2f42d81e49e104373b583d2f658e8b9/stack/skills/dotnet-hosted-services',
    'Adapted from: [codewithmukesh/dotnet-agent-kit]', 'Adapted from: [envoydev/alfred-code]']);
  includes(text.skill, ['Rule 9', 'Rule 17', 'Rule 21', 'Rule 23']);
  includes(text.skill, ['  Rules for Serilog structured logging (bootstrap + CLEF), health checks, background services,',
    '  telemetry, observability, OpenTelemetry, Scalar, docs/openapi.json, TimeProvider.']);
  assert.ok(!text.skill.includes('TODO'));
});

test('tracing rule: concrete OpenTelemetry recipe that keeps adoption a decision', () => {
  includes(text.skill, ['deliberate', 'WithTracing', 'AddAspNetCoreInstrumentation', 'AddHttpClientInstrumentation',
    'ActivitySource', 'AddSource', 'OTLP', 'sampling', 'references/tracing-and-background-work.md']);
});

test('W3C trace context is the single identity and legacy correlation ids never replace it', () => {
  includes(text.skill, ['traceparent', 'X-Correlation-ID', 'never replace']);
  includes(text.ref, ['traceparent', 'tracestate', 'Activity.DefaultIdFormat', 'DistributedContextPropagator',
    'never mint a second id', 'X-Correlation-ID', 'Baggage', 'Activity.Current']);
});

test('background work carries the parent context across a Channel', () => {
  includes(text.ref, ['Activity.Current?.Context', 'ActivityLink', 'StartActivity', 'ActivityKind.Consumer',
    'Channel<', 'do not cross a channel', 'Propagators.DefaultTextMapPropagator']);
});

test('Serilog writes TraceId and SpanId from Activity.Current and CLEF carries @tr/@sp', () => {
  includes(text.ref, ['Activity.Current', 'TraceId', 'SpanId', '@tr', '@sp', 'Serilog 3.1']);
});

test('graceful shutdown: ShutdownTimeout, StopAsync, channel completion, IIS limits', () => {
  includes(text.skill, ['HostOptions.ShutdownTimeout', 'Writer.Complete', '../data-access-persistence/references/outbox.md']);
  includes(text.ref, ['ShutdownTimeout', '30 seconds', 'StopAsync', 'ReadAllAsync', 'TryComplete', 'unprocessed',
    'outbox', 'shutdownTimeLimit', '90 seconds', 'app_offline.htm', '10', 'ExecuteTask']);
});

test('references list official sources and every relative link resolves', () => {
  includes(text.ref, ['learn.microsoft.com/en-us/dotnet/core/diagnostics/distributed-tracing-concepts',
    'HostOptions.cs', 'serilog-formatting-compact']);
  for (const key of Object.keys(files)) {
    assert.ok(text[key], `Missing file: ${files[key]}`);
    for (const [, target] of text[key].matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(https?:|mailto:|#)/.test(target)) continue;
      assert.ok(fs.existsSync(path.resolve(root, path.dirname(files[key]), target.split('#')[0])), `${files[key]}: ${target}`);
    }
  }
});
