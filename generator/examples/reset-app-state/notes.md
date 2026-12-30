# Example 3 — UI, Page Object members that did not exist (then did)

**Input:** [testcase.md](testcase.md) · **Report:** [run.md](run.md) · **Hand-made change:** [manual-changes.diff](manual-changes.diff)

| | Run 1 | Run 2 |
|---|---|---|
| Case wording | "With the Sauce Labs Backpack in the cart, open the side menu" · "Click Reset App State" · "Open the cart" (3 steps; the set-up and the way of opening things were implied) | 5 explicit steps: open the catalog, add the Backpack, click the menu button, click "Reset App State", click the cart icon |
| Raw output | [raw-first-run.spec.ts](raw-first-run.spec.ts) | [raw.spec.ts](raw.spec.ts) |
| How the model set up the cart | seeded it through `seedCart` (so the test does not depend on "Add to cart") | clicked "Add to cart" in the catalog, as the steps now say |
| Result | **BLOCKED** — asked for `HeaderComponent.resetLink`, `openMenu()`, `resetAppState()`; the locator `reset-sidebar-link` came from the live elements ($0.07) | passed first time ($0.07) — the members already existed |
| Done by hand | between the runs: added the three members, and `logout()` now reuses `openMenu()` — 11-line diff; the spec was not edited | nothing |

**What the rewrite changed:** the model follows the steps it is given. With an implied set-up it chose the cheaper `seedCart`; once the case spelled out "add the Backpack", it clicked through the UI. Explicit steps are therefore not cosmetic — they decide what the test actually exercises.

**Would it turn red?** Yes (checked on the run-2 file). With `resetAppState()` doing nothing the test fails: `Expected: hidden` / `Received: visible` (the badge stays).

**Worth knowing:** an unused `resetAppStateLink` locator had been removed from `HeaderComponent` earlier; the generator asked for it again, with the two methods, and took the real `data-test` from the live page instead of guessing.

**Moved on 2026-12-30:** the test now lives in `tests/ui/cart.spec.ts`, so there is no copy in `generator/generated/` and no case in `generator/test-cases/`. Changed: `open()` became `openCatalog()`, and the test now waits for the cart page before counting items: the catalog and the cart share the item locator, so "0 items" could in theory pass before the cart was rendered. This is a precaution found by reading: with the badge cleared but the product left in the cart, the old and the new version both failed 10 out of 10.
