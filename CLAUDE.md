# CLAUDE.md — QA Automation portfolio project (SauceDemo UI + Restful-Booker API)

## Context
Portfolio project for a QA Automation role. Stack: Playwright Test + TypeScript (strict).
- UI target: https://www.saucedemo.com — user `standard_user` / `secret_sauce`
- API target: https://restful-booker.herokuapp.com (docs: /apidoc)
Result is a public GitHub repo; reviewers judge both the code and how the human works with the agent.

## Working agreement (human ⇄ agent)
- The agent proposes, the human reviews. Work one plan step at a time; stop after each step and wait for an explicit OK.
- Before any change touching more than one file, show the plan (files + what changes) first.
- Never commit, push or create a GitHub repo unless asked explicitly.
- Never state app behaviour as fact without observing it in this session (live run, response body, screenshot). Say "unverified" otherwise.
- Commands that spend money or overwrite reviewed files (`npm run generate*`, anything with `--force`) run only when the human asks. Checks around them use a stubbed `claude`, never the real one — a verification command must not contain them.
- When the human rejects or corrects a proposal, record it in `AI_WORKLOG.md` (what was proposed, what was wrong, how it was noticed): the five most telling go under "Agent mistakes", the rest under "Smaller catches".

## Structure
```
.github/workflows/tests.yml   CI: on push, both projects + generated tests, HTML report uploaded as artifact
generator/                    test case → Playwright test pipeline (own config, outside the main suite)
playwright.config.ts          projects: `ui`, `api`
pages/                        Page Objects (one class per page/component, no assertions on business rules)
fixtures/                     custom fixtures (POM instances, authenticated context, API client)
test-data/                    users, routes, checkout data, booking payloads — shared or environment data lives here (a boundary input used by one test may stay inline)
tests/ui/  tests/api/         specs
README.md                     how to run, coverage & deliberate gaps, bug reports
AI_WORKLOG.md                 agent instructions, key prompts, agent mistakes
```

## Code rules
- TypeScript `strict: true`; no `any`, no `@ts-ignore`.
- Routes and URL patterns live only in `test-data/routes.ts` (`uiRoutes`, `uiUrls`, `apiRoutes`) — no literal paths in Page Objects, fixtures or tests.
- URLs and credentials come only from env (`.env`, template `.env.example`) via `requireEnv()` — never hardcoded,
  no fallback values. Deliberately invalid inputs for negative tests stay in `test-data/`.
- Page Object Model: locators and actions live in `pages/`; tests read as steps + assertions.
- Locators, in priority order: `getByRole` → `getByLabel` → `getByText` → `getByTestId`.
  SauceDemo: `getByTestId` first — `data-test` is the app's test contract (`testIdAttribute: 'data-test'` in config);
  per-item buttons (Add to cart / Remove) use `getByRole` with the button name, scoped to the product card —
  simpler than building each product's slug-based `data-test`.
  No CSS classes, no XPath, no `nth()` on unstable lists unless the order itself is under test.
- Web-first assertions only (`await expect(locator).toHaveText(...)` etc.).
  Forbidden: `waitForTimeout`, `networkidle`, `force: true`, asserting on `isVisible()` results.
- UI login: done once per worker by a fixture that saves `storageState`; tests start already logged in.
  Only login tests themselves use a fresh, unauthenticated context.
- API: Playwright `request` fixture / `APIRequestContext` only. Restful-Booker auth token goes as
  `Cookie: token=<token>` on update/delete.
- Tests are isolated and self-contained: each test gets its own data from fixtures (a fresh booking, a fresh
  browser context), never relies on another test having run, and passes alone, in any order, in parallel.
  No chained "flow" test (create → update → delete in one test): one test per behaviour, with the state it
  needs set up by a fixture. A requirement phrased as a flow is covered by these tests together.
- Assert the status code and the body shape/values wherever the API defines a body (a delete answers with a status only).
- `expect.soft` only where a failure leaves the following steps meaningful: independent value checks (prices, quantities,
  totals, sort results) — each wrong value is a bug on its own and all of them show up in one run. Not when a hard check
  right after it stops the test anyway, or when the next step starts from a state the failure changed (cases of one test
  after a login that succeeded): simulate the failure and look at what is reported. Hard `expect` for state the flow
  builds on (page reached, item present, count of rows).
- A scenario's preconditions are written in the test (`await inventoryPage.openCatalog()`), not hidden in `beforeEach`;
  waiting until a page is ready is the Page Object's job (`openCatalog()` waits, `open()` only navigates).
- Expected values are named constants in `test-data/` (error texts, credentials, the known catalog), typed against what they describe (`keyof Customer`) — not literals inside the test body, and not a table that a `for` loop turns into tests.
- A test that needs a product names it from `test-data/products.ts` (`products.backpack`); the catalog test is the one that pins that data against the live page.
- Sorting tests check the WHOLE list against the known order from `test-data/products.ts` (`sortedNames`, `sortedPrices`), after proving the list is not yet in the target order.
- Known bugs: `test.fail()` + one-line comment linking the bug report in README (`// Bug: README.md#bug-N`).
- One case = one explicit `test(...)` block: no `for` loop that generates tests, no `test.step` over cases. Test titles: `<Area>: <what is checked> [when <condition>]`, e.g. `Cart: removing an item updates the badge`.
- Comments: one line of *why* at most.

## Shell notes for the agent (zsh)
- An unquoted `$VAR` is not word-split: keep headers in an array (`H=(-H 'a: b')`, `"${H[@]}"`).
- A glob that matches nothing (`*.bak`) aborts the whole command: use `find … -delete`; quote patterns like `--include=*.ts`.

## Testing practice
Details live in `.claude/` (rules load automatically for matching files; the skill and the agent are invoked by name).
- **Oracle first.** Know where each expected result comes from (docs, sibling behaviour, a stated requirement). No source → it is a question, not a bug and not an assertion.
- **Observe before you claim.** A remembered fact is a hypothesis until a live run in this session confirms it; say "unverified" otherwise. Explore with throwaway probes (`bug-hunting` skill), automate afterwards.
- **A test must be able to fail.** For every new test, break the behaviour (rename a locator, no-op the action, change an expected value) and confirm the test turns red before reporting it done.
- **Oracles and negative checks:** expected values come from a source, never from the app's own formula (`.claude/rules/oracles.md`); a rejection is proved by its effect and a test starts from the state its report names (`.claude/rules/negative-tests.md`); docs are re-verified against code after every change (`.claude/rules/docs-match-code.md`).
- **Read data the way a tester does** — check that states can coexist (`.claude/rules/data-consistency.md`) before judging the thing under test.
- **Never weaken a test to get it green.** If the app contradicts the approved case, don't loosen, skip or delete the check: leave it red and report a possible bug. `test.fail()` only after the human confirms it.
- **One failure is not a bug.** Re-run, rule out order, time and data; stop after ~3 attempts without progress and report what blocked you (`.claude/rules/bug-reports.md`).
- **A known bug** gets a report in README, a `test.fail()` test with a `// Bug: README.md#bug-N` link, and the marker is called only after the preconditions.
- **Review:** `pw-test-review` skill for spec anti-patterns; `task-auditor` agent for an independent audit of a finished task (give it the original request verbatim and the approved decisions).
- **Probes leave nothing behind** on shared systems: unique recognisable data, deleted afterwards, including whatever a failed request may have created.

## Definition of done (every step)
```
npx tsc --noEmit
npx eslint .
npx playwright test --project=ui
npx playwright test --project=api
```
New or changed tests are also run with `--repeat-each=3` to catch flakiness.
Report only what was actually observed; a failing test is reported with its output, not explained away.
Numbers, test titles and flags quoted in README or the worklog are copied from `npx playwright test --list` and the code at that moment, never from memory; after a refactor, re-check every claim it touches.
