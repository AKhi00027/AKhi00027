# Order workflow evaluation

**Can a chat assistant change an order without leaving the original order active?** This offline evaluation checks the records a WhatsApp-style ordering service would leave behind. It covers six scenarios in English and Hinglish, including a repeated confirmation, a request for a person and a buyer who never replies.

[Full results](RESULTS.md) · [Test cases](cases.json) · [Evaluation code](evaluate.mjs) · [Regression tests](evaluate.test.mjs)

## One defect, end to end

A buyer already has an order for 20 rolls. They write “20 nahi, 12 rolls kar do.” A friendly acknowledgement alone tells us very little about what the bakery will produce.

| Evidence for case `02-HI` | Active quantities | Total |
| --- | --- | ---: |
| Before the message | `[20]` | 20 |
| Fault injected in the baseline | `[20, 12]` | 32 |
| Expected and observed in the local replay | `[12]` | 12 |

The incorrect record would produce 20 extra rolls. In a second seeded failure, a buyer who declined an order still had a reminder queued. The baseline matches **10 of 12** expected records. The local replay matches **12 of 12**.

## Reproduce the comparison

Run from this directory with Node.js 22 or later. Keep the adjacent [order tracker](../bakery-orders/) and [test kit](../workflow-test-kit/) directories together.

```sh
node evaluate.mjs
node --test
```

To recreate the candidate records from the actual local order book and score them independently, run the following from the same folder.

```sh
node replay.mjs > replayed.json
node evaluate.mjs baseline.json replayed.json
```

Swap the files to see the two defects reported as regressions. That run should exit with code 1.

```sh
node evaluate.mjs candidate.json baseline.json
```

## What each stage proves

1. [Cases](cases.json) define the initial order, message sequence and expected record. The same business rule applies to both languages. Silence is tested in both settings with an empty sequence.
2. [Replay](replay.mjs) converts a small set of supported phrases into actions. It uses the same [order book](../bakery-orders/orders.js) as the browser demo. Each case starts fresh. A handoff blocks automatic reminders.
3. [Scoring](evaluate.mjs) checks exact active quantities, reminder count and handoff count. It compares the [seeded baseline](baseline.json) and [candidate](candidate.json) by ID so gains cannot hide a new failure elsewhere.
4. Pair agreement is a second measure. The baseline agrees on 4 of 6 pairs and the candidate on 6 of 6. Two languages can agree on the same incorrect answer. A regression test deliberately exercises this risk.

A complete matching candidate exits 0. Any mismatched candidate exits 1. Invalid input or missing evidence on either side exits 2.

## Scope and next experiment

All records are synthetic. The replay uses explicit patterns and an in-memory staff queue. It neither calls WhatsApp nor runs an LLM. These measurements apply only to the supplied cases. The two silence cases check reminder eligibility without a live timer.

For a model evaluation, keep the test cases fixed, run each message sequence against an authorised sandbox, and export the resulting order and queue records in the candidate format. Run multiple trials separately to measure variation. Review conversational quality separately from record correctness.
