# Three AI testing exercises

Start with one familiar QA skill in each project. Read the linked report first. To run the experiment, clone the linked repository and use its root directory. Python 3.11+ and Node.js 22+ are sufficient.

## 1. Regression testing → release decisions

[EvalPilot](https://github.com/AKhi00027/evalpilot) · [Cases](https://github.com/AKhi00027/evalpilot/blob/main/cases.json) · [Comparison](https://github.com/AKhi00027/evalpilot/blob/main/RESULTS.md)

A customer writes “Mera parcel kab aayega? I need an agent.” Which matters more, the parcel or the handoff request?

```sh
python3 run.py --enforce
python3 run.py --guard --enforce
```

The first run exits 1. The bilingual model fixes H5 and breaks H6, so both models still get 3 of 4 handoffs right. A rule that prioritises explicit requests fixes H6. The second run exits 0.

**Design decision.** Compare cases by ID and decide which failures block a release before you score the model. [Test the rule on a negation](https://github.com/AKhi00027/evalpilot/blob/main/DESIGN.md).

## 2. API diagnosis → retrieval versus answer quality

[RAG Eval Lab](https://github.com/AKhi00027/rag-eval-lab) · [Rankings and citations](https://github.com/AKhi00027/rag-eval-lab/blob/main/RESULTS.md)

A refund takes seven days. The reply says five. Would you change search or the response?

```sh
python3 run.py
python3 run.py --k 1
```

In Q04 the right document ranks first. The fixed answer uses the wrong duration. In Q11 the answer needs two policies. Returning one keeps the first result correct while losing part of the evidence.

**Design decision.** Check which documents came back, then verify each claim against those documents. [Review how the metrics differ](https://github.com/AKhi00027/rag-eval-lab/blob/main/DESIGN.md).

## 3. State transitions → agent actions

[Agent Contracts](https://github.com/AKhi00027/agent-contracts) · [Trace report](https://github.com/AKhi00027/agent-contracts/blob/main/RESULTS.md)

Two calls time out. Is the booking saved?

```sh
node run.mjs
node --test
```

A9 has no booking. A10 has one. The agent sees the same two timeouts and requests review in both cases. The test checks the actual seat count separately.

**Design decision.** Approve the exact action, reuse the same operation key on retries and check the saved record. [Change the retry key](https://github.com/AKhi00027/agent-contracts/blob/main/DESIGN.md) and see which case consumes four seats.

[Profile](README.md) · [Earlier projects](PROJECTS.md)
