# Workflow test kit

A dependency-free checker for comparing expected business outcomes with exported records. It answers a question that a success message cannot resolve on its own. Did the system save the right state?

[Implementation](check.mjs) · [Unit tests](check.test.mjs) · [Worked example](../chat-order-evals/RESULTS.md)

## Try it

Run from this directory using Node.js 22 or later. The examples use the neighbouring order evaluation fixtures.

```sh
node --test
node check.mjs ../chat-order-evals/cases.json ../chat-order-evals/candidate.json
```

The candidate has 12 matches. To see a failing run, use the seeded baseline. The command exits 1 and identifies `quantities` on `02-HI` and `reminders` on `03-EN`.

```sh
node check.mjs ../chat-order-evals/cases.json ../chat-order-evals/baseline.json
```

## Use another workflow

Supply two JSON arrays to `node check.mjs cases.json observations.json`. Here is a support ticket example.

**cases.json**

```json
[
  {"id": "refund", "expected": {"queue": "returns", "tickets": 1}},
  {"id": "delivery", "expected": {"queue": "shipping", "tickets": 1}}
]
```

**observations.json**

```json
[
  {"id": "delivery", "actual": {"queue": "shipping", "tickets": 1}},
  {"id": "refund", "actual": {"queue": "returns", "tickets": 2}}
]
```

The refund step fails on `tickets`. Removing its observation yields an unverified case. An absent record is never counted as a pass.

| Exit | Meaning | Suggested action |
| ---: | --- | --- |
| 0 | Every case has a matching observation. | Continue the pipeline. |
| 1 | Complete evidence with one or more mismatches. | Review the differing fields. |
| 2 | Missing evidence, invalid data or invocation error. | Check the export and rerun. |

## Contract

- IDs are case-sensitive strings of 1 to 80 letters, digits, dots, underscores or hyphens. Each input must have unique IDs. Unexpected observation IDs invalidate the run.
- Every expected object must contain a field. Object key order is immaterial. Array order, types, extra fields and missing fields count. Metadata outside `expected` and `actual` is ignored.
- Report rows follow case order and contain only IDs, statuses and differing top-level field names. Use synthetic IDs and keep personal data out of keys.
- Inputs are read into memory. Normalise unstable fields such as timestamps before scoring. This checker does not grade prose or infer why two values differ.

For a programmatic integration, import `evaluate(cases, observations)` and `exitCode(report)` from [check.mjs](check.mjs). The [order evaluator](../chat-order-evals/evaluate.mjs) adds language comparisons without baking domain rules into the checker.
