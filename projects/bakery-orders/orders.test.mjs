import test from "node:test";
import assert from "node:assert/strict";
import bakery from "./orders.js";
const { createBook, sampleBook } = bakery;

const day = "2027-01-06";
const next = "2027-01-07";

test("a fresh date has only unanswered buyers and no production", () => {
  const { rows, reminders, total } = createBook().sheet(day);
  assert.equal(total, 0);
  assert.equal(rows.length, 5);
  assert.deepEqual(reminders, rows);
});

test("20 rolls revised to 12 replace the original quantity, even on a retry", () => {
  const book = sampleBook(day);
  assert.equal(book.sheet(day).total, 44);
  book.confirm(day, "B01", 12);
  book.confirm(day, "B01", 12);
  const { rows, total, confirmed, reminders } = book.sheet(day);
  assert.equal(total, 36);
  assert.equal(confirmed, 3);
  assert.deepEqual(rows.filter(r => r.id === "B01").map(r => r.rolls), [12]);
  assert.deepEqual(reminders.map(r => r.id), ["B04"]);
});

test("a decline removes quantity and keeps the buyer off the reminder list", () => {
  const book = sampleBook(day);
  book.decline(day, "B01");
  book.decline(day, "B01");
  book.decline(day, "B04");
  const sheet = book.sheet(day);
  assert.equal(sheet.total, 24);
  assert.equal(sheet.declined, 3);
  assert.equal(sheet.rows[0].status, "Declined");
  assert.equal(sheet.reminders.length, 0);
  book.confirm(day, "B01", 1);
  assert.equal(book.sheet(day).total, 25);
  assert.equal(book.sheet(day).declined, 2);
});

test("buyer IDs are scoped to the delivery date", () => {
  const book = sampleBook(day);
  book.confirm(next, "B01", 31);
  assert.equal(book.sheet(day).total, 44);
  assert.equal(book.sheet(next).total, 31);
  assert.equal(book.sheet(next).reminders.length, 4);
});

test("invalid input cannot overwrite a saved order", () => {
  const book = sampleBook(day);
  for (const bad of [0, -1, 0.5, "12", 1000, NaN, null, undefined, Infinity]) {
    assert.throws(() => book.confirm(day, "B01", bad), RangeError);
  }
  assert.throws(() => book.decline(day, "Unknown"), RangeError);
  for (const bad of ["", "2026-02-29", "2027-04-31", "2026-2-01", null]) {
    assert.throws(() => book.confirm(bad, "B01", 1), RangeError);
  }
  assert.equal(book.sheet(day).total, 44);
  book.confirm("2028-02-29", "B01", 999);
  assert.equal(book.sheet("2028-02-29").total, 999);
});

test("CSV includes the latest response and only the selected date", () => {
  const book = sampleBook(day);
  book.confirm(day, "B01", 12);
  book.confirm(next, "B01", 31);
  const lines = book.csv(day).trim().split("\r\n");
  assert.equal(lines.length, 6);
  assert.equal(lines[1], '"2027-01-06","B01","Cedar Café","Confirmed","12","No"');
  assert.match(lines[4], /"Awaiting","0","Yes"$/);
  assert.match(lines[5], /"Declined","0","No"$/);
});
