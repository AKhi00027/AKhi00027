import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, exitCode } from './check.mjs';

const cases = [
  { id: 'save', expected: { rows: [12], alerts: 0 } },
  { id: 'route', expected: { queue: { team: 'billing', urgent: false } } }
];
const saved = { id: 'save', actual: { alerts: 0, rows: [12] } };
const routed = { id: 'route', actual: { queue: { urgent: false, team: 'billing' } } };

test('join by ID, retain case order and ignore JSON property order', () => {
  const report = evaluate(cases, [routed, saved]);
  assert.equal(exitCode(report), 0);
  assert.deepEqual(report.results.map(row => row.id), ['save', 'route']);
});

test('missing rows are unverified even when every observed row matches', () => {
  const report = evaluate(cases, [saved]);
  assert.deepEqual(report.counts, { pass: 1, fail: 0, unverified: 1 });
  assert.equal(exitCode(report), 2);
  assert.equal(evaluate(cases, []).counts.unverified, 2);
});

test('extra, missing, nested and type-changed fields fail strict comparison', () => {
  const report = evaluate(cases, [
    { id: 'save', actual: { rows: ['12'], other: true } },
    { id: 'route', actual: { queue: { urgent: true, team: 'billing' } } }
  ]);
  assert.equal(exitCode(report), 1);
  assert.deepEqual(report.results[0].differences, ['rows', 'alerts', 'other']);
  assert.deepEqual(report.results[1].differences, ['queue']);
  assert.ok(!JSON.stringify(report).includes('billing'));
});

test('malformed, duplicate, empty and unexpected inputs cannot pass', () => {
  assert.throws(() => evaluate([], []), /non-empty/);
  assert.throws(() => evaluate([cases[0], cases[0]], []), /Duplicate/);
  assert.throws(() => evaluate(cases, [saved, saved]), /Duplicate/);
  assert.throws(() => evaluate(cases, [{ ...saved, id: 'alien' }]), /Unexpected/);
  assert.throws(() => evaluate([{ id: 'a', expected: {} }], []), /Invalid/);
  assert.throws(() => evaluate(cases, [{ id: 'save', actual: null }]), /Invalid/);
  assert.throws(() => evaluate(cases, [{ ...saved, id: 12 }]), /Invalid/);
});

test('incomplete evidence takes precedence over a known failure', () => {
  const report = evaluate(cases, [{ id: 'save', actual: { rows: [12, 12], alerts: 0 } }]);
  assert.equal(exitCode(report), 2);
  assert.equal(report.counts.fail, 1);
});
