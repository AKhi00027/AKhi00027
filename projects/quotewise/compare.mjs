// Monetary values are integer paise. Quantities are measured in thousandths.
function scaled(value, digits, field) {
  if (typeof value !== 'string' || !/^(0|[1-9]\d{0,11})(\.\d+)?$/.test(value)) {
    throw new Error(`${field}: expected an unsigned decimal string (up to 12 whole digits)`);
  }
  const [whole, fraction = ''] = value.split('.');
  if (fraction.length > digits) throw new Error(`${field}: maximum ${digits} decimal places`);
  return BigInt(whole + fraction.padEnd(digits, '0'));
}

function lineTotal(quantity, rate) {
  return (quantity * rate + 500n) / 1000n; // round half up at the line boundary
}

function checkFields(value, fields, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`${path}: expected an object`);
  }
  for (const key of Object.keys(value)) {
    if (!fields.includes(key)) throw new Error(`${path}: unexpected field ${key}`);
  }
  for (const key of fields) {
    if (!Object.hasOwn(value, key)) throw new Error(`${path}: missing ${key}`);
  }
}

function readQuote(quote, side) {
  checkFields(quote, ['currency', 'subtotal', 'items'], side);
  if (quote.currency !== 'INR') throw new Error(`${side}: expected currency INR`);
  if (!Array.isArray(quote.items)) throw new Error(`${side}.items: expected an array`);
  const subtotal = scaled(quote.subtotal, 2, `${side}.subtotal`);
  const lines = new Map();
  let sum = 0n;
  for (const [index, item] of quote.items.entries()) {
    const path = `${side}.items[${index}]`;
    checkFields(item, ['id', 'page', 'name', 'spec', 'unit', 'quantity', 'rate'], path);
    for (const field of ['id', 'name', 'spec', 'unit']) {
      const s = item[field];
      if (typeof s !== 'string' || !s || s !== s.trim() || /[\x00-\x1F\x7F]/.test(s)) {
        throw new Error(`${path}.${field}: expected nonempty, trimmed text`);
      }
    }
    if (lines.has(item.id)) throw new Error(`${path}: duplicate id ${item.id}`);
    if (!Number.isSafeInteger(item.page) || item.page < 1) throw new Error(`${path}: invalid page`);
    const qty = scaled(item.quantity, 3, `${path}.quantity`);
    if (qty === 0n) throw new Error(`${path}.quantity: expected a positive quantity`);
    const rate = scaled(item.rate, 2, `${path}.rate`);
    const total = lineTotal(qty, rate);
    lines.set(item.id, { item, qty, rate, total });
    sum += total;
  }
  if (sum !== subtotal) throw new Error(`${side}: subtotal mismatch, declared ${subtotal} paise but lines add to ${sum} paise`);
  return { lines, subtotal };
}

function compareLine(id, oldLine, newLine) {
  const before = oldLine?.item ?? null;
  const after = newLine?.item ?? null;
  const delta = (newLine?.total ?? 0n) - (oldLine?.total ?? 0n);
  const base = { id, before, after, delta };
  if (!before) return { ...base, status: 'added' };
  if (!after) return { ...base, status: 'removed' };

  const flags = ['name', 'unit', 'spec'].filter(field => before[field] !== after[field]);
  if (flags.length) return { ...base, status: 'review', flags };
  if (oldLine.qty === newLine.qty && oldLine.rate === newLine.rate) {
    return { ...base, status: 'unchanged' };
  }

  // Apply the new quantity first. Rounding this intermediate subtotal once
  // keeps both effects additive even when a quantity has fractional units.
  const intermediate = lineTotal(newLine.qty, oldLine.rate);
  return {
    ...base, status: 'changed',
    quantityEffect: intermediate - oldLine.total,
    rateEffect: newLine.total - intermediate
  };
}

export function compareQuotes(before, after) {
  const a = readQuote(before, 'before');
  const b = readQuote(after, 'after');
  const ids = new Set([...a.lines.keys(), ...b.lines.keys()]);
  const lines = Array.from(ids, id => compareLine(id, a.lines.get(id), b.lines.get(id)));
  const effects = { quantity: 0n, rate: 0n, added: 0n, removed: 0n, review: 0n };
  for (const line of lines) {
    if (line.status === 'changed') {
      effects.quantity += line.quantityEffect;
      effects.rate += line.rateEffect;
    } else if (line.status !== 'unchanged') {
      effects[line.status] += line.delta;
    }
  }
  const delta = b.subtotal - a.subtotal;
  if (Object.values(effects).reduce((sum, n) => sum + n, 0n) !== delta) {
    throw new Error('Internal error: effects do not reconcile');
  }
  return { beforeSubtotal: a.subtotal, afterSubtotal: b.subtotal, delta, effects, lines };
}
