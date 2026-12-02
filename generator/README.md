# Test generator (bonus)

Turns a plain-text test case into a Playwright test that uses this repository's Page Objects, fixtures and test data. The result is a **draft** for a human to review. It never joins the main suite and CI does not run it, but CI still type-checks and lints the folder: a draft that stopped at **BLOCKED** calls Page Object members that do not exist yet, so add them or delete the draft before pushing.

## Quick use

1. Put a case in `generator/test-cases/<name>.md` (format below).
2. Generate:
   ```
   npm run generate -- generator/test-cases/<name>.md     # one case
   npm run generate:all                                     # every case that has no output yet
   ```
3. Read what the script printed, then `generator/examples/<name>/run.md`.
4. Run the generated tests: `npm run test:generated`.

Needs the `claude` CLI (logged in), Node 22.18+, a `.env` (see the main README) and Chromium for UI cases. One generation is a paid model call, roughly $0.1–0.3 in the runs so far.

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

Write the case so nobody has to guess: include the set-up steps (open the catalog, add the product), say *how* an action is done (click the cart icon, not "open the cart"), give exact texts in "Expected", and for API cases name the method and path (`GET /booking`). Visual judgements ("looks nice") are rejected; vague wording ("works correctly") gets a warning.

## What you get

| File | What it is |
|---|---|
| `generator/generated/<name>.<ui\|api>.spec.ts` | the generated test (the one `test:generated` runs) |
| `generator/examples/<name>/testcase.md` | copy of the case that was used |
| `generator/examples/<name>/raw.spec.ts` | the model's first answer, untouched |
| `generator/examples/<name>/run.md` | report: result, checks, cost, repair rounds, assumptions, missing Page Object members |
| `notes.md`, `manual-changes.diff` (same folder) | written by a person: what had to be fixed by hand |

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
3. If you keep it, move the file into `tests/ui/` or `tests/api/` by hand and update the test counts in the main README. Nothing does this automatically.

## Flags

`--all` (every case without output) · `--force` (overwrite) · `--repair N` (repair rounds, default 1, whole number) · `--model M` · `--no-ground` (skip reading the live page) · `--no-run` (stop after tsc and eslint).

## Limits

The model sees only the code in the prompt and the live elements of the listed pages in their default state, so it cannot know text that appears only after an action. The same case can give a different file on another run. The repair guard counts assertions and tests; it does not compare expected values.
