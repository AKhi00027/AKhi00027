# Flour & Fold | Bakery order tracker

A fictional bakery gets a message from Cedar Café. “20 nahi, 12 rolls kar do.” The kitchen needs to prepare **12 rolls for that buyer**. Counting both messages would add 20 unnecessary rolls.

This offline demo lets a staff member record the buyer’s latest response. Every buyer has a stable ID and one row per delivery date. Only confirmed orders contribute to the bake total. A buyer who declines has zero rolls and stays off the reminder list.

## Try it in a minute

Keep the project files together and open [index.html](index.html) in a browser with JavaScript enabled. No server, package installation, credentials or API key are needed. The sample starts on tomorrow’s date in your local time zone.

1. The five fictional buyers have three confirmed orders, one awaiting a response and one declined. The total is **44 rolls**.
2. Select **Edit** beside Cedar Café, type **12** and press Enter. The total falls to **36**. Save again and verify that the total and five rows stay unchanged.
3. Select **Decline order** for Cedar Café. The total falls to **24** and the reminder list still contains only Little Orchard.
4. Choose **Export CSV** to download the five rows for the selected date. The file includes the buyer ID, response and reminder flag.
5. Pick a different delivery date. All five buyers start as awaiting. Return to the first date to see your edits or use **Reset demo** to restore all samples.

## Run the tests

From this project folder, use Node.js 22 or newer.

```sh
node --test
```

The [six tests](orders.test.mjs) exercise the [order rules](orders.js) for initial state, repeat confirmations and revisions, declines, date isolation, validation and CSV output. Use the walkthrough above to check the [browser controls](app.js) and [layout](styles.css).

## Scope

- The roster is fixed. The demo supports one product, whole quantities from 1 to 999, and manually entered responses.
- Edits live in memory in the current tab. Refreshing or closing the page clears them. Downloaded files remain on your device. Switching buyers or dates discards unsaved edits.
- The reminder list is a preview. This page does not read messages, send reminders, call an AI model or connect to WhatsApp or Google Sheets.
- Real deployment would need durable storage, concurrent update handling, access controls and explicit rules for late or out-of-order responses.
