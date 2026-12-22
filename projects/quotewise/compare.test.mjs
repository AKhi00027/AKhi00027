import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { compareQuotes } from './compare.mjs';

const fixture = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
const before = fixture('before.json');
const after = fixture('after.json');
const cli = (...args) => spawnSync(process.execPath, ['cli.mjs', ...args],
  { cwd: new URL('.', import.meta.url), encoding: 'utf8' });
function single(quantity, rate, subtotal) {
  return { currency: 'INR', subtotal, items: [{ ...before.items[0], quantity, rate }] };
}

test('the sample explains all 905,000 paise, including added and removed work', () => {
  const result = compareQuotes(before, after);
  assert.equal(result.delta, 905000n);
  assert.deepEqual(result.effects, {
    quantity: 750000n, rate: 175000n, added: 260000n, removed: -320000n, review: 40000n
  });
  assert.deepEqual(result.lines.map(line => line.status),
    ['changed', 'changed', 'review', 'review', 'removed', 'added']);
  assert.equal(result.lines[0].rateEffect, 300000n);
});

test('changed scope stays visible even at the same price', () => {
  const [hardware, panel] = compareQuotes(before, after).lines.filter(l => l.status === 'review');
  assert.deepEqual(hardware.flags, ['spec']);
  assert.equal(hardware.delta, 0n);
  assert.deepEqual(panel.flags, ['unit']);
  assert.equal(panel.delta, 40000n);
  assert.ok(!('rateEffect' in panel));
});

test('stable IDs survive reordering, page changes and trailing zeros', () => {
  const revision = structuredClone(before);
  Object.assign(revision.items[0], { quantity: '54.000', rate: '1250.00', page: 9 });
  revision.items.reverse();
  const result = compareQuotes(before, revision);
  assert.ok(result.lines.every(line => line.status === 'unchanged'));
  assert.equal(result.delta, 0n);
});

test('rounds half a paise up and preserves a zero net change with offsetting effects', () => {
  const a = single('0.5', '0.01', '0.01');
  const b = single('0.25', '0.03', '0.01');
  const result = compareQuotes(a, b);
  assert.equal(result.effects.quantity, -1n);
  assert.equal(result.effects.rate, 1n);
  assert.equal(result.lines[0].status, 'changed');
  assert.equal(result.delta, 0n);
});

test('amounts above safe integer paise cannot silently lose a paise', () => {
  const huge = single('101', '999999999999.99', '1');
  assert.throws(() => compareQuotes(before, huge), /10099999999999899 paise/);
});

test('invalid inputs fail before producing a comparison', () => {
  for (const [patch, message] of [
    [{ id: 'K01' }, /duplicate id/], [{ unit: ' ' }, /unit/],
    [{ quantity: '0' }, /positive/], [{ quantity: '2.0001' }, /maximum 3/],
    [{ rate: '45.009' }, /maximum 2/], [{ rate: 1100 }, /decimal string/],
    [{ rate: '-100' }, /decimal string/], [{ page: -1 }, /invalid page/],
    [{ tax: '100' }, /unexpected field/], [{ quantity: '55' }, /subtotal mismatch/]
  ]) {
    const bad = structuredClone(before);
    Object.assign(bad.items[0], patch);
    assert.throws(() => compareQuotes(bad, after), message);
  }
  assert.throws(() => compareQuotes({ ...before, currency: 'USD' }, after), /INR/);
  assert.throws(() => compareQuotes(before, { items: [] }), /missing currency/);
});

test('CLI returns readable output and exact JSON amounts', () => {
  const text = cli('before.json', 'after.json');
  assert.equal(text.status, 0);
  assert.match(text.stdout, /₹1,07,450.00 → ₹1,16,500.00 \(\+₹9,050.00\)/);
  assert.match(text.stdout, /Check spec/);
  const json = cli('before.json', 'after.json', '--json');
  assert.equal(json.status, 0);
  assert.equal(JSON.parse(json.stdout).delta, '905000');
});

test('CLI distinguishes bad usage from malformed files', () => {
  assert.equal(cli().status, 2);
  const result = cli('cli.mjs', 'after.json');
  assert.equal(result.status, 1);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /invalid JSON/);
});
