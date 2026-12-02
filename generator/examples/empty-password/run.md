# Run: Login with an empty password is rejected
- Case: `generator/examples/empty-password/testcase.md`
- When: 2026-12-02T08:51:36.344Z
- Result: **ok**
- Model calls: 1 · cost: $0.06 · repair rounds: 0/1
- Output: `generator/generated/empty-password.ui.spec.ts` (the first, untouched model answer is `raw.spec.ts` next to this file)

## Checks of the last attempt
- ✓ tsc
- ✓ eslint
- ✓ playwright

## Needs Page Object changes
_none_

## Expectation conflict reported by the model
_none_

## Assumptions
- No test-data entry exists for 'standard user with empty password', so the spec reuses loginPage.login with { ...users.standard, password: '' }; fill('') leaves the Password field empty, which matches 'leave the Password field empty'.
- Staying on the login page is asserted via the Login button being visible, as the case states; no URL assertion added.
- Error text taken from loginErrors.passwordRequired, which matches the literal in the case.

## Not verifiable by DOM or data
- The error and post-click state are not in the LIVE ELEMENTS list (only the default logged-out state was observed), so the error element data-test="error" appearing after submit is unverified.

_Written by the generator. What was fixed by hand, and why, goes into `notes.md` (and `manual-changes.diff`) written by a human._
