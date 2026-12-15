# Playwright + TypeScript QA automation showcase

A QA automation portfolio project: UI tests for [saucedemo.com](https://www.saucedemo.com), API tests for [restful-booker](https://restful-booker.herokuapp.com/apidoc), CI, bug reports and a test-case → test generator, written in pair with an AI agent.

Playwright Test + TypeScript (strict). 34 tests: 20 UI against [saucedemo.com](https://www.saucedemo.com) and 14 API against [restful-booker](https://restful-booker.herokuapp.com/apidoc). Six of them are known-bug tests marked `test.fail()` — see [Known bugs](#known-bugs).

How the work was done with an AI agent (agent rules, key prompts, where the agent was wrong and how that was caught): [CLAUDE.md](CLAUDE.md) and [AI_WORKLOG.md](AI_WORKLOG.md).

## Quick start

Step by step, from an empty machine:

1. **Install the tools** (once): [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/) **20.19 or newer** (ESLint 10 needs it). Check with `node -v` and `git --version`.
2. **Clone the repository** and go into it:
   ```bash
   git clone <repo-url>
   cd playwright-ts-qa-showcase
   ```
3. **Install the dependencies** (exactly the versions in `package-lock.json`):
   ```bash
   npm ci
   ```
4. **Create your `.env`** from the template. It holds the URLs and the public demo credentials of both sites; the real `.env` is gitignored:
   ```bash
   cp .env.example .env        # Windows (cmd): copy .env.example .env
   ```
5. **Install the browser** Playwright drives (Chromium only):
   ```bash
   npx playwright install chromium     # on Linux add --with-deps
   ```
6. **Run all the tests** (UI and API, usually under 30 seconds):
   ```bash
   npm test
   ```
   A healthy run ends with `34 passed`. The six known-bug tests show as ✘ in the list but are counted as passed (see [Known bugs](#known-bugs)).
7. **Open the HTML report** of that run:
   ```bash
   npm run report
   ```

Other commands:

| Command | What it does |
|---|---|
| `npm run test:ui` / `npm run test:api` | only one of the two projects |
| `npx playwright test -g "PUT replaces"` | one test, found by part of its title |
| `npm run typecheck` / `npm run lint` | TypeScript check / ESLint |
| `npm run test:generated` | bonus: run the generated drafts (own config, not part of CI) |

The bonus generator needs the `claude` CLI and Node 22.18+; see [`generator/README.md`](generator/README.md). The `.env` file is loaded with Node's built-in `process.loadEnvFile`, no extra dependency.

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

`fixtures/BookingApi.ts` is the API counterpart of a Page Object: a thin adapter over Playwright's `APIRequestContext` that speaks in booking operations (`create`, `update`, `search`, `delete`…) and hides the routes, the `Cookie: token=…` header and the cleanup bookkeeping. It holds no assertions; the tests make them. It sits in `fixtures/` because the project layout has no separate folder for it.

## What is covered

**UI — 20 tests** (SauceDemo)
- *Positive (11 — the 5–7 core scenarios, split so one failing step cannot hide another: one test per sort direction, cart add and remove, checkout summary and confirmation, plus logout):* login; catalog (exact names, prices, Add to cart buttons); sorting by name and by price in both directions, comparing the **whole** list with the known order; cart add (the price shown in the catalog, quantity 1) and remove; the order summary of one recorded cart (item prices, item total, tax, total); the order confirmation; logout.
- *Negative / boundary (7, one test per case):* rejected credentials (locked-out user, wrong password, empty username) with exact errors; opening the catalog without a session; each empty required checkout field (with a product in the cart, like the bug 2 report).
- *Known bugs, `test.fail()` (2):* [bug 1](#bug-1), [bug 2](#bug-2).

**API — 14 tests** (Restful-Booker)
- *Positive (5):* auth token, create, PUT, PATCH, delete → 404.
- *Negative (5):* PUT / DELETE without a token and with an invalid token → 403, booking unchanged (4 cases); GET of a non-existent id → 404.
- *Known bugs, `test.fail()` (4):* [bug 3](#bug-3), [bug 4](#bug-4), [bug 5](#bug-5), [bug 6](#bug-6).

**The API flow** (auth → create → update → delete → check it is gone) is covered by independent tests, one per step, instead of one chained test: each gets its own booking from the `createdBooking` fixture, so a failing step cannot hide the others and any test runs alone, in any order, in parallel.

| Flow step | Test |
|---|---|
| auth | `Auth: valid credentials return a token` |
| create | `Booking: create returns an id and the booking is stored as sent` |
| update | `Booking: PUT replaces every field` / `Booking: PATCH changes only the given field` |
| delete, then "it is gone" | `Booking: a deleted booking is no longer found` (201 → 404) |

## Design decisions

- **Login:** a worker-scoped fixture logs in once per worker and provides `storageState`; tests start logged in. To keep the config to the two test projects (`ui`, `api`) — a choice of this repository — login lives in the fixture instead of a third `setup` project. The login tests start logged out with `test.use(loggedOut)`; the logout test starts *with* the session on purpose, because it ends it.
- **Expected values come from known data:** product names, prices and the four sort orders (written out, not derived) live in `test-data/products.ts`; the cart and checkout tests name their products (`products.backpack`, …) instead of reading them from the page. The catalog test pins that data against the live page, so a changed catalog fails there first and the other tests follow.
- **Isolation:** every test gets its own data from fixtures and passes alone, in any order, in parallel. The cart for checkout/remove tests is prepared by the `seedCart` fixture (SauceDemo keeps the cart in `localStorage`), so they don't depend on "Add to cart" working. API bookings are created per test and deleted in fixture teardown (a failed cleanup shows up as a `cleanup` annotation).
- **Assertions:** web-first only, no `waitForTimeout`. `expect.soft` for value checks nothing later depends on (the summary amounts), hard `expect` for state the flow builds on. Every sort test compares the whole list with the known order and first proves the list is *not yet* in the target order, so a selection that does nothing fails. Two products share a price, so price sorts compare prices, not names. Each login, required-field and sort case is its own explicit test, so one failure never hides another.
- **`test.fail()`** is called only *after* the preconditions (page rendered, request answered with one of the known statuses), so a broken page or a sandbox outage fails for real instead of counting as the known bug.
- **Tax:** the app documents no rule, so the tests do not recompute it. One recorded cart (Backpack + Bike Light) is pinned to its literal item total and tax from the evidence table in [AI_WORKLOG.md](AI_WORKLOG.md) and to the total read live on 2026-12-15 (`observedCart` in `test-data/checkout.ts`). A wrong rate on any other cart is not caught.
- **Status codes:** `POST /booking` answers `200` and `DELETE` answers `201 Created` — both exactly as [`/apidoc`](https://restful-booker.herokuapp.com/apidoc/index.html) documents them (`CreateBooking` → `HTTP/1.1 200 OK`, `DeleteBooking` → `HTTP/1.1 201 Created`, checked 2026-12-15), so the tests assert them as documented and they are not listed as defects.
- **Oracles:** every expected value has a source — the API docs or a value read from the live app on a recorded date — and none is derived from the page under test or computed with the app's own formula.

## Deliberately not covered

**UI**
- *Browsers and devices:* Chromium only; this project aims at functional coverage, not a browser matrix.
- *Other accounts* (`problem_user`, `performance_glitch_user`, `error_user`, `visual_user`), visual comparison, accessibility and performance: outside the scope of this project (login, catalog, sorting, cart, checkout).
- *Menu and secondary controls:* "Reset App State" (exercised only by a bonus example, outside the main suite and CI), "About", "Dynamic Catalog" (link `#`), "Cancel" and "Continue Shopping" buttons, "Generate PDF order", product detail pages, social links. They don't carry the five flows this project covers.
- *Cart edge cases:* removing an item straight from the catalog grid (removal is covered in the cart), cart contents after logging out and in again.
- *Checkout field limits and formats* (very long text, special characters, postal code format): the app documents no rules, so there is no source of truth to assert against.
- *Tax rule beyond the recorded cart* (see Design decisions): the app documents none, so only that one cart is asserted.

**API**
- *Token lifetime / expiry:* the docs state none, and waiting for an expiry would make the suite slow and flaky on a shared sandbox.
- *Field validation of `PUT` and `PATCH`* and *concurrent changes* to one booking: the API validates almost nothing on create (see the bugs below), so these would repeat the same finding rather than add a new one.
- *`GET /booking` filtering and pagination* (filtering by name is exercised only by a bonus example, outside the main suite and CI), XML responses (`Accept: application/xml` works), `GET /ping`, load testing.
- *The validation gaps listed under "Found but not automated":* one more `test.fail()` each would only repeat the "no input validation" finding.

## Known bugs

Each bug has a test marked `test.fail()` and a `// Bug: README.md#bug-N` comment in the code. A `test.fail()` test is reported as passed while the bug exists and turns red when it is fixed — remove the marker then. Every report below was reproduced on the live sites on 2026-12-02; texts and status codes are quoted as observed. Report format: preconditions (state that already exists), numbered steps (every action), **Actual** before **Expected**, then the test that covers it.

<a id="bug-1"></a>
### Bug 1. [Web / Cart → Checkout] An order can be placed with an empty cart

**Preconditions:** a fresh session logged in as `standard_user`; the cart is empty (no badge on the cart icon).

**Steps**
1. Click the cart icon in the header (`/cart.html`).
2. Look at the "Checkout" button.
3. Click "Checkout".
4. Enter First Name `Auto`, Last Name `Tester`, Zip/Postal Code `01001` and click "Continue".
5. On "Checkout: Overview" click "Finish".

**Actual result:**
- Step 2: the cart lists 0 items and "Checkout" is **enabled**.
- Step 4: the overview opens with no items and shows `Item total: $0` (no cents, while every other amount is written `$X.XX`), `Tax: $0.00`, `Total: $0.00`.
- Step 5: the app opens `/checkout-complete.html` with **"Thank you for your order!"**.

**Expected result:** an empty cart cannot be checked out — "Checkout" is disabled, or the user is told the cart is empty — and no order confirmation is shown.

Test: `Cart: an empty cart cannot proceed to checkout` — outcome-based: it clicks where Checkout is (even if the button is disabled) and expects to stay on `/cart.html`, so a disabled button and a "cart is empty" message both count as fixed.

<a id="bug-2"></a>
### Bug 2. [Web / Checkout: Your Information] Fields holding only spaces are accepted

**Preconditions:** logged in as `standard_user`; the Sauce Labs Backpack is in the cart.

**Steps**
1. Click the cart icon, then "Checkout".
2. Type a single space into First Name, Last Name and Zip/Postal Code.
3. Click "Continue".

**Actual result:** the app moves on to `/checkout-step-two.html` ("Checkout: Overview"); no error is shown.

**Expected result:** the same validation as for empty fields. For reference, with the three fields truly empty the app stays on `/checkout-step-one.html` and shows `Error: First Name is required`.

Test: `Checkout: Continue is rejected when every field holds only spaces`.

<a id="bug-3"></a>
### Bug 3. [API / POST /booking] A request without a required field returns 500

**Preconditions:** none (creating a booking needs no token).

**Steps**
1. Send the request below (`firstname` is omitted; an empty body `{}` behaves the same):
   ```bash
   curl -i -X POST https://restful-booker.herokuapp.com/booking \
     -H 'Content-Type: application/json' -H 'Accept: application/json' \
     -d '{"lastname":"Tester","totalprice":111,"depositpaid":true,"bookingdates":{"checkin":"2027-01-01","checkout":"2027-01-05"}}'
   ```

**Actual result:** `HTTP 500`, `content-type: text/plain`, body `Internal Server Error`. No booking is created.

**Expected result:** `400 Bad Request` with a message naming the missing field. The API already answers 400 for a malformed JSON body and for a `PUT` with missing fields, so a validation error is its own convention.

Test: `Booking: create without a required field is rejected with 400 and stores nothing`.

<a id="bug-4"></a>
### Bug 4. [API / POST /booking] A decimal `totalprice` is silently truncated

**Preconditions:** none.

**Steps**
1. Create a booking whose `totalprice` has cents:
   ```bash
   curl -i -X POST https://restful-booker.herokuapp.com/booking \
     -H 'Content-Type: application/json' -H 'Accept: application/json' \
     -d '{"firstname":"Auto","lastname":"Tester","totalprice":10.75,"depositpaid":true,"bookingdates":{"checkin":"2027-01-01","checkout":"2027-01-05"}}'
   ```
2. Read it back: `curl https://restful-booker.herokuapp.com/booking/<bookingid from step 1>`.

**Actual result:** step 1 answers `200` with `"totalprice":10`; step 2 returns `"totalprice":10` too. The 0.75 is lost without any error — for a price field that is silent data loss.

**Expected result:** `10.75` is stored as sent, or the request is rejected with `400` if decimal prices are not supported.

Test: `Booking: a decimal total price is stored as sent`. (The booking created by a reproduction can be removed with `DELETE /booking/{id}` and a token; the test cleans up after itself.)

<a id="bug-5"></a>
### Bug 5. [API / POST /booking] An invalid date is accepted and stored as garbage

**Preconditions:** none.

**Steps**
1. Create a booking with an invalid check-in date:
   ```bash
   curl -i -X POST https://restful-booker.herokuapp.com/booking \
     -H 'Content-Type: application/json' -H 'Accept: application/json' \
     -d '{"firstname":"Auto","lastname":"Tester","totalprice":1,"depositpaid":true,"bookingdates":{"checkin":"not-a-date","checkout":"2027-01-05"}}'
   ```

**Actual result:** `200`; the response shows `"checkin":"0NaN-aN-aN"` — the value a JavaScript date parse of the text produces — and the booking is stored with it.

**Expected result:** `400 Bad Request` naming the invalid date.

Test: `Booking: create with an invalid check-in date is rejected with 400 and stores nothing`.

<a id="bug-6"></a>
### Bug 6. [API / POST /booking] A request answered with 418 still creates the booking

**Preconditions:** none; pick a unique first name, for example `AutoTeapot123`.

**Steps**
1. Send a create request with `Accept: text/plain`:
   ```bash
   curl -i -X POST https://restful-booker.herokuapp.com/booking \
     -H 'Content-Type: application/json' -H 'Accept: text/plain' \
     -d '{"firstname":"AutoTeapot123","lastname":"Tester","totalprice":1,"depositpaid":true,"bookingdates":{"checkin":"2027-01-01","checkout":"2027-01-05"}}'
   ```
2. Search for it: `curl -H 'Accept: application/json' 'https://restful-booker.herokuapp.com/booking?firstname=AutoTeapot123&lastname=Tester'`.

**Actual result:** step 1 answers `HTTP 418` with body `I'm a Teapot` — the request looks rejected. Step 2 returns `[{"bookingid":825}]`: **the booking was created**.

**Expected result:** a request answered with an error creates nothing (or the request is accepted). As it is, a client that retries after the error produces duplicate bookings.

Test: `Booking: a create rejected with 418 leaves no booking behind`.

Bugs 3 and 5 accept only the two known answers (500/400 and 200/400) before `test.fail()`, so any other status (e.g. a sandbox outage) fails for real. Both also look the booking up by a unique name after the request, with a control booking proving that the search finds what was created: bug 3 asserts before the marker that nothing was stored (as the report says), bug 5 expects nothing stored once fixed.

### Found but not automated

- `POST /auth` with a wrong password answers `200` and `{"reason":"Bad credentials"}`, not `401`.
- `PUT` / `DELETE` of an already deleted booking answer `405`, not `404`.
- `totalprice: "abc"` → `200`, stored as `null`; a negative price and a check-out date before the check-in date are accepted.

## Bonus: test case → Playwright test

`generator/generate-test.mts` turns a plain-text test case (type, title, steps, expected result) into a Playwright spec, using Claude Code in headless mode (`claude -p`, no tools, structured output). Run it with `npm run generate -- generator/test-cases/<case>.md`, or `npm run generate:all` for every case that has no output yet (existing outputs are skipped, a broken case does not stop the rest, and a summary table is printed). Needs the `claude` CLI and Node 22.18+ (tried on Node 26). A short how-to (case format, outputs, what to do with each result) is in [`generator/README.md`](generator/README.md).

Stages: **parse** the case (refuses missing fields and visual judgements, warns on vague expectations) → **ground** UI locators by reading the live page's `data-test` elements → **ask the model** with the repository's real Page Objects, fixtures, test-data and rules in the prompt → **guards** (no weak matchers, `test.skip/fail`, raw locators, hardcoded URLs) → **`tsc`, `eslint`, run** → at most **one repair round**, rejected if it drops an assertion or a test (counted) or breaks a guard. Keeping the *expected values* intact is asked of the model — which then reports `expectation_conflict` — but is not enforced by code. For every case the script creates its own folder `generator/examples/<case>/` with a copy of the case (`testcase.md`), the untouched first model answer (`raw.spec.ts`) and a report of the run (`run.md`: result, checks, cost, repair rounds, assumptions, missing Page Object members); what was fixed by hand goes into `notes.md` and `manual-changes.diff`, written by a person. The test itself goes to `generator/generated/` and runs with its own config, so the main suite stays at two projects and 34 tests; **CI does not run the generated tests** — run them with `npm run test:generated` (CI still type-checks and lints the folder, so fix or delete a draft that stopped at "blocked" before pushing). If the model reports that the app contradicts the expected result, the run stops there without a repair round (any `tsc`/`eslint` failure at that moment is reported, not repaired). With `--force` the previous file is kept next to the new one as `*.bak`; `--repair N` must be a whole number.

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

[CLAUDE.md](CLAUDE.md) holds the working agreement (the agent proposes, the human reviews each step), code rules and testing practice. `.claude/` adds path-scoped rules (selectors, clean code, data consistency, bug reports, oracles, negative tests, docs-match-code), the skills `bug-hunting` and `pw-test-review`, an independent `task-auditor` agent and a hook that lints every file the agent edits. Prompts, agent mistakes and what the reviews caught: [AI_WORKLOG.md](AI_WORKLOG.md).

## Limitations

- The SauceDemo session cookie lives 10 minutes; the login state is rebuilt on every run, so only a run longer than that would hit it.
- Traces and the HTML report in CI contain the `/auth` request body and the token cookie. Harmless for the public demo values; with real secrets, limit traces or do not upload the artifacts.
- Both sites are public and shared: occasional slowness or resets are possible, which is why CI retries twice.
