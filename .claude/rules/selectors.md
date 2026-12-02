---
paths:
  - "pages/**/*.ts"
  - "tests/**/*.ts"
---

# Selectors

Locators live in Page Objects, never in specs. No CSS classes, no XPath, no DOM-structure locators.

**Interactive elements** (buttons, links, inputs):
1. `getByRole('button', { name: '…' })` — semantic role plus accessible name
2. `getByLabel('…')` — form inputs with a label
3. `getByPlaceholder('…')` — inputs without a label
4. `getByTestId('…')` — when role + name is ambiguous
5. `getByText('…', { exact: true })` — last resort

**Containers / custom components** (no clear role): `getByTestId` first, `getByText` as fallback.

**SauceDemo** is the exception to the order above: its `data-test` attributes are the app's explicit test contract, so `getByTestId` comes first (`testIdAttribute: 'data-test'` in `playwright.config.ts`). Per-item buttons (Add to cart / Remove) use `getByRole` with the button name, scoped to the product card — simpler than building each product's slug-based id.

- Prefer plain strings over regex in `name`; regex only when alternation is unavoidable.
- No `first()` / `last()` / `nth()` or parent traversal (`locator('..')`) to dodge ambiguity — find a unique attribute or role, or `filter({ has })`. Allowed only when the order itself is under test.
- Plain `click()`. If an element won't click, fix the locator or wait for the element; never `force: true` and never `dispatchEvent('click')` (both skip the actionability checks a real user is subject to).
