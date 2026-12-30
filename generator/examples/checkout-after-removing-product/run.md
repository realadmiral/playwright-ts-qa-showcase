# Run: After one of two products is removed from the cart, the order contains only the remaining one
- Case: `generator/examples/checkout-after-removing-product/testcase.md`
- When: 2026-12-30T10:24:06.670Z
- Result: **ok**
- Model calls: 1 · cost: $0.21 · repair rounds: 0/0
- Output: `generator/generated/checkout-after-removing-product.ui.spec.ts` (the first, untouched model answer is `raw.spec.ts` next to this file)

## Checks of the last attempt
- ✓ tsc
- ✓ eslint
- ✓ playwright

## Needs Page Object changes
_none_

## Expectation conflict reported by the model
_none_

## Assumptions
- The cart is expected to list products in the order they were added (Backpack, then Bike Light); the case only says "exactly" these two. The existing cart test expects the same order.
- Products are added through the UI rather than with the seedCart fixture, because adding them is an explicit step of the case.
- The existing `customer` test data is used because it matches the case exactly: Auto / Tester / 01001.
- The item total is a literal from the case because test-data has no matching constant (observedCart.subtotal is for two products). Moving it to test-data/checkout.ts would follow the CLAUDE.md rule on expected values.
- The LIVE ELEMENTS list covers only the catalog and an empty cart, so the cart rows, the Remove button, the customer form and the order overview rely on the existing Page Objects and were not confirmed against the live list.

## Not verifiable by DOM or data
_none_

_Written by the generator. What was fixed by hand, and why, goes into `notes.md` (and `manual-changes.diff`)._
