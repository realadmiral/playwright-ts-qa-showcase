// Generated from generator/test-cases/booking-search.md — draft, reviewed by a human before use
import { test, expect } from '@fixtures/api'

test('Booking: search by first and last name finds the created booking', async ({ bookingApi, createdBooking }) => {
    const { firstname, lastname } = createdBooking.booking

    const response = await bookingApi.search({ firstname, lastname })

    expect(response.status()).toBe(200)
    expect(await response.json()).toContainEqual({ bookingid: createdBooking.id })
})
