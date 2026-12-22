import { interpret, replay } from './replay.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { score, compare, markdown } from './evaluate.mjs';
import { readJSON } from '../workflow-test-kit/check.mjs';

const [cases, baseline, candidate] = await Promise.all(
  ['cases', 'baseline', 'candidate'].map(name => readJSON(new URL(name + '.json', import.meta.url)))
);

test('find both seeded defects and no unrelated changes', () => {
  const run = compare(cases, baseline, candidate);
  assert.deepEqual(run.baseline.counts, { pass: 10, fail: 2, unverified: 0 });
  assert.deepEqual(run.baseline.parity, { agree: 4, disagree: 2, unverified: 0 });
  assert.equal(run.candidate.counts.pass, 12);
  assert.equal(run.candidate.parity.agree, 6);
  assert.deepEqual(run.changes.filter(c => c.change !== 'unchanged')
    .map(c => [c.id, c.change, c.previous.differences]), [
    ['02-HI', 'fixed', ['quantities']], ['03-EN', 'fixed', ['reminders']]
  ]);
});

test('agreement alone would miss the same mistake in both languages', () => {
  const broken = structuredClone(candidate);
  for (const row of broken) if (row.id.startsWith('05-')) row.actual.handoffs = 0;
  const result = score(cases, broken);
  assert.equal(result.parity.agree, 6);
  assert.equal(result.counts.fail, 2);
});

test('an incomplete candidate cannot claim a fix', () => {
  const result = compare(cases, baseline, candidate.filter(x => x.id !== '02-HI'));
  assert.equal(result.candidate.parity.unverified, 1);
  assert.equal(result.changes.find(c => c.id === '02-HI').change, 'incomplete');
});

test('detect new failures even when the total pass count stays flat', () => {
  const changed = structuredClone(candidate);
  for (const row of changed) if (row.id.startsWith('01-')) row.actual.quantities = [20, 20];
  const result = compare(cases, baseline, changed);
  assert.equal(result.baseline.counts.pass, result.candidate.counts.pass);
  assert.equal(result.changes.filter(c => c.change === 'regressed').length, 2);
});

test('only compare pairs with the same expected business outcome', () => {
  const malformed = structuredClone(cases);
  malformed[1].expected.reminders++;
  assert.throws(() => score(malformed, []), /Incompatible/);
  assert.throws(() => score(cases.slice(1), []), /Incompatible/);
});

test('published results are reproducible', async () => {
  const snapshot = await readFile(new URL('RESULTS.md', import.meta.url), 'utf8');
  assert.equal(markdown(compare(cases, baseline, candidate)), snapshot);
});

test('the order book produces the published candidate without reading expected values', () => {
  const observed = cases.map(({ id, initialQuantities, turns }) => replay({ id, initialQuantities, turns }));
  assert.deepEqual(observed, candidate);
});

test('a revision takes the intended number in both word orders', () => {
  assert.deepEqual(interpret('9 nahi, 3 rolls kar do.'), { type: 'set', rolls: 3 });
  assert.deepEqual(interpret('Make it 3 instead of 9.'), { type: 'set', rolls: 3 });
  assert.throws(() => interpret('Maybe 10 or 20'), /Unsupported/);
});
