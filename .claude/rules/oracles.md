---
paths:
  - "tests/**/*.ts"
  - "test-data/**/*.ts"
---

# Oracles — where the expected value comes from

Every assertion names its source: the docs, a value observed and written down with its date, or a rule the page must obey. A value read from the page under test proves the page agrees with itself, not that it is right.

1. **Never recompute with the app's own rule.** `expect(tax).toBe(subtotal * 0.08)` repeats the formula the app uses; if the app is wrong in the same way, the test is green. Pin a **fixed case with a literal** taken from an observation recorded in `AI_WORKLOG.md`; an invariant read from the same page (`total = subtotal + tax`) only shows that the page agrees with itself.
2. **Expected lists come from known data, not from the page under test.** Names, prices and the sort orders derived from them live in `test-data/products.ts`; the catalog test pins that data against the page once, so a wrong catalog fails there and the other tests follow. A list read from the page only proves the page agrees with itself.
3. **An observed rule is a hypothesis with a date.** A constant derived from observation (`TAX_RATE`) is not used as an assertion's expected value; it may only document the observation. If a rule has no source, list it as an open question.
4. **Status codes need a source too.** Compare them with the API docs. If the docs and the observed answer differ, that is a finding; if they agree (`200` on create, `201` on delete), it is not a bug and goes under "documented behaviour", not "known issues".
5. **Do not cite a requirement you cannot quote.** A sentence like "the requirements say X" must be traceable to a quoted source; otherwise say "chosen so that …".
