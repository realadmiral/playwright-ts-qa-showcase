# Run: Reset App State empties the cart
- Case: `generator/examples/reset-app-state/testcase.md`
- When: 2026-12-02T08:51:47.310Z
- Result: **ok**
- Model calls: 1 · cost: $0.07 · repair rounds: 0/1
- Output: `generator/generated/reset-app-state.ui.spec.ts` (the first, untouched model answer is `raw.spec.ts` next to this file)

## Checks of the last attempt
- ✓ tsc
- ✓ eslint
- ✓ playwright

## Needs Page Object changes
_none_

## Expectation conflict reported by the model
_none_

## Assumptions
- The precondition that the cart badge shows '1' after adding the backpack is an added hard check, not in the case; it ensures the reset really removes something.
- The cart page is opened by clicking the header cart icon (header.openCart), as in step 5.
- The header component on the inventory page is reused on the cart page; the same menu/badge locators apply.
- 'No items' is asserted as zero inventory-item rows (cartPage.items count 0).

## Not verifiable by DOM or data
_none_

_Written by the generator. What was fixed by hand, and why, goes into `notes.md` (and `manual-changes.diff`) written by a human._
