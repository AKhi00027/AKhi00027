import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';
import { evaluate, exitCode, readJSON } from '../workflow-test-kit/check.mjs';

export function score(cases, observations) {
  const report = evaluate(cases, observations);
  const observed = new Map(observations.map(row => [row.id, row.actual]));
  const pairs = new Map();
  for (const entry of cases) {
    const match = /^(\d+)-(EN|HI)$/.exec(entry.id);
    if (!match) throw new Error('Use a numbered scenario and EN or HI: ' + entry.id);
    const [, number, language] = match;
    if (!pairs.has(number)) pairs.set(number, {});
    pairs.get(number)[language] = entry;
  }

  const parity = { agree: 0, disagree: 0, unverified: 0 };
  for (const [number, { EN, HI }] of pairs) {
    if (!EN || !HI || EN.scenario !== HI.scenario ||
        !isDeepStrictEqual(EN.initialQuantities, HI.initialQuantities) ||
        !isDeepStrictEqual(EN.expected, HI.expected)) {
      throw new Error('Incompatible pair: ' + number);
    }
    if (!observed.has(EN.id) || !observed.has(HI.id)) parity.unverified++;
    else if (isDeepStrictEqual(observed.get(EN.id), observed.get(HI.id))) parity.agree++;
    else parity.disagree++;
  }
  return { ...report, parity };
}

export function compare(cases, before, after) {
  const baseline = score(cases, before);
  const candidate = score(cases, after);
  const changes = cases.map(({ id, scenario }, i) => {
    const previous = baseline.results[i];
    const current = candidate.results[i];
    let change = 'unchanged';
    if ([previous.status, current.status].includes('unverified')) change = 'incomplete';
    else if (previous.status !== current.status) change = current.status === 'pass' ? 'fixed' : 'regressed';
    return { id, scenario, previous, current, change };
  });
  return { baseline, candidate, changes };
}

function describe(result) {
  if (result.status !== 'fail') return result.status;
  return 'fail (' + result.differences.join(', ') + ')';
}

export function markdown({ baseline, candidate, changes }) {
  const lines = [
    '# Order workflow evaluation', '',
    'Synthetic order records · English (EN) and Hinglish (HI) · Offline comparison', '',
    '| Run | Correct outcomes | Unverified | Matching language pairs |',
    '| --- | ---: | ---: | ---: |'
  ];
  for (const [name, run] of [['Baseline', baseline], ['Candidate', candidate]]) {
    const { counts, parity, results } = run;
    lines.push('| ' + [name, counts.pass + '/' + results.length, counts.unverified,
      parity.agree + '/' + (parity.agree + parity.disagree + parity.unverified)].join(' | ') + ' |');
  }
  lines.push('', 'The candidate must match every expected record. Two equally wrong answers can still agree.',
    '', '| Case | Scenario | Baseline | Candidate | Change |', '| --- | --- | --- | --- | --- |');
  for (const item of changes) {
    lines.push('| ' + [item.id, item.scenario, describe(item.previous), describe(item.current), item.change].join(' | ') + ' |');
  }
  lines.push('', '[Inspect the test inputs](cases.json) · [Read the case study](README.md)', '');
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length > 4) throw new Error('Usage: node evaluate.mjs [baseline.json] [candidate.json]');
    const local = name => new URL(name + '.json', import.meta.url);
    const files = [local('cases'), process.argv[2] ?? local('baseline'), process.argv[3] ?? local('candidate')];
    const report = compare(...await Promise.all(files.map(readJSON)));
    process.stdout.write(markdown(report));
    process.exitCode = report.baseline.counts.unverified ? 2 : exitCode(report.candidate);
  } catch (error) {
    console.error(error instanceof SyntaxError ? 'Invalid JSON input' : error.message);
    process.exitCode = 2;
  }
}
