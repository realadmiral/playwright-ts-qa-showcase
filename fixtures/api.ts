import { test as base, expect } from '@playwright/test'
import { BookingApi } from './BookingApi'
import { Booking, adminCredentials, newBooking } from '@data/bookings'
import { apiRoutes } from '@data/routes'

type TestFixtures = { bookingApi: BookingApi; createdBooking: { id: number; booking: Booking } }
type WorkerFixtures = { authToken: string }

export const test = base.extend<TestFixtures, WorkerFixtures>({
    authToken: [async ({ playwright }, use, workerInfo) => {
        const { baseURL, extraHTTPHeaders } = workerInfo.project.use
        const request = await playwright.request.newContext({ baseURL, extraHTTPHeaders })
        const body = await request.post(apiRoutes.auth, { data: adminCredentials })
            .then((response) => response.json())
            .finally(() => request.dispose())
        expect(body.token, `Auth failed in fixture: ${JSON.stringify(body)}`).toEqual(expect.any(String))
        await use(body.token)
    }, { scope: 'worker' }],

    // Deletes whatever the test created and did not delete itself — the sandbox is shared and public.
    bookingApi: async ({ request, authToken }, use, testInfo) => {
        const api = new BookingApi(request, authToken)
        await use(api)
        for (const id of [...api.createdIds]) {
            const response = await api.delete(id)
            if (!response.ok()) testInfo.annotations.push({ type: 'cleanup', description: `booking ${id} was not deleted (HTTP ${response.status()})` })
        }
    },

    // A fresh booking per test, so update/delete tests never depend on a create test having run first.
    createdBooking: async ({ bookingApi }, use) => {
        const response = await bookingApi.create(newBooking)
        expect(response.status(), 'Booking setup failed in fixture').toBe(200)
        const { bookingid } = await response.json()
        await use({ id: bookingid, booking: newBooking })
    },
})

export { expect }
