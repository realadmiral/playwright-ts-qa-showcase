# Run: Searching bookings by first and last name finds the booking just created
- Case: `generator/examples/booking-search/testcase.md`
- When: 2026-12-02T08:51:09.346Z
- Result: **ok**
- Model calls: 1 · cost: $0.05 · repair rounds: 0/1
- Output: `generator/generated/booking-search.api.spec.ts` (the first, untouched model answer is `raw.spec.ts` next to this file)

## Checks of the last attempt
- ✓ tsc
- ✓ eslint
- ✓ playwright

## Needs Page Object changes
_none_

## Expectation conflict reported by the model
_none_

## Assumptions
- Step 1 (create a booking and note its id) is done by the createdBooking fixture, which uses newBooking and cleans up afterwards.
- The search response is assumed to be a list of objects shaped { bookingid: number }, as the existing BookingApi.findIdsByName implies. The entry is matched with toContainEqual({ bookingid }). If the API adds other fields to each entry, this assertion would need to change.
- The shared sandbox may hold other bookings with the same name (Auto Tester), so the test checks that the list contains the id rather than that it is the only entry.
- bookingApi.search was used because it already exists and wraps GET /booking with firstname and lastname as query parameters.

## Not verifiable by DOM or data
_none_

_Written by the generator. What was fixed by hand, and why, goes into `notes.md` (and `manual-changes.diff`) written by a human._
