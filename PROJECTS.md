# Quality engineering portfolio

[Profile](README.md) · [Evaluation results](projects/chat-order-evals/RESULTS.md) · [Mobile diagnostics](projects/appium-triage/) · [Quote comparison](projects/quotewise/)

These personal demos were developed with AI assistance using fictional records and synthetic logs. The examples can be run locally without a device farm, a model API key or access to an employer’s systems.

## A five-minute review

| Time | Open | Question |
| --- | --- | --- |
| 1 minute | [Evaluation report](projects/chat-order-evals/RESULTS.md) | Which two business rules failed? |
| 2 minutes | [Regression tests](projects/chat-order-evals/evaluate.test.mjs) | Can the pass rate stay flat while a new defect appears? |
| 1 minute | [Appium rules](projects/appium-triage/analyze.mjs) | What evidence warrants a build, timing or infrastructure diagnosis? |
| 1 minute | [Estimate reconciliation](projects/quotewise/compare.mjs) | How are quantity and rate changes separated without losing a paise? |

## 1. Order workflow evaluation

![Revising an order from 20 rolls to 12 should leave 12, not 32.](assets/order-trace.svg)

A message such as “20 nahi, 12 rolls kar do” has two numbers. The expected result is one active order for 12 rolls. A reply can sound correct even when the recorded action is wrong.

```mermaid
flowchart TD
    C["Paired test cases"] --> R["Replay supported messages"]
    R --> B["Bakery order book"]
    B --> O["Observed records"]
    C --> E["Expected records"]
    O --> K["Workflow test kit"]
    E --> K
    K --> S["Per-case results"]
    S --> D["Baseline comparison"]
    O --> P["Language agreement"]
    D --> A["Evaluation report"]
    P --> A
```

- **Correctness** checks the complete order, reminder and handoff state for every case.
- **Agreement** checks whether both language variants produce the same outcome. Agreement can remain perfect when both variants make the same mistake.
- **Change detection** pairs results by ID. If two cases improve and two previously passing cases break, the aggregate pass rate hides the regression. The [test suite](projects/chat-order-evals/evaluate.test.mjs) reproduces this case.

The committed [baseline](projects/chat-order-evals/baseline.json) has two synthetic faults. The [replay adapter](projects/chat-order-evals/replay.mjs) computes the candidate using a small phrase grammar and real order-book logic. A snapshot test checks the published Markdown against the scorer. There is no live messaging or model call.

**Next experiment.** Keep expected records fixed, replace replay with an authorised sandbox export, and repeat each scenario to measure variation. Human reviewers could separately label unclear replies and compare their judgments with an automated grader.

## 2. Appium log triage

A simulator install failure and an Android visibility timeout require different follow-up checks. This [streaming analyzer](projects/appium-triage/analyze.mjs) returns the evidence line numbers, a confidence label and a next step. Reports omit raw log contents. It recognises four patterns and leaves unrecognised failures open.

Try the [iOS build transcript](projects/appium-triage/examples/ios-simulator.txt). The useful evidence is the build platform. An architecture label by itself is insufficient. For the [Android timeout](projects/appium-triage/examples/android-sync.txt), review whether the screen was recreated before deciding to retry.

## 3. Flour & Fold order tracker

Open the local [browser app](projects/bakery-orders/index.html) after downloading the repository. Revise Cedar Café’s order from 20 to 12, then save twice. The day’s production total moves from 44 to 36 and stays there. The [same order book](projects/bakery-orders/orders.js) powers the replay above.

The key is the buyer and delivery date. An explicit decline removes the buyer from reminders. No response keeps the buyer eligible. A real multi-user service would also need durable storage and a rule for delayed messages arriving out of order.

## 4. QuoteWise

The [sample revision](projects/quotewise/README.md) adds ₹9,050 to an interior estimate. The comparison separates rate, quantity, additions, removals and items needing human review. A switch from soft-close to standard drawer channels has zero net cost and still appears in the review.

Stable item IDs and integer arithmetic make each subtotal traceable. This example starts with structured JSON. Extracting and aligning lines from arbitrary PDF quotes would require its own accuracy checks.

## 5. Workflow test kit

The [checker](projects/workflow-test-kit/check.mjs) compares expected and actual JSON objects by case ID. A missing observation is unverified. A mismatched record fails. Duplicate or unknown IDs invalidate the input. The [README](projects/workflow-test-kit/) includes an independent support-ticket example.

## Reproduce the work

Run from the root with Node.js 22 or later. The optional npm shortcuts use only built-in modules.

```sh
npm test
npm run demo
npm run demo:appium
npm run demo:quotes
```

For a negative control, score the seeded faults as the candidate. The command should report two regressions and exit with code 1.

```sh
cd projects/chat-order-evals
node evaluate.mjs candidate.json baseline.json
```
