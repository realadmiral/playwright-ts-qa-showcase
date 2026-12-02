# Anti-patterns catalog

Severity-ranked; cross-reference top-down. Each entry: what it looks like → why it bites → fix.

## Critical — green while the feature is broken, or certain flakiness

**C1 — No-assertion / rotten-green test.** The test drives the app but never asserts the outcome its title names, or ends on `toBeVisible()` of a container that renders regardless. It passes with the behaviour completely broken. Fix: assert the specific effect (exact text, count, URL, value). Always Critical.

**C2 — `networkidle` wait.** Apps with polling or analytics never reach it. Fix: wait for an element or URL.

**C3 — Missing `await`.** The action fires while the next line runs against stale state. Fix: add `await` (lint: `missing-playwright-await`).

**C4 — `waitForTimeout`.** Too short flakes, too long is slow. Fix: an element assertion or `waitForResponse`.

**C5 — Tautological assertion.** Always true: `expect(count).toBeGreaterThanOrEqual(0)`, a locator that is always in the DOM, or the value the test just typed in. Fix: assert a value the application produced or changed.

## High

**H1 — Title claims more than the assertions prove.** "Order completes" with only a page-loaded check. Fix: map each claim in the title to an assertion, or narrow the title.

**H2 — Negative assertion without a positive control.** "X is not shown" / "the action was blocked" without proving the action was really attempted. If the setup silently no-op'd, the absence is trivially true. Fix: prove the precondition first (the click happened, the page rendered), then assert the negative.

**H3 — Presence asserted where state or value is the point.** `toBeVisible()` when the check is an exact text, count, URL, `toBeDisabled()`. Fix: assert the state itself.

**H4 — `test.fail()` that any failure satisfies.** A known-bug marker is satisfied by a timeout, a renamed locator or a 5xx too — a broken page then reads as "the bug is still there". Fix: put the preconditions (page rendered, request answered with one of the known statuses) **before** the `test.fail()` call, so a failure before that line is a real failure; verify by breaking a locator on purpose.

**H5 — Chained steps in one test.** create → update → delete in a single test: a failing step hides every step after it, and no step can run alone. Fix: one test per behaviour, state from a fixture. Soft assertions don't help when an *action* fails.

**H6 — Shared mutable state.** Tests that depend on another test's changes or on a `beforeAll` value mutated in place (each worker has its own). Fix: per-test fixtures.

**H7 — `toContainText` where the value must be exact.** `"$10"` also matches `"$100"`. Fix: `toHaveText` or an anchored regex.

**H8 — `force: true` without a reason.** Skips visibility and enabled checks. Fix: find why the element isn't actionable.

**H9 — Assertion before the thing could have happened.** A "page didn't change" check straight after a click passes before navigation starts. Fix: assert a precondition that can't be true yet, or wait for the outcome.

**H10 — A `soft` that a later hard check cancels.** Cases looped inside one test, with `expect.soft` meant to report all of them in one run — but the next hard check fails in the same scenario (e.g. the login succeeded, so "the Login button is visible" fails) and stops the test, so the other cases never run. Fix: plain `expect`, or one test per case. Check it by simulating the failure and reading what is reported.

**H11 — Data the behaviour does not need.** A sorting test that compares with a product list from `test-data`, a cart test that names a product: all of them break when the products change although the behaviour did not. Fix: compare with the page's own list read before the action; take "some product" from the page; keep named data only where the data is what is being checked (the catalog test).

## Medium

**M1 — CSS / XPath / structural locators** (`locator('div.btn')`, `//button`, `first()` to dodge ambiguity). Brittle to refactors. Fix: see `.claude/rules/selectors.md`.

**M2 — Hardcoded URL, route or credential.** Ties the test to one environment and leaks values. Fix: `baseURL` from the config, routes and URL patterns from `test-data/routes.ts`, credentials from `.env`.

**M3 — Collision-prone test data.** Fixed names or emails break reruns and parallel runs on a shared system. Fix: unique, recognisable test data and cleanup of what a test created.

**M4 — Cleanup that can be skipped.** Data deleted at the end of the test body is left behind when an assertion fails first. Fix: delete in fixture teardown.

**M5 — Flaky-by-environment.** Fixed expectations on a public shared sandbox (timing, other users' data). Fix: assert only on data the test created.

**M6 — Preconditions hidden in `beforeEach`.** The reader must find the hook to understand the test, and a failing assertion in it reports "hook failed" instead of a test. Fix: the test opens its own page; a readiness wait belongs in the Page Object (`openCatalog()` waits, `open()` only navigates).

**M7 — A table of expected values inside the test body.** Field → error or credentials → error is data about the application's rules. Fix: put it in `test-data/`, typed against what it describes (`keyof Customer`) so a typo fails `tsc`, not a run.

## Low

**L1 — Unused response variable / locator.** Assert on it or drop it.
**L2 — Comments narrating the obvious.** Noise for a senior reader.
