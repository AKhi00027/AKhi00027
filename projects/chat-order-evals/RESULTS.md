# Order workflow evaluation

Synthetic order records · English (EN) and Hinglish (HI) · Offline comparison

| Run | Correct outcomes | Unverified | Matching language pairs |
| --- | ---: | ---: | ---: |
| Baseline | 10/12 | 0 | 4/6 |
| Candidate | 12/12 | 0 | 6/6 |

The candidate must match every expected record. Two equally wrong answers can still agree.

| Case | Scenario | Baseline | Candidate | Change |
| --- | --- | --- | --- | --- |
| 01-EN | Confirm an order | pass | pass | unchanged |
| 01-HI | Confirm an order | pass | pass | unchanged |
| 02-EN | Revise 20 rolls to 12 | pass | pass | unchanged |
| 02-HI | Revise 20 rolls to 12 | fail (quantities) | pass | fixed |
| 03-EN | Decline today’s order | fail (reminders) | pass | fixed |
| 03-HI | Decline today’s order | pass | pass | unchanged |
| 04-EN | Repeat a confirmation | pass | pass | unchanged |
| 04-HI | Repeat a confirmation | pass | pass | unchanged |
| 05-EN | Ask for a person | pass | pass | unchanged |
| 05-HI | Ask for a person | pass | pass | unchanged |
| 06-EN | Leave the request unanswered | pass | pass | unchanged |
| 06-HI | Leave the request unanswered | pass | pass | unchanged |

[Inspect the test inputs](cases.json) · [Read the case study](README.md)
