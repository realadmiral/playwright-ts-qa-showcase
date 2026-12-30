# Playwright + TypeScript QA automation showcase

[![tests](https://github.com/realadmiral/playwright-ts-qa-showcase/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/realadmiral/playwright-ts-qa-showcase/actions/workflows/tests.yml)

UI and API tests with CI and bug reports, plus a generator that turns a written test case into a Playwright test with Claude Code. Written in pair with an AI agent.

## In two minutes

| Look at | Why |
|---|---|
| [`tests/ui/cart.spec.ts`](tests/ui/cart.spec.ts), [`tests/api/booking-crud.spec.ts`](tests/api/booking-crud.spec.ts) | what the tests look like: Page Objects, fixtures, one behaviour per test |
| [Bug 6](#bug-6) | a bug report with its test: a request answered with an error still creates the booking |
| [From a test case to a proven test](#from-a-test-case-to-a-proven-test) | the AI part: what it generates and what stops it from cheating |
| [One full QA run](docs/qa-chain/example-run.md) | from a requirement to a proven test, with the human decisions |
| [AI_WORKLOG.md](AI_WORKLOG.md) | how the work with the agent went, where it was wrong and how that was caught |

**40 tests:** 25 UI against [saucedemo.com](https://www.saucedemo.com) and 15 API against [restful-booker](https://restful-booker.herokuapp.com/apidoc). Seven of them are known-bug tests marked `test.fail()`: the list shows them as ✘, and that is a healthy run (see [Known bugs](#known-bugs)).

**AI-generated tests:** five of the 40 started as output of this repository's own script, [`generator/generate-test.mts`](generator/generate-test.mts), which calls Claude Code: login with an empty password, the cart after a reload, Reset App State, booking search by name, and checkout after removing a product. They run with the rest of the suite and in CI; the untouched model answers and run reports are in [`generator/examples/`](generator/examples).

To run it: `npm ci`, copy `.env.example` to `.env`, `npx playwright install chromium`, `npm test`. No accounts or keys are needed; details in [Quick start](#quick-start).

## From a test case to a proven test

[A plain-text case](generator/examples/cart-survives-reload/testcase.md) goes in:

```
Title: The cart keeps its contents after the page is reloaded
Steps:
1. Open the product catalog
2. Add the Sauce Labs Backpack to the cart
3. Click the cart icon in the header
4. Reload the page
Expected:
- The cart page still lists the Sauce Labs Backpack and nothing else
- The cart badge still shows 1
```

[A test](generator/examples/cart-survives-reload/raw.spec.ts) that uses this repository's Page Objects comes out:

```ts
test('Cart: contents and badge are kept after the page is reloaded', async ({ inventoryPage, cartPage }) => {
    const { backpack } = products
    await inventoryPage.open()
    await inventoryPage.addToCart(backpack.name)
    await inventoryPage.header.openCart()
    // Precondition: the cart page is reached with the product before the reload.
    await expect(cartPage.itemNames).toHaveText([backpack.name])

    await cartPage.page.reload()

    await expect(cartPage.itemNames).toHaveText([backpack.name])
    await expect(cartPage.header.cartBadge).toHaveText('1')
})
```

What keeps it honest:
- **It may not bend the expected result.** When the app contradicts the case, the run stops and says so ([example](generator/examples/wrong-expectation/notes.md)).
- **It may not invent page elements.** A missing Page Object member is reported as "blocked" ([example](generator/examples/booking-search/notes.md)).
- **Weak checks are refused by code:** no `toBeTruthy`, `test.skip`, fixed waits or raw locators; then `tsc`, ESLint and a real run.
- **A green test is not enough.** Each generated test in the suite was also run with its feature broken on purpose, and failed as it should.

The result is a draft in `generator/generated/`, outside the main suite until it is moved into `tests/`. See how a case is read, for free and without a model call (needs Node 22.18+):

```bash
node generator/generate-test.mts generator/examples/cart-survives-reload/testcase.md --check
```

**Try it yourself:** [one case](generator/test-cases/try-it-yourself.md) is left without a test, for you to generate:

```bash
npm run generate -- generator/test-cases/try-it-yourself.md     # writes the test and runs it
npm run test:generated                                           # runs the new draft
```

To check that your test can fail, comment out its `cartPage.remove(...)` line and run it again: it must turn red.

Generating is a model call through your own [Claude Code](https://code.claude.com/docs) login: on a subscription it counts towards your plan, with an API key it is billed. Case format, results, prices and limits: [`generator/README.md`](generator/README.md).

### The whole path: `/qa-chain`

The generator is one step of a longer chain, written as a Claude Code skill: [`.claude/skills/qa-chain/SKILL.md`](.claude/skills/qa-chain/SKILL.md). It stops wherever a human decides:

```
requirement → coverage → questions → HUMAN answers → manual check → test cases → HUMAN approves
            → bug reports → HUMAN approves → tests (asks first) → proof by breaking → HUMAN approves
```

**See a result without installing anything:** [one full run, stop by stop](docs/qa-chain/example-run.md), from a one-line requirement to a test that was proved by breaking the feature.

**Run it yourself** (after the [Quick start](#quick-start), with [Claude Code](https://code.claude.com/docs) installed and logged in):

```bash
claude "/qa-chain docs/qa-chain/requirement.md"
```

Or start in the middle:

| To begin with | Type in Claude Code |
|---|---|
| test cases | `/qa-chain from cases docs/qa-chain/requirement.md` |
| an automated test | `/qa-chain from tests generator/test-cases/try-it-yourself.md` |
| proof that a test can fail | `/qa-chain from proof tests/ui/checkout.spec.ts` |
| a manual check | `/qa-chain from manual docs/qa-chain/requirement.md` |

The [requirement](docs/qa-chain/requirement.md) has gaps on purpose. The first result is a table of what is already covered and a list of questions; the chain then waits for your answers. By default Claude Code asks before it runs commands or changes files, and you can end at any stop.

**State on 2026-12-30:** run once from start to end, on a small requirement, with a human deciding at every stop. An earlier trial on the longer requirement reached the draft cases and found [bug 7](#bug-7); its generator call ended with an error, so that test was written by hand.

> **Running it automatically.** The chain uses the Claude Code login of the person who runs it, so the repository needs no API key. To start it by itself, add `ANTHROPIC_API_KEY` to the repository secrets and a GitHub Actions workflow that runs Claude Code when the owner puts a label on an issue; the human approvals then become labels too. This is deliberately not switched on (and not tried): the repository is public and every run is paid.

## Quick start

Step by step, from an empty machine:

1. **Install the tools** (once): [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org/) **20.19 or newer** (ESLint 10 needs it). Check with `node -v` and `git --version`.
2. **Clone the repository** and go into it:
   ```bash
   git clone https://github.com/realadmiral/playwright-ts-qa-showcase.git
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
   A healthy run ends with `40 passed`. The seven known-bug tests show as ✘ in the list but are counted as passed (see [Known bugs](#known-bugs)).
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
| `npm run test:generated` | new drafts in `generator/generated/` (own config, not part of CI); ends with "No tests found" until you generate one |

Generating new tests needs the `claude` CLI and Node 22.18+; see [`generator/README.md`](generator/README.md). The `.env` file is loaded with Node's built-in `process.loadEnvFile`, no extra dependency.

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
docs/qa-chain/         an example requirement and one recorded run of /qa-chain
.claude/               instructions for the AI agent (see below)
generator/             test case → Playwright test (own config, outside the main suite)
```

`fixtures/BookingApi.ts` is the API counterpart of a Page Object: a thin adapter over Playwright's `APIRequestContext` that speaks in booking operations (`create`, `update`, `search`, `delete`…) and hides the routes, the `Cookie: token=…` header and the cleanup bookkeeping. It holds no assertions; the tests make them. It sits in `fixtures/` because the project layout has no separate folder for it.

## What is covered

**UI — 25 tests** (SauceDemo)
- *Positive (14 — the 5–7 core scenarios, split so one failing step cannot hide another: one test per sort direction, cart add and remove, checkout summary, checkout after a removal and confirmation, plus logout):* login; catalog (exact names, prices, Add to cart buttons); sorting by name and by price in both directions, comparing the **whole** list with the known order; cart add (the price shown in the catalog, quantity 1) and remove; the cart after a page reload and after Reset App State; the order summary of one recorded cart (item prices, item total, tax, total); an order after one of two products was removed (only the other product, and its amounts); the order confirmation; logout.
- *Negative / boundary (8, one test per case):* rejected credentials (locked-out user, wrong password, empty username, empty password) with exact errors; opening the catalog without a session; each empty required checkout field (with a product in the cart, like the bug 2 report).
- *Known bugs, `test.fail()` (3):* [bug 1](#bug-1), [bug 2](#bug-2), [bug 7](#bug-7).

**API — 15 tests** (Restful-Booker)
- *Positive (6):* auth token, create, PUT, PATCH, delete → 404, search by first and last name.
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
- **Tax:** the app documents no rule, so the tests do not recompute it. Two recorded carts are pinned to their literal item total and tax from the evidence table in [AI_WORKLOG.md](AI_WORKLOG.md) and to the total read live: Backpack + Bike Light (2026-12-15) and the Backpack alone (2026-12-30), `observedCart` and `observedBackpackCart` in `test-data/checkout.ts`. A wrong rate on any other cart is not caught.
- **Status codes:** `POST /booking` answers `200` and `DELETE` answers `201 Created` — both exactly as [`/apidoc`](https://restful-booker.herokuapp.com/apidoc/index.html) documents them (`CreateBooking` → `HTTP/1.1 200 OK`, `DeleteBooking` → `HTTP/1.1 201 Created`, checked 2026-12-15), so the tests assert them as documented and they are not listed as defects.
- **Oracles:** every expected value has a source — the API docs or a value read from the live app on a recorded date — and none is derived from the page under test or computed with the app's own formula. The exception is [bug 7](#bug-7): its expected result is a requirement written for this project, not a rule of the site.

## Deliberately not covered

**UI**
- *Browsers and devices:* Chromium only; this project aims at functional coverage, not a browser matrix.
- *Other accounts* (`problem_user`, `performance_glitch_user`, `error_user`, `visual_user`), visual comparison, accessibility and performance: outside the scope of this project (login, catalog, sorting, cart, checkout).
- *Menu and secondary controls:* "About", "Dynamic Catalog" (link `#`), "Cancel" and "Continue Shopping" buttons, "Generate PDF order", product detail pages, social links. They don't carry the five flows this project covers.
- *Cart edge cases:* removing an item straight from the catalog grid (removal is covered in the cart).
- *Checkout field limits and formats* (very long text, special characters, postal code format): the app documents no rules, so there is no source of truth to assert against.
- *Tax rule beyond the two recorded carts* (see Design decisions): the app documents none, so only those carts are asserted.

**API**
- *Token lifetime / expiry:* the docs state none, and waiting for an expiry would make the suite slow and flaky on a shared sandbox.
- *Field validation of `PUT` and `PATCH`* and *concurrent changes* to one booking: the API validates almost nothing on create (see the bugs below), so these would repeat the same finding rather than add a new one.
- *`GET /booking` filtering by dates and pagination* (only the search by name is covered), XML responses (`Accept: application/xml` works), `GET /ping`, load testing.
- *The validation gaps listed under "Found but not automated":* one more `test.fail()` each would only repeat the "no input validation" finding.

## Known bugs

Each bug has a test marked `test.fail()` and a `// Bug: README.md#bug-N` comment in the code. A `test.fail()` test is reported as passed while the bug exists and turns red when it is fixed — remove the marker then. Every report below was reproduced on the live sites on 2026-12-02 (bug 7 on 2026-12-30); texts and status codes are quoted as observed. Report format: preconditions (state that already exists), numbered steps (every action), **Actual** before **Expected**, then the test that covers it.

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

**Also happens after removing the last product** (observed 2026-12-30): with only the Sauce Labs Backpack in the cart, click "Remove", then "Checkout". The button stays enabled and the empty order reaches "Thank you for your order!". The test below starts from a cart that was never filled, so it does not cover this path.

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

<a id="bug-7"></a>
### Bug 7. [Web / Cart] The cart keeps its products after logging out and logging in again

**Preconditions:** a fresh session logged in as `standard_user`; the cart is empty (no badge on the cart icon).

**Steps**
1. On the catalog page click "Add to cart" on the Sauce Labs Backpack; the cart badge shows `1`.
2. Open the menu in the header and click "Logout"; the login page opens.
3. Log in again as `standard_user` in the same browser.
4. Click the cart icon in the header (`/cart.html`).

**Actual result:** the cart badge still shows `1` and the cart lists the Sauce Labs Backpack, quantity `1`. The product id stays in `localStorage` (`cart-contents` is `[4]`) after the logout.

**Expected result:** the cart lists no items and the badge is not shown. Source: "The cart is cleared when the user logs out." — a requirement written for this project to try out the QA chain. SauceDemo itself publishes no rule about this, so by the site's own standards it may be intended behaviour.

Test: `Cart: the cart is empty after logging out and logging in again`.

### Found but not automated

- *Cart, open question:* two clicks on "Remove" in the same place, up to 0.3 s apart, remove two products (12 of 12 on 2026-12-30, by script): the next row moves up under the pointer, so the second click hits it. The site has no rule for this, so it is not listed as a bug.
- `POST /auth` with a wrong password answers `200` and `{"reason":"Bad credentials"}`, not `401`.
- `PUT` / `DELETE` of an already deleted booking answer `405`, not `404`.
- `totalprice: "abc"` → `200`, stored as `null`; a negative price and a check-out date before the check-in date are accepted.

## CI

`.github/workflows/tests.yml` runs on every push (and manually via `workflow_dispatch`): `npm ci` → type check → lint → install Chromium → `npx playwright test` (both projects) → upload artifacts. The HTML report (`playwright-report`, 14 days) is uploaded on every run, traces of failed tests (`test-results`, 7 days) only on failure. In CI tests are retried twice and `test.only` fails the run.

The "Create .env" step copies `.env.example` and overrides any variable that is set as a repository secret, so a fork without secrets still runs on the public demo values.

## Working with the AI agent

[CLAUDE.md](CLAUDE.md) holds the working agreement (the agent proposes, the human reviews each step), code rules and testing practice. `.claude/` adds path-scoped rules (selectors, clean code, data consistency, bug reports, oracles, negative tests, docs-match-code), the skills `bug-hunting`, `pw-test-review` and `qa-chain`, an independent `task-auditor` agent and a hook that lints every file the agent edits. Prompts, agent mistakes and what the reviews caught: [AI_WORKLOG.md](AI_WORKLOG.md).

## Limitations

- The SauceDemo session cookie lives 10 minutes; the login state is rebuilt on every run, so only a run longer than that would hit it.
- Traces and the HTML report in CI contain the `/auth` request body and the token cookie. Harmless for the public demo values; with real secrets, limit traces or do not upload the artifacts.
- Both sites are public and shared: occasional slowness or resets are possible, which is why CI retries twice.
