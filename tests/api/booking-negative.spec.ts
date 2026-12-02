import { test, expect } from '@fixtures/api'
import { INVALID_TOKEN, NONEXISTENT_BOOKING_ID, newBooking, updatedBooking } from '@data/bookings'
import { BookingApi } from '@fixtures/BookingApi'

const tokens = [
    { case: 'without a token', token: undefined },
    { case: 'with an invalid token', token: INVALID_TOKEN },
]
const writes = [
    { action: 'PUT', send: (api: BookingApi, id: number) => api.update(id, updatedBooking) },
    { action: 'DELETE', send: (api: BookingApi, id: number) => api.delete(id) },
]

for (const { case: tokenCase, token } of tokens) {
    for (const { action, send } of writes) {
        test(`Booking: ${action} ${tokenCase} is rejected with 403 and the booking is unchanged`, async ({ bookingApi, createdBooking }) => {
            const response = await send(bookingApi.withToken(token), createdBooking.id)

            expect(response.status()).toBe(403)
            expect(await response.text()).toBe('Forbidden')
            const stored = await bookingApi.get(createdBooking.id)
            expect(stored.status()).toBe(200)
            expect(await stored.json()).toEqual(createdBooking.booking)
        })
    }
}

test('Booking: GET of a non-existent id returns 404', async ({ bookingApi }) => {
    const response = await bookingApi.get(NONEXISTENT_BOOKING_ID)

    expect(response.status()).toBe(404)
    expect(await response.text()).toBe('Not Found')
})

// Bug: README.md#bug-3 — currently 500 (400 once fixed); any other status is a real failure.
test('Booking: create without a required field is rejected with 400', async ({ bookingApi }) => {
    const { firstname: _omitted, ...withoutFirstname } = newBooking

    const response = await bookingApi.create(withoutFirstname)

    expect([400, 500]).toContain(response.status())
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
test('Booking: create with an invalid check-in date is rejected with 400', async ({ bookingApi }) => {
    const booking = { ...newBooking, bookingdates: { ...newBooking.bookingdates, checkin: 'not-a-date' } }

    const response = await bookingApi.create(booking)

    expect([200, 400]).toContain(response.status())
    test.fail()
    expect(response.status()).toBe(400)
})

// Bug: README.md#bug-6
test('Booking: a create rejected with 418 leaves no booking behind', async ({ bookingApi }, testInfo) => {
    const booking = { ...newBooking, firstname: `AutoTeapot${testInfo.parallelIndex}x${Date.now()}` }

    const response = await bookingApi.create(booking, { Accept: 'text/plain' })

    expect(response.status()).toBe(418)
    const leftovers = await bookingApi.findIdsByName(booking)
    // Tracked before the assertion so the fixture deletes them even though this test is expected to fail.
    bookingApi.track(leftovers)

    // Positive control: a normal create with the same name must be found, so an empty search above means "nothing stored".
    const control = await bookingApi.create(booking)
    expect(control.status()).toBe(200)
    expect(await bookingApi.findIdsByName(booking)).toContain((await control.json()).bookingid)
    // Marked only after the 418 and the control worked: a failing sandbox or a broken search must fail for real.
    test.fail()
    expect(leftovers).toEqual([])
})
