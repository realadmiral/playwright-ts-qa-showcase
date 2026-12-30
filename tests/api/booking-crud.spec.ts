import { test, expect } from '@fixtures/api'
import { adminCredentials, newBooking, updatedBooking } from '@data/bookings'

// One test per behaviour; together they cover the auth → create → update → delete → gone flow.

test('Auth: valid credentials return a token', async ({ bookingApi }) => {
    const response = await bookingApi.auth(adminCredentials)

    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({ token: expect.any(String) })
})

test('Booking: create returns an id and the booking is stored as sent', async ({ bookingApi }) => {
    const response = await bookingApi.create(newBooking)

    // Documented: /apidoc shows `HTTP/1.1 200 OK` for CreateBooking.
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body).toEqual({ bookingid: expect.any(Number), booking: newBooking })
    const stored = await bookingApi.get(body.bookingid)
    expect(stored.status()).toBe(200)
    expect(await stored.json()).toEqual(newBooking)
})

test('Booking: PUT replaces every field', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.update(createdBooking.id, updatedBooking)

    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual(updatedBooking)
    const stored = await bookingApi.get(createdBooking.id)
    expect(stored.status()).toBe(200)
    expect(await stored.json()).toEqual(updatedBooking)
})

test('Booking: PATCH changes only the given field', async ({ bookingApi, createdBooking }) => {
    const expected = { ...createdBooking.booking, totalprice: 333 }

    const response = await bookingApi.patch(createdBooking.id, { totalprice: 333 })

    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual(expected)
    const stored = await bookingApi.get(createdBooking.id)
    expect(stored.status()).toBe(200)
    expect(await stored.json()).toEqual(expected)
})

test('Booking: a deleted booking is no longer found', async ({ bookingApi, createdBooking }) => {
    const response = await bookingApi.delete(createdBooking.id)

    // Documented: /apidoc shows `HTTP/1.1 201 Created` for DeleteBooking.
    expect(response.status()).toBe(201)
    const afterDelete = await bookingApi.get(createdBooking.id)
    expect(afterDelete.status()).toBe(404)
})

// Generated from generator/examples/booking-search/testcase.md
test('Booking: search by first and last name finds the created booking', async ({ bookingApi, createdBooking }) => {
    const { firstname, lastname } = createdBooking.booking

    const response = await bookingApi.search({ firstname, lastname })

    expect(response.status()).toBe(200)
    expect(await response.json()).toContainEqual({ bookingid: createdBooking.id })
    // Each name must really filter: a wrong one leaves the booking out.
    expect(await bookingApi.findIdsByName({ firstname, lastname: `not-${lastname}` })).not.toContain(createdBooking.id)
    expect(await bookingApi.findIdsByName({ firstname: `not-${firstname}`, lastname })).not.toContain(createdBooking.id)
})
