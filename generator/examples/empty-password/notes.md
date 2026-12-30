# Example 1 — UI, everything already in the Page Objects

**Input:** [testcase.md](testcase.md) · **Report:** [run.md](run.md)

| | Run 1 | Run 2 |
|---|---|---|
| Case wording | "Enter the username of the standard user and leave the password empty" (one step) | the same action split into two steps: fill Username, leave Password empty |
| Raw output | [raw-first-run.spec.ts](raw-first-run.spec.ts) | [raw.spec.ts](raw.spec.ts) |
| Result | `tsc`, `eslint`, test passed first time — $0.19 | passed first time — $0.06 |
| Done by hand | nothing | nothing |

Both runs reused `loginPage.open()`, `loginPage.login()`, `loginErrors.passwordRequired` and `loggedOut`; the wording of the test title differs, the assertions are the same.

**Would it turn red?** Yes (checked on the run-2 file). With `LoginPage.login` changed to fill `secret_sauce` when the password is empty (an app that "accepts" an empty password) the test fails: `Expected: "Epic sadface: Password is required"`.

**Worth knowing:** the model built the empty-password user inline (`{ ...users.standard, password: '' }`) and said so in its assumptions — `test-data` has no such entry. The error element appears only after a failed login, so it is not in the live-element list; the model reported that as not verified live and reused the existing `loginPage.error` locator.

**Moved on 2026-12-30:** the test now lives in `tests/ui/login.spec.ts`, so there is no copy in `generator/generated/` and no case in `generator/test-cases/`. Changed: the title follows its neighbours, the user became `users.noPassword` in `test-data/users.ts`, and `open()` + `login()` became `loginAs()`.
