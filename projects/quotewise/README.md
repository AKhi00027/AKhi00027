# QuoteWise

**What changed between two versions of an interior estimate?** This local command-line tool reconciles the change in rupees, preserves references to source pages and flags scope changes even when the price stays flat.

## Run the demo

Use Node.js 22+ from this folder. No dependencies, credentials or network access are required.

```sh
node cli.mjs before.json after.json
node cli.mjs before.json after.json --json
node --test
```

The synthetic [original estimate](./before.json) and [revision](./after.json) go from **₹1,07,450 to ₹1,16,500**. Here is how the ₹9,050 increase breaks down.

| Effect | Amount | Evidence |
| --- | ---: | --- |
| Quantity | +₹7,500 | W01 adds 6 sq ft of wardrobe at the previous ₹1,250 rate. |
| Rate | +₹1,750 | W01 adds ₹3,000 at the new quantity. K01 falls by ₹1,250. |
| Added | +₹2,600 | E02 adds four entry lights. |
| Removed | −₹3,200 | D01 drops the dining shelf. |
| Needs review | +₹400 | E01 changes from 8 sq ft to a lot. K02 changes the drawer specification at the same price. |
| **Net change** | **+₹9,050** | **All five effects reconcile to the subtotal difference.** |

A useful question for the contractor is “The original estimate on page 1 specifies soft-close drawer channels. Page 2 of the revision says standard. Are soft-close channels still included?”

## How it works

- The [comparison engine](./compare.mjs) matches exact, case-sensitive IDs. A change to the name, unit or specification moves the entire line difference into review. A new ID counts as added work, and a missing one counts as removed work.
- For comparable lines, the engine reprices the new quantity at the old rate. The difference from the old total is the quantity effect. The remaining change is the rate effect. This convention assigns the interaction between rate and quantity to the rate change.
- All calculations use integer paise and thousandths of a unit. Each line and intermediate subtotal rounds half up to the nearest paise. The engine rejects a declared subtotal that disagrees with its lines.
- The [CLI](./cli.mjs) prints changed lines and a reconciliation. JSON includes unchanged rows too. Computed money fields are integer paise encoded as strings, while each original item keeps its rupee rate. Exit codes are 0 for success, 1 for input errors and 2 for usage errors.

## Input and limits

Copy the fixture structure exactly. Use INR, positive integer page numbers and unique IDs that persist across revisions. Supply nonempty trimmed text for names, units and specifications. Use unsigned decimal strings with up to 12 whole digits, up to two fractional digits for rates and subtotals, and up to three for positive quantities. Use plain digits without separators.

The tool expects manually aligned, itemised, pre-tax estimates. It does not read PDFs, infer equivalent units, handle discounts or verify market rates, quality or approval. Check ID assignments before relying on the result. A renamed ID can look like one removal and one addition.

The [tests](./compare.test.mjs) cover the sample, scope changes, rounding, row reordering, validation, exact arithmetic and CLI behaviour.
