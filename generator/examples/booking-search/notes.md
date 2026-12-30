# Example 2 — API, a client method that did not exist (then did)

**Input:** [testcase.md](testcase.md) · **Report:** [run.md](run.md) · **Hand-made change:** [manual-changes.diff](manual-changes.diff)

| | Run 1 | Run 2 |
|---|---|---|
| Case wording | "Create a booking" / "Search bookings by the first name and the last name of that booking" | names the requests: `POST /booking` and `GET /booking` with `firstname` and `lastname` as query parameters; "list that contains an entry with the id from step 1" |
| Raw output | [raw-first-run.spec.ts](raw-first-run.spec.ts) | [raw.spec.ts](raw.spec.ts) |
| Result | **BLOCKED** — needs `BookingApi.search()`: `findIdsByName` returns only ids and hides the status the case wants asserted. The model listed the missing method instead of working around it ($0.05) | passed first time ($0.05) — `search()` already existed |
| Done by hand | between the runs: added `BookingApi.search()` (returns the raw response) and made `findIdsByName` reuse it — 5-line diff; the spec was not edited | nothing |

_The diff is against the code of that time; routes were moved to `test-data/routes.ts` afterwards, so its literal `'/booking'` is now `apiRoutes.bookings`._

**Would it turn red?** Yes (checked on the run-2 file). With the search looking for another name the list is empty and the test fails: `Expected value: {"bookingid": …}` / `Received array: []`.

**Observation:** the two answers differ in test title and in how the response body is typed (here the case wording changed too). An earlier accidental `--force` run on an unchanged case also produced a different file than the first run. Generated text is not reproducible; this is why the first answer is always kept as it was.

**Moved on 2026-12-30:** the test now lives in `tests/api/booking-crud.spec.ts`, so there is no copy in `generator/generated/` and no case in `generator/test-cases/`. Changed: the title follows its neighbours and the response is asserted directly, without a typed variable.

**Strengthened by hand after the move:** the generated test only checked that the created booking is in the response, so it stayed green when the search ignored its filters (checked by breaking it). Two checks were added: a wrong first or last name must leave the booking out. With both filters, only the last name or only the first name ignored, the test now fails.
