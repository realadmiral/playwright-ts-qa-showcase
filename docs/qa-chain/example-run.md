# One full run of `/qa-chain` (2026-12-30)

From a one-line requirement to a proven test. A human made the decision at every stop. Answers and reports are shortened.
> **Requirement:** "The user can continue to checkout after removing products."

## 1–2. Requirement and existing coverage
Two rules came out of the line: some products removed → the rest can be ordered; all products removed → the requirement does not say.
No existing test went from removing a product to checkout.

**STOP 1: questions**

| Question | Human's answer |
|---|---|
| All products removed, or only some? Taken literally, "all" contradicts [bug 1](../../README.md#bug-1) | Checkout needs at least one product |
| What must the order contain? | Only the products that remain |
| Removed where: cart or catalog? | From the cart |

## 3. Manual check on the live site
Five scenarios, each done twice with the same result.
- Some products removed: the order lists only the rest, with the right amounts.
- All products removed: the empty order still reaches "Thank you for your order!". The same defect as bug 1, reached another way.

## 4. Test cases

**STOP 2: approval**

| Case | Priority | Human's decision |
|---|---|---|
| One of two products removed → the order contains only the other one | high: a customer could order a product they removed | automate, and check the item total too |
| The last product removed → checkout does not open | medium | by hand; the bug 1 test covers only a cart that was never filled |

## 5. Bugs
**STOP 3:** nothing new to report. The second path was added to the bug 1 report.

## 6. Test and proof
**STOP 4:** the human said yes to the generation. It took 20 seconds and passed first time: [the case](../../generator/examples/checkout-after-removing-product/testcase.md), [the untouched answer](../../generator/examples/checkout-after-removing-product/raw.spec.ts), [the run report](../../generator/examples/checkout-after-removing-product/run.md).

Then the behaviour was broken on purpose in a temporary copy:

| What was broken | What the page showed | Test |
|---|---|---|
| nothing | Backpack, $29.99 | green |
| the removed product is back | 2 products, $39.98 | red |
| the same, but the total is right | 2 products, $29.99 | red |
| the wrong product stayed | Bike Light, $9.99 | red |
| the order is empty | 0 products, $0 | red |
| the total includes the removed product | Backpack, $39.98 | red |
| the total is one cent too low | Backpack, $29.98 | red |
| "Remove" does nothing | 2 products in the cart | red |
| only the `Total` line is wrong | Backpack, `Total: $43.18` | **green: not caught** |

The last one was a known limit: the app documents no tax rule, so the case left tax and total out. Later the same day `/qa-chain from proof` pointed at it again, and the human added both, as values recorded from the live page. That break is now red too.

**STOP 5:** the human accepted the test. It is now in [`tests/ui/checkout.spec.ts`](../../tests/ui/checkout.spec.ts) and runs in CI.

## 7. What was not checked
Other browsers, removing from the catalog, and the second case as an automated test. This is one run on one small requirement, not a measurement of how reliable the chain is.
