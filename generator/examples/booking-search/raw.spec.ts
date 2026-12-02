// Generated from generator/test-cases/booking-search.md — draft, reviewed by a human before use
import { test, expect } from '@fixtures/api'

test('Booking search: searching by first and last name finds the booking just created', async ({ bookingApi, createdBooking }) => {
    const { firstname, lastname } = createdBooking.booking

    const response = await bookingApi.search({ firstname, lastname })

    expect(response.status()).toBe(200)
    const found: { bookingid: number }[] = await response.json()
    expect(found).toContainEqual({ bookingid: createdBooking.id })
}) 
