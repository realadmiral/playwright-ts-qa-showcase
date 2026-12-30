# AI Worklog

How this repo was built with an AI agent (Claude Code): the agent proposes, the human reviews each step. Everything up to 2026-12-15 was done step by step — each step was shown, discussed and only then written.

## Agent instructions
See [CLAUDE.md](CLAUDE.md) — working agreement, code rules, "Testing practice", definition of done. Detailed rules, three skills, one agent and a lint hook live in `.claude/` (overview in the README, section "Working with the AI agent").

## Key prompts

*Superseded: see "Fixes after an external review (2026-12-15)" at the end (rows on price checks, tax and sorting).*
The prompts that changed the outcome. Wording is cleaned up for readability; the meaning and the order are as they happened.

| Prompt | What it changed |
|---|---|
| "You propose, I review. Nothing big without my OK, one plan step at a time." | `CLAUDE.md` came first; each step was shown before it was written |
| "How optimal is it that `storageState` is not set in the config?" | The justification was found to be wrong and rewritten honestly (mistake #1) |
| "Is there a check that a product has the same price in the catalog and in the cart?" | Price checks on the catalog, cart and overview (first from one source in `test-data`, later from the page itself — see decision #4) |
| "A wrong price in the cart is already a bug — what if that check is soft?" | `expect.soft` for independent value checks, plus a soft-vs-hard rule in `CLAUDE.md` |
| "Is there a check of how tax is calculated?" | The rule was observed on 9 carts (table below); first asserted as a literal value for a fixed cart, later as the observed rate once the products stopped being fixed (decision #4) |
| "Everything in one test is bad. Tests must be independent — make it a rule for you and a finding for the worklog." | The flow became five independent tests with a per-test fixture; rule in `CLAUDE.md` (mistake #5) |
| "Run the auditor." (five times, at different stages) | Each audit found real issues; one suggested fix turned out to be wrong (mistake #4) |
| "This test is not universal — if all the products change, the test and the test data have to be rewritten." | Sorting tests now compare the page with its own list before the change; only the catalog test knows the products |
| "Is `beforeEach` needed if every test opens the page itself?" | The hook is gone; each test opens the catalog itself, and the Page Object's `openCatalog()` does the waiting |
| "Doesn't the Playwright agent do the same thing?" | A thin pipeline that knows the repo's rules, plus a "related work" paragraph that says how it differs |

## Human review decisions
Places where the human's review changed the agent's design.

### 1. Soft assertions for prices and totals

*Superseded: see "Fixes after an external review (2026-12-15)" at the end.*
- **Agent's version:** item prices checked with hard `expect` on the catalog, cart and overview pages. The agent itself noted that a wrong price would stop the test on the catalog page, so the cart check was never proven separately.
- **Human's point:** "a wrong price in the cart is already a bug from the business side" — so the price check should not stop the test.
- **Result:** `expect.soft` for prices, quantities and totals; a rule in CLAUDE.md for soft vs hard. At the time, a deliberately wrong price in test data made the cart test report two separate failures (catalog line and cart line), which proved the cart check worked on its own; since decision #4 the cart test reads the price from the page, and the same proof is a mutation of the cart's price locator.

### 2. Nine positive UI tests, not seven

*Superseded: see "Fixes after an external review (2026-12-15)" at the end (the positive count is now 11).*
- **Agent's version:** the cart test covered "add" and "remove" in one test.
- **Human's decision:** split it, so that a broken "Add to cart" cannot hide the removal check — even though positives grow beyond the planned 5–7; the README explains the number. The checkout test (order summary + confirmation in one) was split the same way later, which makes 9 positives.

### 3. A thin pipeline of our own, not the official agents, for the bonus
- **Question:** "Doesn't the Playwright agent do the same thing?" It partly does (planner / generator / healer, with a live browser through MCP).
- **Human's decision:** build a project-aware script with bounded repairs and keep outputs outside the main suite; describe the official agents as related work and say how this differs.

### 4. Sorting tests that did not depend on the products

*Superseded: see "Fixes after an external review (2026-12-15)" at the end (expected values now come from `test-data/products.ts`; `firstProducts` and the 8% tax rate are gone).*
- **Agent's version:** the expected order for the sort tests was built from the product list in `test-data` and compared with the page.
- **Human's point:** "the test is not universal — if all the products change, both the test and the test data have to be fixed". Sorting works the same for any products, so it must not know them.
- **Result:** the expected order is built from the page's own list read before the change and sorted in the test; a step starts from another order so that "already in the target order" cannot hide a sort that does nothing. Checked three ways: with every product in `test-data` replaced by a different one, both sorting tests still pass (only the catalog test, which does list the expected products, fails); with a selection that does nothing, both fail; with the price options sorting by name instead, the price test fails. Rule in `CLAUDE.md` updated.
- **Applied further:** the same question was then asked of the cart and checkout tests, which named two products. They now read the first products from the page (`inventoryPage.firstProducts`); only the catalog test lists products. Consequence for tax: with no fixed cart the expected tax can no longer be a literal, so it is the observed rule (8% of the displayed item total, rounded to the nearest cent) kept as one constant — which brings back the "recomputed with the app's own rule" weakness the pw-test-review run had flagged; the trade-off was taken knowingly.

### 5. Preconditions in the test, not in `beforeEach`
- **Agent's version:** the catalog tests relied on a `beforeEach` that opened the page and asserted a product count.
- **Human's point:** "is it needed if each test opens the page itself?" — and the first step of each test did not open it, the hook did.
- **Result:** the hook was removed. Each test starts with an explicit `openCatalog()`; waiting for the product list lives in the Page Object (a separate method, because plain `open()` is also used where no list will ever appear). Found on the way: one sorting step compared a list before it had rendered, which would have passed for the wrong reason.

### 6. Expected-value tables belong in `test-data`
- **Agent's version:** the "field → error" and "credentials → error" tables sat inside the test bodies.
- **Human's point:** where should this live?
- **Result:** both moved to `test-data/` and typed against the data they describe (`keyof Customer`); a mistyped field name now fails `tsc`.

### Refinement of decision #1 (soft assertions)
The rule was tested against reality twice. In the login test a simulated successful login of the locked-out user showed that a hard check right after the `soft` stopped the test anyway, so "all three cases in one run" never happened; the `soft` was removed there and in the checkout required-fields test. It stays where the following steps can still run (prices, totals, sort results, a separate sort direction).

## Independent audit

*Superseded: see "Fixes after an external review (2026-12-15)" at the end (test counts and "9 positives" in this section are outdated; see README).*
After steps 1–5 the human asked for an independent review by a separate read-only auditor agent (fresh context, given the original request verbatim, the approved decisions and the changed files — not the executor's reasoning). It ran `tsc`, ESLint and both projects itself. Verdict: **ACCEPT WITH NOTES** — every requirement met, no blockers. What it caught that the executing agent and its own verification had missed:

**Major**
- **`test.fail()` passes on any failure, not only on the bug.** UI bugs #1/#2 had no check that the page actually rendered: a renamed locator or a broken page would time out and still read as "failed as expected". API bugs #3/#5 assert `toBe(400)`, which any other status (a sandbox 503 included) also satisfies. Fix: assert the page/control is there before the bug check; name the currently observed status in the comment and README.
- **Code links that README must satisfy.** Six `// Bug: README.md#bug-N` comments need matching anchors. A comment in `booking-flow.spec.ts` (since split into `booking-crud.spec.ts`) pointed to a README "Not automated" section for the DELETE → 201 quirk, although that status is asserted — the comment was wrong.

**Minor**
- 20 UI test cases against the planned "5–7" (parametrization) — the human then set the target to 7 critical positive + 3 negative/boundary tests (the cart test and then the checkout test were split later, so positives are 9 — see the README).
- Catalog test checked only "name not empty" and price format — a wrong name or price stayed green, though `test-data` already held both.
- Price-sort tests lacked the "not yet sorted" precondition the name sorts got (fix for mistake #3 applied only halfway).
- `priceOf`/`asPrice` in `catalog.spec.ts` duplicated `test-data/money.ts`.
- PATCH and negative API tests didn't assert that the setup `create` succeeded — a failed create would surface as a confusing `undefined` id.
- The auth fixture didn't dispose its request context when the auth check failed.
- SauceDemo's 10-minute session could outlive a slow CI worker (low risk at ~9 s runtime).
- Cart badge on the order-complete page was read through `cartPage.header` — works, reads oddly.
- Worklog entry #2 said "before the click", while the fixed test no longer clicks.

**Status:** fixed together with the 7 + 3 UI rework. Counts changed again afterwards (cart split, API flow split into five): 27 tests = 13 UI + 14 API, `--repeat-each=3` → 81/81 (later the checkout test was split in two: 28 tests = 14 UI + 14 API). README anchors and the session-lifetime note go into README (step 7). One audit fix was itself wrong — see Agent mistakes #4.

### Second audit (after CI, `.env`, test-isolation rework)
Same setup, verdict again **ACCEPT WITH NOTES**, no blockers; the auditor re-ran `tsc`, ESLint and all 27 tests. What it caught:
- **Overclaim in mistake #4:** the worklog said a broken `/booking` path made every bug test fail; for bugs #3/#5 (status-only, `test.fail()` on the first line) it could not. Fixed: both now assert that the status is one of the two known answers (500/400 and 200/400) *before* `test.fail()`, so any other status fails for real; the claim in #4 was corrected.
- **Stale numbers** in this very section (12 + 11 → 13 + 14).
- **A false reason in CLAUDE.md** — it said per-item buttons have no `data-test`; they do (`remove-sauce-labs-backpack`). The role-based choice stays, the reason was rewritten.
- **Unused Page Object members** (6) removed — `resetAppState` (and its locator `resetLink`) was then used only by the generator example `reset-app-state` (its test joined the main suite on 2026-12-30); `openMenu` was public only for that example and is otherwise reached through `HeaderComponent.logout()`. Later `InventoryPage.itemPrice` and `CheckoutInfoPage.open` were removed once no test called them, and the unused `CheckoutCompletePage.header` was removed in the 2026-12-15 fixes.
- **Small hardening:** failed cleanup of sandbox bookings is now visible as a test annotation; `engines` in `package.json` (`loadEnvFile` needs Node ≥ 20.12); the required-fields test checks the URL like the whitespace-bug test does.
- **For README:** CI traces/report contain the `/auth` request body and the token cookie (harmless for public demo values, not for real secrets).

### Third and fourth audit (after the review fixes, then after the bonus)
Both **ACCEPT WITH NOTES**, no blockers. The third caught the unexplained 8 positive UI tests against the planned 5–7 (now explained in the README), flow-table titles that did not exist, CLAUDE.md rules its own tests broke (reworded), a lint hook that blocked every edit when `jq` was missing (now a warning) and an unsupported "9 carts" claim (now an evidence table). The fourth, run before publishing, caught a local scratch path leaked into a committed example header (fixed and noted), a repair guard described as stronger than it is (it counts assertions and tests, it does not compare expected values — reworded), a `--repair` value that could remove the bound on paid model calls (now validated), a wrong diff line count, README statements that contradicted the bonus examples, and `--force` overwriting a reviewed file without a backup (now kept as `*.bak`).

### Fifth audit (everything, before publishing)
**ACCEPT WITH NOTES**, no blockers; it ran `tsc`, ESLint, the whole suite (three times in parallel) and every test alone. It found: a README test count that contradicted its own breakdown (13 vs 14); three worklog lines still describing the design from before the products-from-the-page rework; stale "8 positives"; a generator README claiming it never touches CI although CI type-checks the folder (and a draft that stopped at "blocked" would break that check); a Node floor (20.12) lower than what ESLint 10 needs (20.19); a repair that listed missing Page Object members skipping the "no assertion dropped" guard; `--force` not backing up the case copy; `firstProducts` returning `NaN` instead of failing; an unused "skip a field" path in the checkout page object; and a README sentence that made a research paper's findings sound stronger than they are. All fixed.

### Spec review by the `pw-test-review` skill (headless, `claude -p "/pw-test-review tests/"`)

*Superseded: see "Fixes after an external review (2026-12-15)" at the end (the tax "literal, later reverted to a rate" is outdated).*
Run read-only on the whole suite: 11 findings (2 High, 6 Medium, 3 Low), no Critical. The agent proposed this triage after checking each finding against the code; the human approved fixing the valid ones:
- **Valid, fixed (6):** the Auth test also chained a PATCH (two behaviours in one test); GET status not asserted after PUT/PATCH; the bug #6 search had no positive control (a broken search would have read as "bug gone") — now a control booking must be found first; expected tax was recomputed with the app's own formula — made a literal (later reverted to a rate, see human decision #4); the Remove button was checked for one of two items; comments longer than one line.
- **False positives (2):** "assert `toBe(500)` before `test.fail()`" — the 400 in `[400, 500]` is what makes a fixed bug fail loudly with "remove the marker"; "the 2nd and 3rd login cases depend on the first" — `loginAs` reopens the page every time.
- **Kept on purpose (3):** sort directions, rejected logins and required fields stay as steps of one test each (the human's "7 + 3" shape; the positive count is 9 after the cart and checkout splits).
- The skill itself said it had not opened every Page Object — its report was partial. Lesson: an agent review is input to a decision, not a verdict.

### Evidence: observed tax rule (2026-12-01)
The app documents no tax rule. Tax shown on the "Checkout: Overview" page for carts prepared through `localStorage` (item ids), read live:

| Cart | Item total | Tax shown | 8% unrounded | Rounded to nearest | Truncated |
|---|---|---|---|---|---|
| Onesie | $7.99 | $0.64 | 0.6392 | 0.64 ✓ | 0.63 ✗ |
| Bike Light | $9.99 | $0.80 | 0.7992 | 0.80 ✓ | 0.79 ✗ |
| Bolt T-Shirt | $15.99 | $1.28 | 1.2792 | 1.28 ✓ | 1.27 ✗ |
| Backpack | $29.99 | $2.40 | 2.3992 | 2.40 ✓ | 2.39 ✗ |
| Fleece Jacket | $49.99 | $4.00 | 3.9992 | 4.00 ✓ | 3.99 ✗ |
| Onesie + Bike Light | $17.98 | $1.44 | 1.4384 | 1.44 ✓ | 1.43 ✗ |
| Backpack + Bike Light | $39.98 | $3.20 | 3.1984 | 3.20 ✓ | 3.19 ✗ |
| All six | $129.94 | $10.40 | 10.3952 | 10.40 ✓ | 10.39 ✗ |
| Onesie twice (duplicate id written by hand; not reachable through the UI) | $15.98 | $1.28 | 1.2784 | 1.28 ✓ | 1.27 ✗ |

## Agent mistakes
Five places where the agent was wrong, in the order they happened. Smaller catches are listed after them.

### 1. Wrong justification for logging in via a worker fixture instead of `storageState` in the config
- **What the agent proposed:** leave `storageState` out of `playwright.config.ts` and provide it from a worker fixture, "so login tests get a clean context without a reset".
- **What was wrong:** the standard worker-fixture pattern overrides the built-in `storageState`, so every `ui` test is logged in either way — login tests still need `test.use({ storageState: { cookies: [], origins: [] } })`. The claimed benefit does not exist. The real reason for the fixture is to keep the config to the two test projects (`ui`, `api`) instead of adding a third `setup` project — a choice of this repository; speed is the same for SauceDemo.
- **How it was noticed:** during the review of the config, the claimed benefit was questioned; re-checking showed that the opt-out is needed in both designs, so the argument was invented.

### 2. A `test.fail()` bug test passed for the wrong reason
- **What the agent wrote:** for "an order can be placed with an empty cart" — click Checkout, then `expect(firstNameInput).toBeHidden()`, wrapped in `test.fail()`.
- **What was wrong:** the assertion ran before the navigation started, so it passed instantly on the cart page. The test would have stayed green even with the bug present — a race hidden behind the "known bug" marker.
- **How it was noticed:** Playwright reported `Expected to fail, but passed` on the first run. Rewritten to assert that the Checkout button is disabled without clicking it (`expect(checkoutButton).toBeDisabled()`), which has no race.

### 3. The "Name (A to Z)" sort test could never fail
- **What the agent wrote:** open the catalog, build the expected A→Z list, select "Name (A to Z)", compare the whole list.
- **What was wrong:** A→Z is the default order, so the list was already sorted before the selection — the test passed even if the selection did nothing. It was green on every run, so no run could reveal it.
- **How it was noticed:** a read-through of the specs during a review step. Fixed by starting each name sort from the opposite order and asserting the list is NOT yet in the expected order; a mutation (making the A→Z selection a no-op) now fails the test.

### 4. Applied the audit's `test.fail()` fix without checking that it worked
- **What the agent did:** followed the audit advice for UI bugs #1/#2 — add `expect(page control).toBeVisible()` before the bug assertion, so a broken page "can't" satisfy `test.fail()`.
- **What was wrong:** `test.fail()` was still called at the top of the test, and it accepts **any** failure — the new visibility check failing is just another expected failure. With the Checkout locator deliberately renamed, the bug test still reported **passed**. Both the auditor and the agent had reasoned about it instead of running it.
- **How it was noticed:** the fix was mutation-tested before it was reported (renamed locator → still green). Real fix: call `test.fail()` only **after** the preconditions, so a failure before that line is a real failure. Verified by mutations — renamed cart locator (bug #1), renamed checkout-form locator (#2), broken `/booking` path (#4, #6) — each now reports **failed**; with the code restored every bug test is "expected failure" again. The first version of this note claimed all six; a later audit pointed out that bugs #3/#5 were status-only and could not tell — they were tightened afterwards (known-status check before `test.fail()`).

### 5. The API flow was one chained test
- **What the agent wrote:** `booking-flow.spec.ts` — a single test with steps auth → create → read → update → delete → 404, each step using the id from the previous one. The test-case wording said "flow", and the agent took the wording literally.
- **What was wrong:** the steps were not isolated: an update failure hid whether delete works, a create failure failed everything after it, and no behaviour could be run or re-run on its own. The repo's own rule only said "no shared state *between* tests" — the coupling had just moved *inside* one test.
- **How it was noticed:** the review of the API spec — everything sat in one test. Fixed: a `createdBooking` fixture gives each test its own booking; the flow became five tests (auth token, create, PUT, PATCH, delete → 404) in `booking-crud.spec.ts`, and the 403 tests use the same fixture. Verified: each test passes alone, and the API project passes `--repeat-each=3 --fully-parallel --workers=4`. Rule added to `CLAUDE.md`: one test per behaviour, state from fixtures, no chained flow tests.

## Smaller catches
Not counted among the five, but part of the honest record:
- **`testIdAttribute` in a worker fixture.** The config's `testIdAttribute` applies only to test-scoped pages; the login fixture timed out looking for `data-testid`. `tsc` and ESLint passed — the first live run showed it. Fixed with `playwright.selectors.setTestIdAttribute()` in the fixture.
- **A promise about soft assertions.** The agent said soft assertions keep one failing step from hiding the next. Breaking "Add to cart" on purpose showed that a failing *action* still stops the test, so the "remove" step never ran. The cart test was split into "add" and "remove".
- **A misread API probe.** The first exploration of restful-booker returned "Bad credentials" and a 500 for valid requests; the cause was the agent's own shell script (zsh does not split an unquoted variable into separate headers). An empty booking id exposed it, and the probes were redone before anything was reported as a bug.
- **A wrong test count.** After the API flow was split, the agent reported 24 tests instead of 27; `--list` showed the real number, and README numbers are checked against it.
- **An overwritten, already reviewed file.** While trying the script's error paths, the agent ran the generator on a real case with `--force` to test a "missing .env" situation. The API case needs no `.env`, so the script went on, called the model and replaced a reviewed generated file with a different one; the original had been saved as `raw.spec.ts` and was restored. Error-path checks are now done with a stubbed `claude`.
- **A soft assertion that did not deliver.** In the rejected-logins test the error text was checked with `expect.soft` so that all three cases would be reported in one run. A simulated successful login of the locked-out user showed that the next, hard check (the Login button is still visible) stopped the test anyway, so the other two cases never ran. The `soft` was removed there rather than kept for show.
- **A paid command inside a check, twice.** Twice a verification one-liner contained `npm run generate:all` — with the new cases it would have run the model four times for money, in place of the person who wanted to run it. Both were stopped by the permission guard. Rule added to `CLAUDE.md`: commands that spend money or overwrite reviewed files run only on request, and checks around them use a stubbed `claude`.
- **zsh, three times.** An unquoted variable was not split into curl headers (the first API probe returned false "bugs"), a glob with no match (`*.bak`) cancelled a whole cleanup command, and `--include=*.ts` failed the same way. A short "shell notes" section in `CLAUDE.md` now records them.
- **A too-broad cleanup.** After a mutation experiment left a test booking on the shared sandbox, the agent first tried to delete everything with last name "Tester"; the permission guard blocked it. The record was inspected first and only that one booking was deleted.

## Fixes after an external review (2026-12-15)
A reviewer's notes were re-checked against the code (all seven points held), then fixed one step at a time.
- **Expected values.** Sorting and the cart/checkout tests take their expectations from known data in `test-data/products.ts`, not from the page; the catalog test pins it against the live page (a wrong known price turns the catalog, both price sorts and the summary red). The tax check no longer recomputes with the app's 8% (`TAX_RATE` and `orderTotals` removed): the summary is pinned to one recorded cart with literal item total, tax and total. Breaking a literal turns exactly that test red.
- **Rejections.** Bug 3 and bug 5 tests now look for the booking after the rejected create (unique name, positive control through `searchFindsNewBooking`); bug 3 asserts "nothing stored" before the marker because its report says so.
- **Preconditions.** The checkout form tests and the bug 2 test start with the Backpack in the cart and reach the form through the cart, like the report; the bug 2 test first submits an empty form as a control. The bug 1 test is outcome-based (`tryCheckout` clicks at the button's position + URL and title stay on the cart); with `test.fail()` removed it fails because the app opens `/checkout-step-one.html`.
- **One case, one explicit test.** First done as `for` loops that generated tests — the human pointed out that this still does not match the review (one code block, hidden scenario list). Rejected logins, required fields and the four sort orders are now written out as separate `test(...)` blocks (34 in total); breaking one login error turns one test red.
- **Docs.** `200` on create and `201` on delete are what `/apidoc` documents (read from `api_data.js`), so they left the defect list; "exactly two projects" is no longer presented as a quoted requirement; skill count, unused `InventoryPage.itemPrice` and the logout claim fixed.
- **Agent mistake worth keeping:** the first mutation run used `rg -E`, which means "encoding" in ripgrep, so it printed nothing and looked like a pass; caught because an empty result was not expected.
- **Compared with an independent fix.** The same seven points were given, without any of the above, to a fresh agent; a second agent judged both results blind. The final state takes from each: written-out expected lists and a literal-only summary (independent run), the "nothing stored" check placed before `test.fail()` with a positive control, the control in the bug 2 test and explicit tests instead of loops (this run), and drops the page-versus-page invariants test and the unrequested rewrites of the bug 4 test.

## A QA agent that was built, measured and removed (2026-12-28 to 2026-12-30)
A separate agent (four subagents, two skills, scripts that check their output), directed by the human and written mostly by Claude, took a requirement through analysis, testing by hand, writing a test and proving it. It was tried in this repository and never published here.
- **Compared with plain Claude Code** on another, larger project, with the expected answers written down before each run. Testing by hand: one draw and one loss, slower and more expensive both times. Proving that tests catch bugs: 6 of 6 for both, at a similar time and a slightly higher price. In testing by hand both sides had the same written product rules; in the proof, the same cases and tests.
- **Limits of the comparison:** one run per task and side, the expected answers were written by Claude, and in the lost one the model versions may have differed. The reports are private, so a reader cannot check these numbers.
- **The human's decision:** the extra machinery did not pay for itself, so it was removed.
- **What stayed here:** a human approves the cases (`qa-chain` skill), and a test is proved by breaking the feature (`pw-test-review` skill), partly as well as completely. The expected answers for 2 of the 6 tests had been checked only with a complete break and were incomplete: a partial one (an extra row, a list only partly restored) showed the gap.

### First trial of the `qa-chain` skill (2026-12-30)
The skill was written first and tried the same day on a requirement with deliberate gaps ("Removing should work correctly everywhere", "The cart is cleared when the user logs out"). For the trial, Claude answered at the stops instead of the human.
- **Worked:** the gaps became questions, and the manual check found that the cart survives a logout (8 of 8), now bug 7 in the README.
- **Did not work:** the generator call ended with an error and no test, so the bug 7 test was written by hand. It was then proved: red without the marker, "expected to fail, but passed" with the bug simulated as fixed.
- **Found by a review of the skill:** no path for a test that is red because of a confirmed bug, and drafted cases the generator would have misread ("Source: …" taken as an expected result). Both are fixed; the parser now refuses such a case, and `--check` shows how a case is read.

**Second run, the same day,** on one line of that requirement, with the human answering at every stop: it went from the requirement to a generated and proven test, now in the main suite. The record is in [docs/qa-chain/example-run.md](docs/qa-chain/example-run.md).
