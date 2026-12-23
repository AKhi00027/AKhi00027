# Five hands-on testing exercises

Start with the linked reports. To try an experiment, clone its repository and run the commands from its root. All examples use synthetic data.

## 1. Invoice Eval · Can the model fill in a balance?

[Project](https://github.com/AKhi00027/invoice-eval) · [Cases](https://github.com/AKhi00027/invoice-eval/blob/main/cases.json) · [Results](https://github.com/AKhi00027/invoice-eval/blob/main/RESULTS.md)

Start with P02. A customer has already paid ₹9,650 of ₹10,000. The invoice explicitly says ₹350 remains due. The model returns ₹10,000. A test that checks for a valid number would pass.

```sh
python3 report.py predictions.json
python3 -m unittest discover
```

**Try this.** Compare D04 and M03. Both can produce a model answer of zero. Which invoice actually states a zero balance?

D04 explicitly lists ₹0.00. M03 only mentions next month’s payment. The correct response there is UNKNOWN. Track wrong amounts separately from missing or invalid answers. The [review rule](https://github.com/AKhi00027/invoice-eval/blob/main/review.py) makes nine correct suggestions and defers 15 cases on this small sample.

## 2. Checkout Reliability · What if the confirmation disappears?

[Project](https://github.com/AKhi00027/checkout-reliability) · [Retry sequence](https://github.com/AKhi00027/checkout-reliability/blob/main/DESIGN.md) · [Browser tests](https://github.com/AKhi00027/checkout-reliability/blob/main/browser.test.ts)

With Node.js 24, run the negative control. It uses a local service and a fresh SQLite file.

```sh
node --test --test-name-pattern=A7 api.test.ts
```

**Why is the test green?** It verifies that the checker detects a deliberately broken client. The client changes both the order and request IDs on retry. Both charges look valid in isolation. The ledger reveals ₹2,498 for one intended ₹1,249 purchase.

Compare that with B2. Playwright drops the confirmation after the simulated capture. The browser reloads, reuses both IDs and gets the original receipt. An independent database check verifies exactly one charge.

## 3. Regression testing → release decisions

[EvalPilot](https://github.com/AKhi00027/evalpilot) · [Cases](https://github.com/AKhi00027/evalpilot/blob/main/cases.json) · [Comparison](https://github.com/AKhi00027/evalpilot/blob/main/RESULTS.md)

A customer writes “Mera parcel kab aayega? I need an agent.” Which matters more, the parcel or the handoff request?

```sh
python3 run.py --enforce
python3 run.py --guard --enforce
```

The first run exits 1. The bilingual model fixes H5 and breaks H6, so both models still get 3 of 4 handoffs right. A rule that prioritises explicit requests fixes H6. The second run exits 0.

**Design decision.** Compare cases by ID and decide which failures block a release before you score the model. [Test the rule on a negation](https://github.com/AKhi00027/evalpilot/blob/main/DESIGN.md).

## 4. API diagnosis → retrieval versus answer quality

[RAG Eval Lab](https://github.com/AKhi00027/rag-eval-lab) · [Rankings and citations](https://github.com/AKhi00027/rag-eval-lab/blob/main/RESULTS.md)

A refund takes seven days. The reply says five. Would you change search or the response?

```sh
python3 run.py
python3 run.py --k 1
```

In Q04 the right document ranks first. The fixed answer uses the wrong duration. In Q11 the answer needs two policies. Returning one keeps the first result correct while losing part of the evidence.

**Design decision.** Check which documents came back, then verify each claim against those documents. [Review how the metrics differ](https://github.com/AKhi00027/rag-eval-lab/blob/main/DESIGN.md).

## 5. State transitions → agent actions

[Agent Contracts](https://github.com/AKhi00027/agent-contracts) · [Trace report](https://github.com/AKhi00027/agent-contracts/blob/main/RESULTS.md)

Two calls time out. Is the booking saved?

```sh
node run.mjs
node --test
```

A9 has no booking. A10 has one. The agent sees the same two timeouts and requests review in both cases. The test checks the actual seat count separately.

**Design decision.** Approve the exact action, reuse the same operation key on retries and check the saved record. [Change the retry key](https://github.com/AKhi00027/agent-contracts/blob/main/DESIGN.md) and see which case consumes four seats.

[Profile](README.md) · [Earlier projects](PROJECTS.md)
