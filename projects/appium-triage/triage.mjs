import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { analyze } from './analyze.mjs';

function format({ findings }) {
  if (!findings.length) return 'No supported pattern found. Inspect the earliest failure manually.';
  return findings.map(f => [
    `${f.id} (${f.confidence} confidence)`,
    f.assessment,
    ...f.evidence.map(e => `  Line ${e.line} | ${e.label}`),
    `Next check | ${f.next}`,
    `Verify | ${f.verify}`,
  ].join('\n')).join('\n\n');
}

const args = process.argv.slice(2);
const json = args[0] === '--json';
if (json) args.shift();
const [source] = args;
if (args.length !== 1 || !source || (source.startsWith('-') && source !== '-')) {
  console.error('Usage: node triage.mjs [--json] <file|->');
  process.exitCode = 2;
} else {
  try {
    const input = source === '-' ? process.stdin : createReadStream(source);
    const result = await analyze(createInterface({ input, crlfDelay: Infinity }));
    console.log(json ? JSON.stringify(result, null, 2) : format(result));
  } catch {
    // Filesystem errors can contain usernames or private paths.
    console.error('Unable to process the log. Check the input and read permissions.');
    process.exitCode = 1;
  }
}
