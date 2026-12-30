---
name: pw-test-review
description: Review Playwright spec files for anti-patterns that cause flakiness, false positives (tests that stay green while the feature is broken) or hidden coupling. Use when asked to review a spec, to find out why a test is flaky, or whether a test is any good.
argument-hint: "<spec file(s)>"
---

Files to review: $ARGUMENTS (if empty, review `tests/`; if unclear, ask).

Report-only: never edit the files you review.

## Workflow

1. **Read the actual test code** — never assume contents. Read the Page Objects and fixtures a test uses when a finding depends on them.
2. **Read `anti-patterns.md`** next to this file and cross-reference it top-down by severity.
3. **Run the would-it-turn-red test on every test** (below).
4. **Report** with the template below; cite line numbers; skip empty sections.

## What lint already covers

`eslint.config.mjs` runs `eslint-plugin-playwright`. Don't spend attention re-finding what it catches mechanically, spend it on what it cannot see. Run `npm run lint` first and treat its output as already-known.
- **Errors (fail the run):** `no-wait-for-timeout`, `no-networkidle`, `no-force-option`, `no-focused-test`, `prefer-web-first-assertions`, `missing-playwright-await`, `valid-expect`, `no-standalone-expect`, `no-unnecessary-assertions`.
- **Warnings:** `expect-expect`, `no-conditional-in-test`, `no-conditional-expect`, `no-skipped-test`, `max-nested-describe`, `no-wait-for-selector`.
- **Lint cannot judge, so hunt for these by reading:** tautological assertions (C5), a title that claims more than the assertions prove (H1), a negative check without a positive control (H2), presence asserted where state is the point (H3), a `test.fail()` marker that any failure satisfies (H4), steps chained inside one test (H5), a Page Object value that should come from `test-data/` or `.env`, an expected value computed with the app's own formula (C6), a rejection proved by status alone (H12), a setup that differs from the title or bug report (H13), cases looped in one test (H10), a doc claim the code contradicts (M8).

## Would-it-turn-red test (every test)

Mentally break the behaviour under test — the discount never applies, the error never shows, the item is never removed. Would the test still pass? If yes, it is green but proves nothing: a C-level finding. A test earns its green only if there is a concrete way for it to go red; name that way in the review when the test is borderline.

## Prove it by breaking (on request, or when a high-priority test looks doubtful)

Reading alone misjudges tests, so run it:
1. Work in a temporary copy or git worktree, never in the user's checkout.
2. Break the behaviour, not the test: change the response with `page.route`, or a Page Object or fixture method. Never touch the assertions.
   Start with the most dangerous bug (money, access, data loss, main path), imitated in full as the user would see it. Apply it after the setup checks and before the action under test.
3. Run the test and confirm that the page (or response) is really wrong. Red on the right line = catches; green = does not catch; red for another reason, or nothing was really broken = not proven.
4. Do this for each expected result separately, and try a partial break too (one extra row, only part of the list back), not only a total one.
5. Delete the copy. Report what was broken, what the page showed and which line failed.

## Output template

```
# PW test review: <file or folder>

## Critical (must fix)
- **file:line** `<code>` — <one-sentence mechanism>
  - Fix: <one line or snippet>

## High
## Medium
## Low

## What's good
- 1–3 patterns to keep (not flattery)

## Summary
<2–3 sentences: ship after fixing Critical/High, needs restructuring, or solid>
```

Multiple files: group by file and open with a tally (`2 Critical, 4 High across 3 files`).

## Rules for the reviewer
- A finding without a line number is a vague complaint — drop it or locate it.
- One sentence per finding; two only when the mechanism is non-obvious. Explain the mechanism, not just the rule.
- Don't invent problems: if you can't justify it by mechanism, drop it.
- Out of scope: formatting, naming style, import order.
