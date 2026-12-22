import { readFileSync } from 'node:fs';
import { compareQuotes } from './compare.mjs';

const usage = 'Usage: node cli.mjs BEFORE.json AFTER.json [--json]';
const group = new Intl.NumberFormat('en-IN');
function rupees(paise, signed = false) {
  const sign = paise < 0n ? '-' : signed && paise > 0n ? '+' : '';
  const n = paise < 0n ? -paise : paise;
  return `${sign}₹${group.format(n / 100n)}.${String(n % 100n).padStart(2, '0')}`;
}
function describe(item) {
  if (!item) return 'absent';
  return `p.${item.page} ${item.name}, ${item.spec} (${item.quantity} ${item.unit} × ₹${item.rate})`;
}
function printReport({ beforeSubtotal, afterSubtotal, delta, effects, lines }) {
  console.log(`QuoteWise | ${rupees(beforeSubtotal)} → ${rupees(afterSubtotal)} (${rupees(delta, true)})`);
  for (const line of lines) {
    if (line.status === 'unchanged') continue;
    console.log(`\n${line.id}  ${line.status.toUpperCase()}  ${rupees(line.delta, true)}`);
    console.log(`  ${describe(line.before)} → ${describe(line.after)}`);
    if (line.flags) console.log(`  Check ${line.flags.join(', ')} before comparing rates.`);
    if (line.status === 'changed') {
      console.log(`  Quantity ${rupees(line.quantityEffect, true)} | Rate ${rupees(line.rateEffect, true)}`);
    }
  }
  console.log('\nReconciliation');
  for (const [key, value] of Object.entries(effects)) console.log(`  ${key.padEnd(10)} ${rupees(value, true)}`);
  console.log(`  net        ${rupees(delta, true)}`);
}
function read(path) {
  const file = readFileSync(path, 'utf8');
  try { return JSON.parse(file); }
  catch { throw new Error(`${path}: invalid JSON`); }
}

const args = process.argv.slice(2);
if (args.length === 1 && args[0] === '--help') console.log(usage);
else if (args.length !== 2 && !(args.length === 3 && args[2] === '--json')) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    const report = compareQuotes(read(args[0]), read(args[1]));
    if (args[2]) {
      console.log(JSON.stringify(report, (_, value) => typeof value === 'bigint' ? String(value) : value, 2));
    } else printReport(report);
  } catch (err) {
    console.error(`QuoteWise: ${err.message}`);
    process.exitCode = 1;
  }
}
