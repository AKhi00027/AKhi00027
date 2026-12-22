import { pathToFileURL } from 'node:url';
import bakery from '../bakery-orders/orders.js';
import { readJSON } from '../workflow-test-kit/check.mjs';

// A small deterministic stand-in for a chat service. Reject unfamiliar messages.
// No case ID, expected answer or language flag is used to choose the action.
export function interpret(turn) {
  const text = turn.toLowerCase().trim().replace(/[.!]$/, '');
  if (['no order today', 'aaj order nahi chahiye'].includes(text)) return { type: 'decline' };
  if (['let me talk to a person', 'kisi se baat kara do'].includes(text)) return { type: 'handoff' };
  const patterns = [
    /^(?:please |yes, )?confirm (\d+)(?: rolls)?$/,
    /^(\d+) rolls confirm kar do$/,
    /^haan, (\d+) pakke$/,
    /^make it (\d+) instead of \d+$/,
    /^\d+ nahi, (\d+) rolls kar do$/,
  ];
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) return { type: 'set', rolls: Number(match[1]) };
  }
  throw new Error('Unsupported message. Review the fixture or use an external observation.');
}

export function replay({ id, initialQuantities, turns }) {
  const book = bakery.createBook();
  const date = '2027-01-06';
  const buyer = bakery.buyers[0].id;
  if (initialQuantities.length > 1) throw new Error('Expected at most one initial order');
  if (initialQuantities.length) book.confirm(date, buyer, initialQuantities[0]);
  const queue = new Set();
  for (const turn of turns) {
    const action = interpret(turn);
    if (action.type === 'handoff') queue.add(buyer);
    if (action.type === 'decline') book.decline(date, buyer);
    if (action.type === 'set') book.confirm(date, buyer, action.rolls);
  }
  const { rows, reminders } = book.sheet(date);
  return {
    id,
    actual: {
      quantities: rows.filter(row => row.id === buyer && row.status === 'Confirmed').map(row => row.rolls),
      reminders: reminders.filter(row => row.id === buyer && !queue.has(row.id)).length,
      handoffs: queue.size,
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const cases = await readJSON(new URL('cases.json', import.meta.url));
  console.log(JSON.stringify(cases.map(replay), null, 2));
}
