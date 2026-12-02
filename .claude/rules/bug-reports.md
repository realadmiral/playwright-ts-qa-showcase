# Bug reports and failure analysis

## Before calling something a bug
- **One failure that doesn't repeat is not a defect.** Re-run it and rule out test order, time/date, shared data and network first; a failure that comes and goes is reported as intermittent.
- **Repeated automated failure can be an automation artifact** — a locator, a race, a wrong expectation. Check the test's assumption against the live app before blaming the app.
- **"Confirmed live" means observed in this session.** A remembered fact, a comment or an old note is a hypothesis; a fresh failing trace or response beats any of them.
- **Stop after about three attempts that make no progress** — report what was tried and what blocked it instead of a fourth variation.
- Many unrelated tests failing at once usually share a fixture or helper cause: re-run without the change, or find the shared line, before blaming the environment.

## Format
```
Title: [Module / Screen] what is wrong, where, when
Steps:    numbered actions only — the preconditions hold state that already exists, every action is a step
Actual result:   what happens (status code, text, value)
Expected result: what should happen, and why (spec, docs, sibling behaviour)
```
No severity or priority fields unless asked. One bug per report; if a second problem turns up, it gets its own.

## Evidence
- Paste exact status codes, response bodies and error strings — never a paraphrase.
- Never include live credentials: replace tokens, cookies and `Authorization` values with placeholders.
- A bug that has an automated test links to it, and the test links back (`// Bug: README.md#bug-N`).
