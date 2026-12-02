import { requireEnv } from './env'

type BookingDates = { checkin: string; checkout: string }

export type Booking = {
    firstname: string
    lastname: string
    totalprice: number
    depositpaid: boolean
    bookingdates: BookingDates
    additionalneeds?: string
}

export const adminCredentials = { username: requireEnv('BOOKER_USERNAME'), password: requireEnv('BOOKER_PASSWORD') }

export const newBooking: Booking = {
    firstname: 'Auto',
    lastname: 'Tester',
    totalprice: 111,
    depositpaid: true,
    bookingdates: { checkin: '2027-01-01', checkout: '2027-01-05' },
    additionalneeds: 'Breakfast',
}

export const updatedBooking: Booking = {
    firstname: 'AutoUpdated',
    lastname: 'Tester',
    totalprice: 222,
    depositpaid: false,
    bookingdates: { checkin: '2027-02-01', checkout: '2027-02-03' },
    additionalneeds: 'Lunch',
}

/** An id far above anything the shared sandbox creates. */
export const NONEXISTENT_BOOKING_ID = 999_999_999

export const INVALID_TOKEN = 'invalid-token'
