![Akhilesh Kumar Singh · Lead QA Engineer · Mobile automation, API testing and AI evaluation](assets/profile.svg)

I’m a hands-on quality engineer based in **Bengaluru, India**. In 13+ years in QA, I’ve built mobile and API automation frameworks and investigated failures across Android and iOS. I’m now applying that experience to AI workflows, where a plausible reply can hide an incorrect action.

[Engineering walkthrough](PROJECTS.md) · [Automated checks](https://github.com/AKhi00027/AKhi00027/actions/workflows/checks.yml) · [LinkedIn](https://www.linkedin.com/in/akhilesh-singh-60578140/)

## Featured case study · A correct reply can hide a duplicate order

“20 nahi, 12 rolls kar do.” The buyer wants **12 rolls**. If the system saves both quantities, the kitchen sees **32**. The test reads the saved order, the reminder queue and the handoff record.

[Review the 12 English and Hinglish cases](projects/chat-order-evals/RESULTS.md) · [Inspect the failing data](projects/chat-order-evals/baseline.json) · [Read the tests](projects/chat-order-evals/evaluate.test.mjs)

## Engineering projects

| Area | What the project demonstrates |
| --- | --- |
| [Workflow evaluation](projects/chat-order-evals/) | Measure correctness and language agreement separately. Both replies can agree and still be wrong. |
| [Mobile diagnostics](projects/appium-triage/) | Trace iOS build mismatches and Android timing failures to specific log lines. |
| [Order tracker](projects/bakery-orders/) | Make retries safe with one record per buyer and delivery date. |
| [Workflow test kit](projects/workflow-test-kit/) | Keep missing evidence separate from a passing or failing assertion. |
| [QuoteWise](projects/quotewise/) | Reconcile a ₹9,050 revision and detect a zero-cost change in drawer hardware. |

## Automation background

- **Mobile** · Appium, WebdriverIO, TypeScript, Android, iOS and Cucumber.
- **Web and APIs** · [Selenium mobile web suite](https://github.com/AKhi00027/aqa-assignment-java/tree/main/ui-automation), [REST Assured API suite](https://github.com/AKhi00027/aqa-assignment-java/tree/main/api-automation) and [calculator defect report](https://github.com/AKhi00027/calculator/blob/main/automation/docs/BUG_REPORT.md).

These independent projects use synthetic data. The order replay uses scripted messages, with no live messaging service or language model required.
