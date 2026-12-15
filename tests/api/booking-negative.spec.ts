import { test, expect } from '@fixtures/api'
import { INVALID_TOKEN, NONEXISTENT_BOOKING_ID, newBooking, updatedBooking } from '@data/bookings'

test('Booking: PUT without a token is rejected with 403 and the booking is unchanged', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.withToken(undefined).update(createdBooking.id, updatedBooking)

    expect(response.status()).toBe(403)
    expect(await response.text()).toBe('Forbidden')
    const stored = await bookingApi.get(createdBooking.id)
    expect(stored.status()).toBe(200)
    expect(await stored.json()).toEqual(createdBooking.booking)
})

test('Booking: PUT with an invalid token is rejected with 403 and the booking is unchanged', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.withToken(INVALID_TOKEN).update(createdBooking.id, updatedBooking)

    expect(response.status()).toBe(403)
    expect(await response.text()).toBe('Forbidden')
    const stored = await bookingApi.get(createdBooking.id)
    expect(stored.status()).toBe(200)
    expect(await stored.json()).toEqual(createdBooking.booking)
})

test('Booking: DELETE without a token is rejected with 403 and the booking is unchanged', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.withToken(undefined).delete(createdBooking.id)

    expect(response.status()).toBe(403)
    expect(await response.text()).toBe('Forbidden')
    const stored = await bookingApi.get(createdBooking.id)
    expect(stored.status()).toBe(200)
    expect(await stored.json()).toEqual(createdBooking.booking)
})

test('Booking: DELETE with an invalid token is rejected with 403 and the booking is unchanged', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.withToken(INVALID_TOKEN).delete(createdBooking.id)

    expect(response.status()).toBe(403)
    expect(await response.text()).toBe('Forbidden')
    const stored = await bookingApi.get(createdBooking.id)
    expect(stored.status()).toBe(200)
    expect(await stored.json()).toEqual(createdBooking.booking)
})

test('Booking: GET of a non-existent id returns 404', async ({ bookingApi }) => {
    const response = await bookingApi.get(NONEXISTENT_BOOKING_ID)

    expect(response.status()).toBe(404)
    expect(await response.text()).toBe('Not Found')
})

// Bug: README.md#bug-3 — currently 500 (400 once fixed); any other status is a real failure.
test('Booking: create without a required field is rejected with 400 and stores nothing', async ({ bookingApi }, testInfo) => {
    const lastname = `AutoNoFirstname${testInfo.parallelIndex}x${Date.now()}`
    const { firstname: _omitted, ...withoutFirstname } = { ...newBooking, lastname }
    const filter = { lastname }

    const response = await bookingApi.create(withoutFirstname)

    expect([400, 500]).toContain(response.status())
    const stored = await bookingApi.findIdsByName(filter)
    bookingApi.track(stored)
    expect(await bookingApi.searchFindsNewBooking({ ...newBooking, lastname }, filter), 'positive control: the same search finds a booking that was created').toBe(true)
    // README bug 3 states that nothing is stored; if that stops being true it is a different bug, not "still the known one".
    expect(stored).toEqual([])
    // Marked only after the known answer, the control and the stored-nothing check: a failing sandbox or a broken search must fail for real.
    test.fail()
    expect(response.status()).toBe(400)
})

// Bug: README.md#bug-4
test('Booking: a decimal total price is stored as sent', async ({ bookingApi }) => {
    const booking = { ...newBooking, totalprice: 10.75 }

    const response = await bookingApi.create(booking)

    expect(response.status()).toBe(200)
    // Marked only after a successful create: a failing sandbox must fail for real, not count as the known bug.
    test.fail()
    const { bookingid: id, booking: echoed } = await response.json()
    expect.soft(echoed.totalprice).toBe(10.75)
    expect.soft((await (await bookingApi.get(id)).json()).totalprice).toBe(10.75)
})

// Bug: README.md#bug-5 — currently 200 with "0NaN-aN-aN" stored (400 once fixed); any other status is a real failure.
test('Booking: create with an invalid check-in date is rejected with 400 and stores nothing', async ({ bookingApi }, testInfo) => {
    const named = { ...newBooking, firstname: `AutoBadDate${testInfo.parallelIndex}x${Date.now()}` }
    const filter = { firstname: named.firstname, lastname: named.lastname }
    const booking = { ...named, bookingdates: { ...named.bookingdates, checkin: 'not-a-date' } }

    const response = await bookingApi.create(booking)

    expect([200, 400]).toContain(response.status())
    const stored = await bookingApi.findIdsByName(filter)
    bookingApi.track(stored)
    expect(await bookingApi.searchFindsNewBooking(named, filter), 'positive control: the same search finds a booking that was created').toBe(true)
    // README bug 5 states that the 200 stores the booking; a 400 must store nothing. Holds before and after the fix.
    expect(stored).toHaveLength(response.status() === 200 ? 1 : 0)
    // Marked only after the known answer, the control and the stored-state check: a failing sandbox or a broken search must fail for real.
    test.fail()
    expect.soft(response.status()).toBe(400)
    expect.soft(stored).toEqual([])
})

// Bug: README.md#bug-6
test('Booking: a create rejected with 418 leaves no booking behind', async ({ bookingApi }, testInfo) => {
    const booking = { ...newBooking, firstname: `AutoTeapot${testInfo.parallelIndex}x${Date.now()}` }
    const filter = { firstname: booking.firstname, lastname: booking.lastname }

    const response = await bookingApi.create(booking, { Accept: 'text/plain' })

    expect(response.status()).toBe(418)
    const leftovers = await bookingApi.findIdsByName(filter)
    // Tracked before the assertion so the fixture deletes them even though this test is expected to fail.
    bookingApi.track(leftovers)

    // Positive control: a normal create with the same name must be found, so an empty search above means "nothing stored".
    expect(await bookingApi.searchFindsNewBooking(booking, filter), 'positive control: the same search finds a booking that was created').toBe(true)
    // Marked only after the 418 and the control worked: a failing sandbox or a broken search must fail for real.
    test.fail()
    expect(leftovers).toEqual([])
})
