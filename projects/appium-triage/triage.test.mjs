import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { analyze } from './analyze.mjs';

function cli(args, input = '') {
  return spawnSync(process.execPath, ['triage.mjs', ...args], {
    cwd: import.meta.dirname, input, encoding: 'utf8',
  });
}

test('iOS example points to both install and build evidence', () => {
  const result = cli(['--json', 'examples/ios-simulator.txt']);
  assert.equal(result.status, 0);
  const { findings } = JSON.parse(result.stdout);
  assert.deepEqual(findings.map(f => f.id), ['ios-build-target']);
  assert.deepEqual(findings[0].evidence.map(e => e.line), [2, 4, 7]);
});

test('architecture and package suffix alone do not establish a mismatch', async () => {
  const { findings } = await analyze([
    'simctl install booted Demo.app', 'Downloaded arm64 Demo.ipa',
    'xcrun vtool -show-build Demo.app/Demo', 'platform IOSSIMULATOR',
  ]);
  assert.deepEqual(findings, []);
});

test('unrelated device build metadata is insufficient', async () => {
  assert.deepEqual(await analyze(['platform IOS', 'simctl install booted Demo.app']), { findings: [] });
});

test('Android example labels the timing diagnosis as uncertain', () => {
  const result = cli(['examples/android-sync.txt']);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /android-sync \(medium confidence\)/);
  assert.match(result.stdout, /Line 5 \| Visibility wait timed out/);
});

test('a timeout without a recent earlier stale element is inconclusive', async () => {
  const timeout = 'still not displayed after 900ms';
  const context = '[UiAutomator2]';
  const stale = 'stale element reference';
  for (const lines of [[context, timeout], [context, timeout, stale], [stale, timeout],
    [context, stale, ...Array(30).fill('polling'), timeout]]) {
    assert.deepEqual((await analyze(lines)).findings, []);
  }
});

test('repeated messages collapse while independent symptoms remain', async () => {
  const { findings } = await analyze([
    '{"platformName":"Android"}', 'instrumentation process is not running',
    'Error: listen EADDRINUSE', 'Error: listen EADDRINUSE',
  ]);
  assert.deepEqual(findings.map(f => f.id), ['android-backend', 'port-conflict']);
  assert.equal(findings[1].evidence[0].line, 3);
});

test('neither report format echoes sensitive text, even on matching lines', () => {
  const input = '\x1b[31mError: listen EADDRINUSE\x1b[0m private-host:4723\r\nToken=synthetic-secret';
  for (const args of [['-'], ['--json', '-']]) {
    const result = cli(args, input);
    assert.equal(result.status, 0);
    assert.match(result.stdout, /port-conflict/);
    assert.doesNotMatch(result.stdout + result.stderr, /private-host|4723|synthetic-secret/);
  }
});

test('an empty input yields an empty result', () => {
  const result = cli(['--json', '-']);
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), { findings: [] });
});

test('invalid arguments and unreadable input have distinct safe errors', () => {
  assert.equal(cli([]).status, 2);
  const missing = cli(['private-directory/no-such-file.txt']);
  assert.equal(missing.status, 1);
  assert.doesNotMatch(missing.stderr, /private-directory|no-such-file/);
});
