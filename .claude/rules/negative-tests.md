---
paths:
  - "tests/**/*.ts"
---

# Negative tests and known-bug tests

1. **A rejection is proved by its effect, not only its status.** "Rejected with 400" also needs "and nothing was stored" (search by a unique name, `GET` returns 404, the cart is unchanged, the URL stayed). A test that checks only the status cannot tell a real rejection from an error that still saved the data — which is exactly what bug 6 is.
2. **Prove the check can see.** A "nothing stored" search needs a positive control: the same search must find a booking that *was* created (see the bug 6 test).
3. **The test starts from the state the report or the title names.** If the bug report says "the Backpack is in the cart", the test seeds the Backpack. A test run from an empty cart that reaches the same screen proves another scenario. Compare the report's Preconditions with the test's setup line by line.
4. **A known-bug test checks the whole expected behaviour from the report**, or the report and the title say which part is covered ("covers only the disabled-button fix"). Re-read both when either changes.
5. **One case, one explicit test.** Rejected logins, required fields and sort directions are separate `test(...)` blocks with their own data, written out — not a `for` loop over a table, not `test.step` over cases. The first failing case then cannot hide the rest, each case can be read, run and reported alone, and a reviewer sees the scenario list without running anything.
6. **`test.fail()` stays after the preconditions** and, for status-only bugs, after a check that the status is one of the known answers.
