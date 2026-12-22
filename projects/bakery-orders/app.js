"use strict";

const byId = id => document.getElementById(id);
const date = byId("date");
const buyer = byId("buyer");
const quantity = byId("rolls");
const dialog = byId("reset-dialog");
const feedback = byId("feedback");

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
const sampleDate = [tomorrow.getFullYear(), tomorrow.getMonth() + 1, tomorrow.getDate()]
  .map(n => String(n).padStart(2, "0")).join("-");
date.value = sampleDate;
let book = BakeryOrders.sampleBook(sampleDate);
quantity.max = BakeryOrders.maxRolls;
for (const { name, id } of BakeryOrders.buyers) buyer.add(new Option(name, id));

function highlightBuyer() {
  for (const row of byId("rows").children) {
    row.classList.toggle("selected", row.dataset.buyer === buyer.value);
  }
}

function selectBuyer(id, focus = false) {
  if (!date.reportValidity()) return;
  buyer.value = id;
  const current = book.sheet(date.value).rows.find(row => row.id === id);
  quantity.value = current.rolls || "";
  byId("decline").disabled = current.status === "Declined";
  feedback.textContent = "";
  highlightBuyer();
  if (focus) {
    quantity.focus();
    quantity.select();
  }
}

function render() {
  const state = book.sheet(date.value);
  byId("total").textContent = state.total.toLocaleString("en-IN");
  byId("unit").textContent = state.total === 1 ? "roll" : "rolls";
  byId("confirmed").textContent = state.confirmed;
  byId("awaiting").textContent = state.reminders.length;
  byId("declined").textContent = state.declined;
  byId("reminder-label").textContent = `Reminder list (${state.reminders.length})`;
  byId("reminder-list").textContent = state.reminders.map(r => r.name).join(", ") || "No reminders needed.";

  const body = byId("rows");
  body.replaceChildren();
  for (const { id, name, rolls, status } of state.rows) {
    const tr = body.insertRow();
    tr.dataset.buyer = id;
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = name;
    tr.append(heading);
    const badge = document.createElement("span");
    badge.className = "badge " + status.toLowerCase();
    badge.textContent = status;
    tr.insertCell().append(badge);
    tr.insertCell().textContent = rolls || "—";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "plain";
    edit.textContent = "Edit";
    edit.setAttribute("aria-label", `Edit ${name}`);
    edit.addEventListener("click", () => selectBuyer(id, true));
    tr.insertCell().append(edit);
  }
  selectBuyer(buyer.value);
  return state;
}

date.addEventListener("change", () => {
  if (date.reportValidity()) {
    const state = render();
    feedback.textContent = `${state.total} rolls scheduled for ${date.value}.`;
  }
});
buyer.addEventListener("change", () => selectBuyer(buyer.value));
byId("minus").addEventListener("click", () => quantity.stepDown());
byId("plus").addEventListener("click", () => quantity.stepUp());

byId("order").addEventListener("submit", event => {
  event.preventDefault();
  if (!date.reportValidity()) return;
  const count = quantity.valueAsNumber;
  book.confirm(date.value, buyer.value, count);
  const state = render();
  feedback.textContent = `${buyer.selectedOptions[0].text} saved. ${count} ordered, ${state.total} to bake.`;
});

byId("decline").addEventListener("click", () => {
  if (!date.reportValidity()) return;
  book.decline(date.value, buyer.value);
  const state = render();
  feedback.textContent = `${buyer.selectedOptions[0].text} declined. No reminder. ${state.total} to bake.`;
  quantity.focus();
});

byId("export").addEventListener("click", () => {
  if (!date.reportValidity()) return;
  const csv = new Blob(["\uFEFF", book.csv(date.value)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(csv);
  const link = document.createElement("a");
  link.href = url;
  link.download = `bakery-orders-${date.value}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  feedback.textContent = "CSV prepared from saved orders for " + date.value + ".";
});

byId("reset").addEventListener("click", () => {
  dialog.returnValue = "";
  dialog.showModal();
});
dialog.addEventListener("close", () => {
  if (dialog.returnValue !== "reset") return;
  book = BakeryOrders.sampleBook(sampleDate);
  date.value = sampleDate;
  buyer.selectedIndex = 0;
  render();
  feedback.textContent = "Sample orders restored.";
});

render();
feedback.textContent = "Try changing Cedar Café’s 20 rolls to 12. The total should drop from 44 to 36.";
