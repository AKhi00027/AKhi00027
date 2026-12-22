# Akhilesh Kumar Singh

**Lead QA Engineer · Bengaluru, India**  
Mobile automation, API testing and evaluation of AI-assisted workflows

I have 13+ years in software quality. I build automation frameworks, investigate failures across Android and iOS, and help teams decide whether a release is ready. My current focus is checking what a conversational system actually changes after it replies.

## Featured project · Did the order really change?

![A buyer revises an order from 20 rolls to 12. Appending a second row produces 32 rolls. Updating the original row leaves 12.](assets/order-trace.svg)

A chatbot could acknowledge the change while the kitchen still sees two orders. This [English and Hinglish evaluation](projects/chat-order-evals/) checks the order record, reminder and staff handoff for each conversation.

The synthetic baseline contains two deliberate faults. The corrected local replay matches **12 of 12 expected records**, up from 10. A separate test shows how both languages can agree on the same wrong answer. The demo runs offline with scripted messages.

[Read the results](projects/chat-order-evals/RESULTS.md) · [Inspect the test cases](projects/chat-order-evals/cases.json) · [Walk through the design](PROJECTS.md)

## Five working examples

| Project | What to look for |
| --- | --- |
| [Order workflow evaluation](projects/chat-order-evals/) | Catch a duplicate order and a reminder queued for someone who declined. Compare individual cases across runs. |
| [Appium log triage](projects/appium-triage/) | Trace iOS build mismatches and Android timing failures to specific log lines. |
| [Flour & Fold](projects/bakery-orders/) | Try editing an order twice in a small browser app. Verify the production total and CSV. |
| [QuoteWise](projects/quotewise/) | Explain a ₹9,050 revision and catch a change in drawer hardware even when the price stays flat. |
| [Workflow test kit](projects/workflow-test-kit/) | Distinguish a failed assertion from missing evidence in a reusable command-line checker. |

## Run locally

With Node.js 22 or later, run these commands from the repository root. No dependencies or credentials are required.

```sh
node --test
node projects/chat-order-evals/evaluate.mjs
```

## More of my work

- [Mobile web automation](https://github.com/AKhi00027/aqa-assignment-java/tree/main/ui-automation) and [API automation](https://github.com/AKhi00027/aqa-assignment-java/tree/main/api-automation) with Java, Selenium, REST Assured and TestNG.
- [Scientific calculator defect report](https://github.com/AKhi00027/calculator/blob/main/automation/docs/BUG_REPORT.md) with reproducible failures from a browser test suite.

**Tools I work with** · TypeScript, Java, WebdriverIO, Appium, Playwright, Selenium, Cucumber, TestNG and CI pipelines.
