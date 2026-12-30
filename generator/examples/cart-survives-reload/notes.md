# Example 4 — UI, a case written with explicit steps from the start

**Input:** [testcase.md](testcase.md) · **Raw output:** [raw.spec.ts](raw.spec.ts) · **Report:** [run.md](run.md)

The first draft of this case said "With the Sauce Labs Backpack in the cart, open the cart page" — the add-to-cart step was hidden. It was rewritten before the first run: open the catalog, add the Backpack, click the cart icon in the header, reload the page.

| Stage | Result |
|---|---|
| Model output | clicked through the UI (`addToCart`, `header.openCart()`), added a precondition check of the cart before the reload, reloaded with `cartPage.page.reload()` (no Page Object method exists; the model said so) and asserted the cart lists only the Backpack and the badge shows 1 |
| `tsc` / `eslint` / run | passed first time — $0.07 |
| Done by hand | **nothing** |

**Would it turn red?** Yes. With the cart wiped (`localStorage.clear()`) right before the reload — an app that loses the cart — the assertions after the reload fail.

**Checked live beforehand:** the expected behaviour (the cart and the badge survive a reload) was confirmed on the real site before the case was written, so a failure here would point at the pipeline, not at the case.

**Moved on 2026-12-30:** the test now lives in `tests/ui/cart.spec.ts`, so there is no copy in `generator/generated/` and no case in `generator/test-cases/`. Changed: the title is shorter, `open()` became `openCatalog()`, and the cart page title is checked before the reload.
