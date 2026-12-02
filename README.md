# Playwright + TypeScript QA automation showcase

Built as a QA automation test task: UI tests for [saucedemo.com](https://www.saucedemo.com), API tests for [restful-booker](https://restful-booker.herokuapp.com/apidoc), CI, bug reports and a test-case → test generator, written in pair with an AI agent.

Playwright Test + TypeScript (strict). 28 tests: 14 UI against [saucedemo.com](https://www.saucedemo.com) and 14 API against [restful-booker](https://restful-booker.herokuapp.com/apidoc). Six of them are known-bug tests marked `test.fail()` — see [Known bugs](#known-bugs).

How the work was done with an AI agent (agent rules, key prompts, where the agent was wrong and how that was caught): [CLAUDE.md](CLAUDE.md) and [AI_WORKLOG.md](AI_WORKLOG.md).

## Quick start

Requires Node ≥ 20.19 (ESLint 10 needs it; the bonus generator needs 22.18+; the `.env` file is loaded with Node's built-in `process.loadEnvFile`, no extra dependency).

```bash
npm ci
cp .env.example .env            # public demo credentials of both sites
npx playwright install chromium

npm test                        # both projects (ui + api)
npm run test:ui
npm run test:api
npm run test:generated          # bonus: the generated drafts (own config, not part of CI)
npm run report                  # open the last HTML report
npm run typecheck && npm run lint
```

Run one test: `npx playwright test -g "PUT replaces"`.

## Configuration

URLs and credentials are read only from `.env`. `.env` is gitignored; only the template `.env.example` is committed (its values are the public demo credentials of both sites). Nothing is hardcoded and there are no fallback values: a missing variable fails immediately with `Missing env var <NAME> — copy .env.example to .env`.

| Variable | Used for |
|---|---|
| `UI_BASE_URL`, `API_BASE_URL` | the two sites under test |
| `SAUCE_USERNAME`, `SAUCE_LOCKED_OUT_USERNAME`, `SAUCE_PASSWORD` | SauceDemo accounts |
| `BOOKER_USERNAME`, `BOOKER_PASSWORD` | Restful-Booker admin (token for update/delete) |

Deliberately invalid inputs of negative tests (wrong password, empty username) are test data and stay in `test-data/`.

## Project layout

```
playwright.config.ts   two projects: ui (Chromium, testIdAttribute 'data-test') and api
pages/                 Page Objects (+ components/HeaderComponent)
fixtures/              ui.ts (login once per worker → storageState, page objects, seedCart),
                       api.ts (token, bookingApi, createdBooking), BookingApi.ts (API client)
test-data/             users, routes, products, checkout customer, money helpers, messages, bookings, env
tests/ui/  tests/api/  specs
.github/workflows/     CI
.claude/               instructions for the AI agent (see below)
generator/             bonus: test case → Playwright test (see "Bonus")
```

`fixtures/BookingApi.ts` is the API counterpart of a Page Object: a thin adapter over Playwright's `APIRequestContext` that speaks in booking operations (`create`, `update`, `search`, `delete`…) and hides the routes, the `Cookie: token=…` header and the cleanup bookkeeping. It holds no assertions; the tests make them. It sits in `fixtures/` because the brief's layout has no separate folder for it.

## What is covered

**UI — 14 tests** (SauceDemo)
- *Positive (9 — the brief's 5–7 core scenarios, with the cart split into add and remove and the checkout into summary and confirmation, so one failing step cannot hide another, plus logout):* login; catalog (exact names, prices, Add to cart buttons); sorting by name and by price, comparing the **whole** list; cart add (the price shown in the catalog, quantity 1) and remove; the order summary (per-item prices, item total, tax, total) and the order confirmation; logout.
- *Negative / boundary (3):* rejected credentials (locked-out user, wrong password, empty username) with exact errors; opening the catalog without a session; each empty required checkout field.
- *Known bugs, `test.fail()` (2):* [bug 1](#bug-1), [bug 2](#bug-2).

**API — 14 tests** (Restful-Booker)
- *Positive (5):* auth token, create, PUT, PATCH, delete → 404.
- *Negative (5):* PUT / DELETE without a token and with an invalid token → 403, booking unchanged (4 cases); GET of a non-existent id → 404.
- *Known bugs, `test.fail()` (4):* [bug 3](#bug-3), [bug 4](#bug-4), [bug 5](#bug-5), [bug 6](#bug-6).

**The brief's API flow** (auth → create → update → delete → check it is gone) is covered by independent tests, one per step, instead of one chained test: each gets its own booking from the `createdBooking` fixture, so a failing step cannot hide the others and any test runs alone, in any order, in parallel.

| Flow step | Test |
|---|---|
| auth | `Auth: valid credentials return a token` |
| create | `Booking: create returns an id and the booking is stored as sent` |
| update | `Booking: PUT replaces every field` / `Booking: PATCH changes only the given field` |
| delete, then "it is gone" | `Booking: a deleted booking is no longer found` (201 → 404) |

## Design decisions

- **Login:** a worker-scoped fixture logs in once per worker and provides `storageState`; tests start logged in. There is no `setup` project because the brief asks for exactly two projects. Login/logout tests opt out with `test.use(loggedOut)`.
- **Products come from the page:** tests that need "some product" (cart, checkout, sorting) read it from the catalog (`inventoryPage.firstProducts(n)`) instead of naming one, so they survive a changed assortment; only the catalog test lists products (from `test-data/products.ts`).
- **Isolation:** every test gets its own data from fixtures and passes alone, in any order, in parallel. The cart for checkout/remove tests is prepared by the `seedCart` fixture (SauceDemo keeps the cart in `localStorage`), so they don't depend on "Add to cart" working. API bookings are created per test and deleted in fixture teardown (a failed cleanup shows up as a `cleanup` annotation).
- **Assertions:** web-first only, no `waitForTimeout`. `expect.soft` for value checks nothing later depends on (prices, totals, sort results), hard `expect` for state the flow builds on. Sorting asserts the whole list against the page's own list read before the change (sorted in the test), so it works for any products, and first proves the list is *not yet* in the target order, so a selection that does nothing fails. Two products share a price, so price sorts compare prices, not names.
- **`test.fail()`** is called only *after* the preconditions (page rendered, request answered with one of the known statuses), so a broken page or a sandbox outage fails for real instead of counting as the known bug.
- **Tax:** the app documents no rule. The checkout test takes two products from the page, adds up their displayed prices and expects the tax to be 8% of that, rounded to the nearest cent — the rule observed on 9 carts (evidence table in [AI_WORKLOG.md](AI_WORKLOG.md)), kept as one constant in `test-data/checkout.ts`. Products are not fixed, so there is no per-cart literal; with other prices the check tells rounding from truncation only when the raw tax has a fraction of a cent.

## Deliberately not covered

**UI**
- *Browsers and devices:* Chromium only; the brief asks for functional coverage, not a browser matrix.
- *Other accounts* (`problem_user`, `performance_glitch_user`, `error_user`, `visual_user`), visual comparison, accessibility and performance: outside the brief's list (login, catalog, sorting, cart, checkout).
- *Menu and secondary controls:* "Reset App State" (exercised only by a bonus example, outside the main suite and CI), "About", "Dynamic Catalog" (link `#`), "Cancel" and "Continue Shopping" buttons, "Generate PDF order", product detail pages, social links. They don't carry the five flows the brief names.
- *Cart edge cases:* removing an item straight from the catalog grid (removal is covered in the cart), cart contents after logging out and in again.
- *Checkout field limits and formats* (very long text, special characters, postal code format): the app documents no rules, so there is no source of truth to assert against.
- *Exact tax rule* beyond the observed 8% (see Design decisions): same reason.

**API**
- *Token lifetime / expiry:* the docs state none, and waiting for an expiry would make the suite slow and flaky on a shared sandbox.
- *Field validation of `PUT` and `PATCH`* and *concurrent changes* to one booking: the API validates almost nothing on create (see the bugs below), so these would repeat the same finding rather than add a new one.
- *`GET /booking` filtering and pagination* (filtering by name is exercised only by a bonus example, outside the main suite and CI), XML responses (`Accept: application/xml` works), `GET /ping`, load testing.
- *The validation gaps listed under "Found but not automated":* one more `test.fail()` each would only repeat the "no input validation" finding.

## Known bugs

Each bug has a test marked `test.fail()` and a `// Bug: README.md#bug-N` comment in the code. A `test.fail()` test is reported as passed while the bug exists and turns red when it is fixed — remove the marker then.

<a id="bug-1"></a>
### Bug 1. [Web / Cart] Checkout is allowed with an empty cart

**Steps**
1. Log in as `standard_user`.
2. Open `/cart.html` without adding any product.
3. Click Checkout, fill in the form, click Continue, then Finish.

**Actual result:** the Checkout button is enabled and the order completes: the overview shows "Item total: $0" (without cents, unlike every other amount) and "Total: $0.00", then "Thank you for your order!".

**Expected result:** an empty cart cannot be checked out (button disabled or a message).

Test: `Cart: Checkout button is disabled when the cart is empty` — it covers only the "disabled button" fix; if the bug is fixed another way, revisit the marker.

<a id="bug-2"></a>
### Bug 2. [Web / Checkout: Your Information] Fields holding only spaces are accepted

**Steps**
1. Log in as `standard_user`, add any product, open Checkout.
2. Type one space in First Name, Last Name and Zip/Postal Code.
3. Click Continue.

**Actual result:** the user moves on to "Checkout: Overview".

**Expected result:** the same "… is required" errors as for empty fields.

Test: `Checkout: Continue is rejected when every field holds only spaces`.

<a id="bug-3"></a>
### Bug 3. [API / POST /booking] A request without a required field returns 500

**Steps**
1. Send `POST /booking` with a valid body but without `firstname` (an empty `{}` gives the same).

**Actual result:** `500 Internal Server Error`; no booking is stored.

**Expected result:** `400 Bad Request` with a validation message.

<a id="bug-4"></a>
### Bug 4. [API / POST /booking] A decimal `totalprice` is silently truncated

**Steps**
1. Send `POST /booking` with `totalprice: 10.75`.
2. Send `GET /booking/{bookingid}`.

**Actual result:** `200`; both the create response and the `GET` return `totalprice: 10` — the 0.75 is lost.

**Expected result:** `10.75` stored as sent, or `400` if decimals are not supported.

<a id="bug-5"></a>
### Bug 5. [API / POST /booking] An invalid date is accepted and stored as garbage

**Steps**
1. Send `POST /booking` with `bookingdates.checkin: "not-a-date"`.

**Actual result:** `200`; the stored value is `"0NaN-aN-aN"`.

**Expected result:** `400 Bad Request`.

<a id="bug-6"></a>
### Bug 6. [API / POST /booking] A request answered with 418 still creates the booking

**Steps**
1. Send `POST /booking` with a valid body and a unique `firstname`, header `Accept: text/plain`.
2. Send `GET /booking?firstname=<that name>`.

**Actual result:** the response is `418 I'm a Teapot`, yet the search returns the new booking.

**Expected result:** a rejected request leaves no booking (a client that retries after the error creates duplicates).

Bugs 3 and 5 are asserted on the status alone: their tests accept only the two known answers (500/400 and 200/400) before `test.fail()`, so any other status (e.g. a sandbox outage) fails for real.

### Found but not automated

- `POST /auth` with a wrong password answers `200` and `{"reason":"Bad credentials"}`, not `401`.
- `POST /booking` answers `200` (not `201`) and `DELETE` answers `201 Created`; both are asserted as observed.
- `PUT` / `DELETE` of an already deleted booking answer `405`, not `404`.
- `totalprice: "abc"` → `200`, stored as `null`; a negative price and a check-out date before the check-in date are accepted.

## Bonus: test case → Playwright test

`generator/generate-test.mts` turns a plain-text test case (type, title, steps, expected result) into a Playwright spec, using Claude Code in headless mode (`claude -p`, no tools, structured output). Run it with `npm run generate -- generator/test-cases/<case>.md`, or `npm run generate:all` for every case that has no output yet (existing outputs are skipped, a broken case does not stop the rest, and a summary table is printed). Needs the `claude` CLI and Node 22.18+ (tried on Node 26). A short how-to (case format, outputs, what to do with each result) is in [`generator/README.md`](generator/README.md).

Stages: **parse** the case (refuses missing fields and visual judgements, warns on vague expectations) → **ground** UI locators by reading the live page's `data-test` elements → **ask the model** with the repository's real Page Objects, fixtures, test-data and rules in the prompt → **guards** (no weak matchers, `test.skip/fail`, raw locators, hardcoded URLs) → **`tsc`, `eslint`, run** → at most **one repair round**, rejected if it drops an assertion or a test (counted) or breaks a guard. Keeping the *expected values* intact is asked of the model — which then reports `expectation_conflict` — but is not enforced by code. For every case the script creates its own folder `generator/examples/<case>/` with a copy of the case (`testcase.md`), the untouched first model answer (`raw.spec.ts`) and a report of the run (`run.md`: result, checks, cost, repair rounds, assumptions, missing Page Object members); what was fixed by hand goes into `notes.md` and `manual-changes.diff`, written by a person. The test itself goes to `generator/generated/` and runs with its own config, so the main suite stays at two projects and 28 tests; **CI does not run the generated tests** — run them with `npm run test:generated` (CI still type-checks and lints the folder, so fix or delete a draft that stopped at "blocked" before pushing). If the model reports that the app contradicts the expected result, the run stops there without a repair round (any `tsc`/`eslint` failure at that moment is reported, not repaired). With `--force` the previous file is kept next to the new one as `*.bak`; `--repair N` must be a whole number.

Four cases were run for real (inputs, raw model output, run reports, hand-written notes and diffs are in [`generator/examples/`](generator/examples)); three of them twice, because the case wording was improved after the first run:

| Case | Run 1 | Run 2 (case rewritten with explicit steps) | Done by hand |
|---|---|---|---|
| [Login with an empty password](generator/examples/empty-password/notes.md) | passed first time | passed first time | nothing |
| [Search bookings by name](generator/examples/booking-search/notes.md) (API) | **blocked** — needs `BookingApi.search()` | passed (the method now existed) | between the runs: added the method (5-line diff); the spec was never edited |
| [Reset App State empties the cart](generator/examples/reset-app-state/notes.md) | **blocked** — needs three header members; cart set up through `seedCart` | passed; the model now clicks "Add to cart" because the steps say so | between the runs: added the members (11-line diff); the spec was never edited |
| [The cart survives a page reload](generator/examples/cart-survives-reload/notes.md) | — | passed first time | nothing |

Two things worth taking from this: the model follows the steps it is given (an implied set-up made it choose a shortcut; explicit steps made it exercise the real flow), and a missing Page Object member shows up as "blocked" with the exact member requested instead of an invented locator. The latest version of each test was also broken on purpose (empty password accepted, search looking for another name, reset doing nothing, cart wiped before the reload) and failed as it should. A further run ([a case whose expected text contradicts the app](generator/examples/wrong-expectation/notes.md); its input lives only in that folder on purpose, so `generate:all` does not pick it up) shows the guard doing its job: the model flagged the conflict, the test failed with the real message, and no repair round tried to bend the expectation.

The repair round did not trigger in any real run (every run passed first time, stopped at "blocked", or stopped on a conflicting expectation), so its control flow — accepted repair, repair rejected for dropping an assertion or repeating a violation, `--repair 0` — was checked with a stubbed `claude` CLI.

What it does not do: it does not decide whether a generated test is *worth* having — a human reviews every file; it cannot see states the live-element list does not cover (a message that appears only after an action); and the same case does not always produce the same file. It was designed after reading how others do it — the official [Playwright test agents](https://playwright.dev/docs/test-agents) (planner / generator / healer), Microsoft's [manual-to-automated write-up](https://devblogs.microsoft.com/devops/from-manual-testing-to-ai-generated-automation-our-azure-devops-mcp-playwright-success-story/) and a [study of autonomous test repair](https://arxiv.org/abs/2605.01471) that counted invented selectors and Page Object methods in about one report in eight (mismatched method contracts were more common still) and documented a weakened assertion and a deleted test — which is why this pipeline bounds repairs, checks assertion counts and lists missing Page Object members instead of inventing them. The official agents are the heavier alternative: they drive a real browser through MCP and write into `tests/`; this one is a plain command that fits a CI step and knows this repository's rules.

## CI

`.github/workflows/tests.yml` runs on every push (and manually via `workflow_dispatch`): `npm ci` → type check → lint → install Chromium → `npx playwright test` (both projects) → upload artifacts. The HTML report (`playwright-report`, 14 days) is uploaded on every run, traces of failed tests (`test-results`, 7 days) only on failure. In CI tests are retried twice and `test.only` fails the run.

The "Create .env" step copies `.env.example` and overrides any variable that is set as a repository secret, so a fork without secrets still runs on the public demo values.

## Working with the AI agent

[CLAUDE.md](CLAUDE.md) holds the working agreement (the agent proposes, the human reviews each step), code rules and testing practice. `.claude/` adds path-scoped rules (selectors, clean code, data consistency, bug reports), the skills `bug-hunting` and `pw-test-review`, an independent `task-auditor` agent and a hook that lints every file the agent edits. Prompts, agent mistakes and what the reviews caught: [AI_WORKLOG.md](AI_WORKLOG.md).

## Limitations

- The SauceDemo session cookie lives 10 minutes; the login state is rebuilt on every run, so only a run longer than that would hit it.
- Traces and the HTML report in CI contain the `/auth` request body and the token cookie. Harmless for the public demo values; with real secrets, limit traces or do not upload the artifacts.
- Both sites are public and shared: occasional slowness or resets are possible, which is why CI retries twice.
