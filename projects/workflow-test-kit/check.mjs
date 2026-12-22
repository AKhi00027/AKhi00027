import { readFile } from 'node:fs/promises';
import { isDeepStrictEqual } from 'node:util';
import { pathToFileURL } from 'node:url';

const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function index(rows, field) {
  if (!Array.isArray(rows) || (field === 'expected' && rows.length === 0)) {
    throw new TypeError(field + ' requires ' + (field === 'expected' ? 'a non-empty ' : 'an ') + 'array');
  }
  const entries = new Map();
  for (const [position, row] of rows.entries()) {
    if (!isObject(row) || typeof row.id !== 'string' || !/^[a-zA-Z0-9_.-]{1,80}$/.test(row.id)) {
      throw new TypeError('Invalid ' + field + ' ID at row ' + (position + 1));
    }
    if (entries.has(row.id)) throw new Error('Duplicate ' + field + ' ID: ' + row.id);
    if (!isObject(row[field]) || (field === 'expected' && !Object.keys(row[field]).length)) {
      throw new TypeError('Invalid ' + field + ' object for ' + row.id);
    }
    entries.set(row.id, row[field]);
  }
  return entries;
}

/** Compare JSON exports by ID. Unknown rows invalidate the run instead of inflating its coverage. */
export function evaluate(cases, observations) {
  const expected = index(cases, 'expected');
  const actual = index(observations, 'actual');
  for (const id of actual.keys()) {
    if (!expected.has(id)) throw new Error('Unexpected observation: ' + id);
  }

  const results = [];
  const counts = { pass: 0, fail: 0, unverified: 0 };
  for (const [id, target] of expected) {
    const seen = actual.get(id);
    const keys = new Set([...Object.keys(target), ...Object.keys(seen ?? {})]);
    const differences = [...keys].filter(key =>
      !Object.hasOwn(target, key) || !Object.hasOwn(seen ?? {}, key) ||
      !isDeepStrictEqual(target[key], seen[key])
    );
    const status = !seen ? 'unverified' : differences.length ? 'fail' : 'pass';
    counts[status]++;
    results.push({ id, status, differences });
  }
  return { counts, results };
}

export function exitCode({ counts }) {
  if (counts.unverified) return 2;
  return counts.fail ? 1 : 0;
}

export async function readJSON(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const paths = process.argv.slice(2);
    if (paths.length !== 2) throw new Error('Usage: node check.mjs cases.json observations.json');
    const result = evaluate(...await Promise.all(paths.map(readJSON)));
    console.log(JSON.stringify(result, null, 2));
    process.exitCode = exitCode(result);
  } catch (error) {
    console.error(error instanceof SyntaxError ? 'Invalid JSON input' : error.message);
    process.exitCode = 2;
  }
}
