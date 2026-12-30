# Checkout after removing a product: notes

- One run on 2026-12-30, passed first time, no repair round. The case came out of a `/qa-chain` run on the requirement "The user can continue to checkout after removing products."
- **Broken on purpose** in a temporary copy. Red: the removed product back in the order (also with a correct total), the wrong product left, an empty order, a total that includes the removed product, a total one cent too low, "Remove" doing nothing. Not caught: a wrong `Total` line alone; the case leaves tax and total out because the app documents no tax rule.
- **Kept:** the test now lives in `tests/ui/checkout.spec.ts`, so there is no copy in `generator/generated/` and no case in `generator/test-cases/`. Changed by hand: the literal item total became `observedBackpackCart` in `test-data/checkout.ts`, and tax and total are now checked too, against values recorded from the live page.
