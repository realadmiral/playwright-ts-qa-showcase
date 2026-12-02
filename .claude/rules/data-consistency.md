# Reading live data — check that the states can coexist

Applies whenever you read an API response or a screen (a booking, a cart, an order), in a probe, a retest or a review — before you judge the thing under test.

1. **List the entity's states together** — status, dates, counters, flags, totals.
2. **For each pair ask: does state A imply a history that state B contradicts?** A total must equal the sum of its parts; a stored value should equal what was sent; "deleted" implies "not found"; a rejected request implies nothing was stored.
3. **Check that counters and filters agree with the rows they summarise** (a cart badge vs the list, an order total vs its lines, a search result vs the filter).
4. **Say the result:** "States look consistent (checked: …)" or "Contradiction: …". A contradiction is reported as a finding before the test or ticket under test is judged.

If one entity appears in two places, compare its ids before saying it "changed" — a different id means a different entity.

**Examples from this project:** `POST /booking` answered `418` yet the booking was found by search (a rejected request implies nothing stored); `totalprice: 10.75` came back as `10` (stored value ≠ sent value); an empty cart completed an order with "Item total: $0" (a total of nothing, accepted as an order).

Keep it to the entity's own fields: one pass, no new requests. If a contradiction has several innocent explanations, list them and say which one is unchecked instead of filing a bug on a guess.
