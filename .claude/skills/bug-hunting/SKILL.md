---
name: bug-hunting
description: Find bugs and design checks that can really fail — oracles, boundaries, states, side effects, and how to probe an app safely before writing tests. Use when exploring a feature or API for defects, when deciding what to assert, or when a test seems too easy to pass.
argument-hint: "<feature, page or endpoint>"
---

Target: $ARGUMENTS (if empty, ask what to explore).

Bugs are found by looking where developers did not, and a check is only worth writing if there is a concrete way for it to go red. Work in this order.

## 1. Know the oracle before you look
For every behaviour, name **where the expected result comes from**: the docs, a sibling behaviour, a business rule, the user's stated brief, or common sense. No source → it is a question, not a bug, and not a test yet. Never promote a remembered fact to an expectation: observe it first (live run, response body) and record when and how.

## 2. Explore before you automate
Probe with throwaway scripts or the browser, not with tests. Probe safely:
- Create only data you can recognise and delete afterwards (unique names, a prefix such as `Auto`); clean up even what a *failed* request may have created — search for it.
- Record the exact request and response of every surprise. Re-run a surprise once before believing it (see `.claude/rules/bug-reports.md`).
- Apply `.claude/rules/data-consistency.md` to every response you read.

## 3. Where bugs hide — try each against the target
| Heuristic | Ask |
|---|---|
| **Boundaries** | Empty, one, max, max+1, zero, negative, decimal where an integer is expected, very long, only whitespace |
| **Type and format** | A string where a number goes, an invalid date, special characters, a missing required field, an empty body |
| **State** | Do it twice; do it in the wrong order; act on something already deleted/cancelled; reload midway |
| **Reversal** | Undo it — is everything back, including counters, totals and what other screens show? |
| **Side effects of failure** | A rejected or errored request — did it still store, send or charge something? |
| **Who** | No credentials, wrong credentials, expired token, another user's data |
| **Consistency** | The same value on every screen it appears; totals vs parts; list vs detail |
| **Rejection ⇒ nothing stored** | After every rejected request, look for what it may still have created (search by a unique name) — and check the search finds a record that *was* created |
| **Wording of status** | The right status code and a useful message — not a 500 for bad input, not a 200 for a failure |

Go beyond the requirement: about a third of the checks try what no rule describes. Without an oracle the finding is a question, not a bug.

## 4. Design the check, not just the step
- **Equivalence + boundaries:** one value per class, plus the edges of each limit.
- **Decision table** when the result depends on a combination of conditions; **state transitions** when an entity has statuses (also the transitions that must be impossible).
- **Assert the effect, not the scaffolding:** the exact text, count, URL or stored value — not that a container is visible. Read the result back from a second place (`GET` after `PUT`, the cart page after "Add").
- **Negative checks need a positive control:** prove the action was really attempted before asserting that it was blocked.
- **Would-it-turn-red:** break the feature in your head (or for real, by renaming a locator or no-op'ing the action). If the test still passes, it proves nothing.
- **Reproduce the report's state in the test.** The preconditions of the bug report and the setup of its test must be the same list (same cart, same account, same payload).
- **Expected values need a source** (`.claude/rules/oracles.md`): never the app's own formula, never a list read from the page under test.
- Cheapest level first: a server rule belongs in an API test, not behind four UI clicks.

## 5. Turn findings into value
- A confirmed bug gets a report (`.claude/rules/bug-reports.md`) and a test marked `test.fail()` — called **after** the preconditions, so only the bug can satisfy it.
- A behaviour you can't judge (no oracle) is listed as an open question, not silently asserted.
- Say what was **not** explored and why.

## Exploratory charter (use for a time-boxed session)
```
Explore <target> with <heuristics / data / role> to discover <risk or question>.
Notes: what was tried · what was observed (exact) · surprises · questions · follow-up tests
```
