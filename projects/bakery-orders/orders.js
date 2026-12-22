/* Shared by the browser demo and node --test. No DOM, storage or network access. */
const BakeryOrders = (() => {
  const buyers = Object.freeze([
    { id: "B01", name: "Cedar Café" },
    { id: "B02", name: "Rose Kitchen" },
    { id: "B03", name: "Elm Canteen" },
    { id: "B04", name: "Little Orchard" },
    { id: "B05", name: "Sunrise Deli" },
  ].map(Object.freeze));
  const maxRolls = 999;

  function checkDate(date) {
    if (typeof date !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date)
        || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
      throw new RangeError("Choose a valid delivery date.");
    }
  }

  function createBook() {
    // Each day has at most one response per buyer. No response means awaiting.
    const days = new Map();

    function record(date, id, rolls) {
      checkDate(date);
      if (!buyers.some(b => b.id === id)) throw new RangeError("Choose a listed buyer.");
      if (rolls !== null && (!Number.isInteger(rolls) || rolls < 1 || rolls > maxRolls)) {
        throw new RangeError(`Enter a whole number from 1 to ${maxRolls}.`);
      }
      if (!days.has(date)) days.set(date, new Map());
      days.get(date).set(id, rolls);
    }

    function sheet(date) {
      checkDate(date);
      const rows = buyers.map(buyer => {
        const value = days.get(date)?.get(buyer.id);
        const status = value === undefined ? "Awaiting" : value === null ? "Declined" : "Confirmed";
        return { ...buyer, date, status, rolls: value ?? 0 };
      });
      return {
        rows,
        total: rows.reduce((sum, row) => sum + row.rolls, 0),
        confirmed: rows.filter(row => row.status === "Confirmed").length,
        declined: rows.filter(row => row.status === "Declined").length,
        reminders: rows.filter(row => row.status === "Awaiting"),
      };
    }

    function csv(date) {
      // All text comes from a fixed roster, validated dates or enumerated statuses.
      const lines = [["Delivery date", "Buyer ID", "Buyer", "Status", "Rolls", "Needs reminder"]];
      for (const row of sheet(date).rows) {
        lines.push([date, row.id, row.name, row.status, row.rolls, row.status === "Awaiting" ? "Yes" : "No"]);
      }
      return lines.map(line => line.map(cell => '"' + String(cell).replaceAll('"', '""') + '"').join(",")).join("\r\n") + "\r\n";
    }

    return Object.freeze({
      sheet, csv,
      confirm(date, id, rolls) {
        if (rolls === null) throw new RangeError("Enter a quantity to confirm the order.");
        record(date, id, rolls);
      },
      decline: (date, id) => record(date, id, null),
    });
  }

  function sampleBook(date) {
    const book = createBook();
    book.confirm(date, "B01", 20);
    book.confirm(date, "B02", 16);
    book.confirm(date, "B03", 8);
    book.decline(date, "B05");
    return book;
  }

  return Object.freeze({ buyers, maxRolls, createBook, sampleBook });
})();

if (typeof module !== "undefined" && module.exports) module.exports = BakeryOrders;
