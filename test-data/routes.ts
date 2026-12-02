/** Every route and URL pattern lives here — no literal paths in Page Objects, fixtures or tests. */
export const uiRoutes = {
    login: '/',
    inventory: '/inventory.html',
    cart: '/cart.html',
    checkoutInfo: '/checkout-step-one.html',
}

/** For toHaveURL / waitForURL. */
export const uiUrls = {
    inventory: /\/inventory\.html$/,
    checkoutInfo: /checkout-step-one/,
}

export const apiRoutes = {
    auth: '/auth',
    bookings: '/booking',
    booking: (id: number) => `/booking/${id}`,
}
