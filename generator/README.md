# Test generator

Turns a plain-text test case into a Playwright test that uses this repository's Page Objects, fixtures and test data. The result is a **draft** for a human to review. It stays outside the main suite until it is moved into `tests/`; CI type-checks and lints the drafts but does not run them. A draft that stopped at **BLOCKED** calls Page Object members that do not exist yet, so add them or delete the draft before pushing.

## Quick use

1. Put a case in `generator/test-cases/<name>.md` (format below).
2. Generate:
   ```
   npm run generate -- generator/test-cases/<name>.md     # one case
   npm run generate:all                                     # every case that has no output yet (`try-it-yourself.md` is left so on purpose)
   ```
3. Read what the script printed, then `generator/examples/<name>/run.md`.
4. Run the drafts: `npm run test:generated`.

Needs the `claude` CLI (logged in), Node 22.18+, a `.env` (see the main README) and Chromium for UI cases. One generation is a model call through your own Claude Code login: on a subscription it counts towards your plan, with an API key it is billed. The script sets no spending limit. The cost it prints is Claude Code's estimate at API prices; the saved runs show $0.05–0.21 each.

## Case format

```
Type: UI                      # UI or API
Title: <what is checked>
Pages: /, /cart.html          # UI only, optional: pages whose elements are read live
Session: logged-in            # or logged-out (default logged-in)
Steps:
1. <one action per step>
Expected:
- <exact text or value>
```

Review notes (`Source:`, `Priority:`, `Suggestion:`) may stand above `Steps:`; the generator ignores them there and refuses them under `Expected:`. Every line under `Steps:` is a numbered step: an expected result in the middle becomes a check inside the step ("… and check that the badge shows 1") or a case of its own. See how a case is read, without a model call: `node generator/generate-test.mts <case.md> --check`.

Write the case so nobody has to guess: include the set-up steps (open the catalog, add the product), say *how* an action is done (click the cart icon, not "open the cart"), give exact texts in "Expected", and for API cases name the method and path (`GET /booking`). Visual judgements ("looks nice") are rejected; vague wording ("works correctly") gets a warning.

## What you get

| File | What it is |
|---|---|
| `generator/generated/<name>.<ui\|api>.spec.ts` | the generated test (the one `test:generated` runs) |
| `generator/examples/<name>/testcase.md` | copy of the case that was used |
| `generator/examples/<name>/raw.spec.ts` | the model's first answer, untouched. The older ones start with "reviewed by a human before use": the generator printed that line itself, so it does not prove a review |
| `generator/examples/<name>/run.md` | report: result, checks, cost, repair rounds, assumptions, missing Page Object members |
| `notes.md`, `manual-changes.diff` (same folder) | what had to be fixed by hand |

Running a case again requires `--force`; the previous output is then kept as `*.bak`.

## Result of a run

| Console / `run.md` | Meaning | What to do |
|---|---|---|
| `✓ tsc ✓ eslint ✓ playwright`, exit 0 | the test passes | review it, see below |
| **BLOCKED**, exit 3 | the test needs Page Object members that do not exist yet; the model lists them with the locator it would use | add them to the Page Object, then `npm run test:generated` |
| **STOP**, exit 1 | the model says the app contradicts the expected result | decide whether the case or the app is wrong; nothing was "repaired" to hide it |
| **FAILED** / repair rejected, exit 1 | still failing after the single allowed repair, or the repair dropped an assertion | fix by hand |
| exit 2 | bad input, missing `claude`, or the output file already exists | read the message |

## After a successful run

1. Read the test and the model's assumptions (`run.md`).
2. Break the behaviour it covers on purpose and check the test turns red. A test that cannot fail is worth nothing.
3. If you keep it, move the file into `tests/ui/` or `tests/api/` by hand, delete its case from `generator/test-cases/` (the copy in `examples/` stays; otherwise `generate:all` generates it again) and update the test counts in the main README. Nothing does this automatically.

## When the app has the bug the case describes

The test must stay red for the right reason, not be bent until it passes:
1. Generate with `--repair 0`: a repair round is another model call and cannot fix the app.
2. Check that the test fails on the expected result the bug report names, not on a set-up step.
3. Once a human has confirmed the bug and it is in the main README, add `test.fail()` after the preconditions, with the comment `// Bug: README.md#bug-N`. Run it again: it must now count as an expected failure.
4. When the bug is fixed, the test is reported as "expected to fail, but passed": remove the marker.

The generator itself never writes `test.fail()`.

## Flags

`--check` (parse only, free) · `--all` (every case without output) · `--force` (overwrite) · `--repair N` (repair rounds, default 1, whole number) · `--model M` · `--no-ground` (skip reading the live page) · `--no-run` (stop after tsc and eslint).

## Limits

The model sees only the code in the prompt and the live elements of the listed pages in their default state, so it cannot know text that appears only after an action. The same case can give a different file on another run. The repair guard counts assertions and tests; it does not compare expected values.

## How it works and what the runs showed

Stages: **parse** the case (refuses missing fields and visual judgements, warns on vague expectations) → **ground** UI locators by reading the live page's `data-test` elements → **ask the model** with the repository's real Page Objects, fixtures, test-data and rules in the prompt → **guards** (no weak matchers, `test.skip/fail`, raw locators, hardcoded URLs) → **`tsc`, `eslint`, run** → at most **one repair round**, rejected if it drops an assertion or a test (counted) or breaks a guard. Keeping the *expected values* intact is asked of the model — which then reports `expectation_conflict` — but is not enforced by code. For every case the script creates its own folder `generator/examples/<case>/` with a copy of the case (`testcase.md`), the untouched first model answer (`raw.spec.ts`) and a report of the run (`run.md`: result, checks, cost, repair rounds, assumptions, missing Page Object members); what was fixed by hand goes into `notes.md` and `manual-changes.diff`. The test itself goes to `generator/generated/` and runs with its own config, so the main suite stays at two projects; **CI does not run the drafts** — run them with `npm run test:generated` (CI still type-checks and lints the folder, so fix or delete a draft that stopped at "blocked" before pushing). If the model reports that the app contradicts the expected result, the run stops there without a repair round (any `tsc`/`eslint` failure at that moment is reported, not repaired). With `--force` the previous file is kept next to the new one as `*.bak`; `--repair N` must be a whole number.

Five cases were run for real (inputs, raw model output, run reports, notes and diffs are in [`generator/examples/`](examples)); three of them twice, because the case wording was improved after the first run. One more call, for a logout case, ended with an error and produced no test, so that test was written by hand ([worklog](../AI_WORKLOG.md#first-trial-of-the-qa-chain-skill-2026-12-30)):

| Case | Run 1 | Run 2 (case rewritten with explicit steps) | Done by hand before the move |
|---|---|---|---|
| [Login with an empty password](examples/empty-password/notes.md) | passed first time | passed first time | nothing |
| [Search bookings by name](examples/booking-search/notes.md) (API) | **blocked** — needs `BookingApi.search()` | passed (the method now existed) | between the runs: added the method (5-line diff); the spec was never edited |
| [Reset App State empties the cart](examples/reset-app-state/notes.md) | **blocked** — needs three header members; cart set up through `seedCart` | passed; the model now clicks "Add to cart" because the steps say so | between the runs: added the members (11-line diff); the spec was never edited |
| [The cart survives a page reload](examples/cart-survives-reload/notes.md) | — | passed first time | nothing |
| [Checkout after removing a product](examples/checkout-after-removing-product/notes.md) | passed first time | — | after the run: kept in the main suite (`tests/ui/checkout.spec.ts`), the item total moved to `test-data/`, tax and total added |

The first four were moved into the main suite on 2026-12-30 with small edits, listed in each `notes.md`.

Two things worth taking from this: the model follows the steps it is given (an implied set-up made it choose a shortcut; explicit steps made it exercise the real flow), and a missing Page Object member shows up as "blocked" with the exact member requested instead of an invented locator. The latest version of each test was also broken on purpose (empty password accepted, search looking for another name, reset doing nothing, cart wiped before the reload) and failed as it should. A further run ([a case whose expected text contradicts the app](examples/wrong-expectation/notes.md); its input lives only in that folder on purpose, so `generate:all` does not pick it up) shows the guard doing its job: the model flagged the conflict, the test failed with the real message, and no repair round tried to bend the expectation.

The repair round did not trigger in any real run (every run passed first time, stopped at "blocked", stopped on a conflicting expectation, or, once, ended with an error before there was a test), so its control flow — accepted repair, repair rejected for dropping an assertion or repeating a violation, `--repair 0` — was checked with a stubbed `claude` CLI.

What it does not do: it does not decide whether a generated test is *worth* having — that decision is left to a human; it cannot see states the live-element list does not cover (a message that appears only after an action); and the same case does not always produce the same file. It was designed after reading how others do it — the official [Playwright test agents](https://playwright.dev/docs/test-agents) (planner / generator / healer), Microsoft's [manual-to-automated write-up](https://devblogs.microsoft.com/devops/from-manual-testing-to-ai-generated-automation-our-azure-devops-mcp-playwright-success-story/) and a [study of autonomous test repair](https://arxiv.org/abs/2605.01471) that counted invented selectors and Page Object methods in about one report in eight (mismatched method contracts were more common still) and documented a weakened assertion and a deleted test — which is why this pipeline bounds repairs, checks assertion counts and lists missing Page Object members instead of inventing them. The official agents are the heavier alternative: they drive a real browser through MCP and write into `tests/`; this one is a plain command that fits a CI step and knows this repository's rules.
