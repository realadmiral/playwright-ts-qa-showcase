---
paths:
  - "pages/**/*.ts"
  - "fixtures/**/*.ts"
  - "test-data/**/*.ts"
  - "tests/**/*.ts"
---

# Clean code

Applies to new and changed code. Selectors have their own rule (`selectors.md`) and are not repeated here.

## Simplicity
- **KISS / YAGNI** — the simplest code that works; a POM method, fixture or option earns its place only when a test uses it now.
- **DRY is for knowledge, not for steps.** One home per fact: locators → Page Object, expected values and credentials → `test-data/` or `.env`, repeated setup → fixture. Repeating the same *steps* in two tests is fine.
- **Duplication is cheaper than the wrong abstraction** — extract on the third repetition, and only if the copies would change together. A boolean flag that switches behaviour is the sign of a wrong abstraction: inline it back.
- **Least astonishment** — a method does what its name says: `getX()` doesn't click; action methods don't assert. Assertions live in the test, so a failure shows what was being checked.

## Tests
- A test reads top to bottom as a scenario: precondition → action → assertion.
- **One test = one behaviour, one case = one explicit test.** Write each case out; no `for` loop that generates tests and no `test.step` over cases.
- **No logic in a test body** — no `if` on page state, no `try/catch` that swallows a failure, no expected value computed with the same logic as the app. A branch means the test verifies different things on different runs.
- **Isolated** — a test gets its own data from fixtures and passes alone, in any order, in parallel.
- **Soft vs hard `expect`** — `expect.soft` for independent value checks whose failure still lets the next steps run; hard `expect` for state the rest of the test builds on, and wherever a hard check right after would stop the test anyway.
- **Preconditions in the test, not in `beforeEach`**; readiness waits live in the Page Object.
- **Expected values** are named constants in `test-data/`, typed against the data they describe — used by explicit tests, not looped.
- **Known data for expectations** — tests name the products they use (`products.backpack`); the catalog test is the one that checks that data against the live page.

## Structure (Page Objects)
- One Page Object per page, shared UI (the header) in `pages/components/`; composition over inheritance.
- A Page Object knows no test data and no credentials: values come in as arguments.
- Small, task-named methods (`login(user)`), not a `do(action, options)` method.
- Navigation that leads to another page is a method on the page you leave from.

## Readability
- Names say intent (`createdBooking`, `seedCart`), not `data2`.
- No magic numbers or strings — name them or put them in `test-data/`.
- Fail fast with a clear message; never silently return on an unexpected state.
- Comments: one line of *why* at most.
