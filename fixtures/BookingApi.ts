import { APIRequestContext, APIResponse } from '@playwright/test'
import { apiRoutes } from '@data/routes'
import { Booking } from '@data/bookings'

type NameFilter = { firstname?: string; lastname?: string }

/** Thin client over Restful-Booker. Bodies are `unknown` so negative tests can send invalid payloads. */
export class BookingApi {
    constructor(
        private readonly request: APIRequestContext,
        private readonly token?: string,
        /** Shared between clones so the fixture can delete everything a test created. */
        readonly createdIds: Set<number> = new Set(),
    ) {}

    /** Same client with another token (or none) — for 401/403 cases. */
    withToken(token?: string): BookingApi {
        return new BookingApi(this.request, token, this.createdIds)
    }

    async auth(credentials: { username: string; password: string }): Promise<APIResponse> {
        return this.request.post(apiRoutes.auth, { data: credentials })
    }

    async create(booking: unknown, headers?: Record<string, string>): Promise<APIResponse> {
        const response = await this.request.post(apiRoutes.bookings, { data: booking, headers })
        if (response.ok()) this.createdIds.add((await response.json()).bookingid)
        return response
    }

    async search(name: NameFilter): Promise<APIResponse> {
        return this.request.get(apiRoutes.bookings, { params: name })
    }

    async findIdsByName(name: NameFilter): Promise<number[]> {
        const response = await this.search(name)
        const found: { bookingid: number }[] = await response.json()
        return found.map(({ bookingid }) => bookingid)
    }

    /** Positive control for "nothing was stored" checks: creates the booking and says whether the very same search filter finds it. */
    async searchFindsNewBooking(booking: Booking, filter: NameFilter): Promise<boolean> {
        const response = await this.create(booking)
        if (response.status() !== 200) return false
        return (await this.findIdsByName(filter)).includes((await response.json()).bookingid)
    }

    /** Registers ids the client could not see itself (e.g. created by a request that returned an error). */
    track(ids: number[]): void {
        for (const id of ids) this.createdIds.add(id)
    }

    async get(id: number): Promise<APIResponse> {
        return this.request.get(apiRoutes.booking(id))
    }

    async update(id: number, booking: unknown): Promise<APIResponse> {
        return this.request.put(apiRoutes.booking(id), { data: booking, headers: this.authHeader() })
    }

    async patch(id: number, fields: unknown): Promise<APIResponse> {
        return this.request.patch(apiRoutes.booking(id), { data: fields, headers: this.authHeader() })
    }

    async delete(id: number): Promise<APIResponse> {
        const response = await this.request.delete(apiRoutes.booking(id), { headers: this.authHeader() })
        if (response.ok()) this.createdIds.delete(id)
        return response
    }

    private authHeader(): Record<string, string> {
        return this.token ? { Cookie: `token=${this.token}` } : {}
    }
}
