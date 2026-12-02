import path from 'node:path'
import { test as base, expect } from '@playwright/test'
import { LoginPage } from '@pages/LoginPage'
import { InventoryPage } from '@pages/InventoryPage'
import { CartPage } from '@pages/CartPage'
import { CheckoutInfoPage } from '@pages/CheckoutInfoPage'
import { CheckoutOverviewPage } from '@pages/CheckoutOverviewPage'
import { CheckoutCompletePage } from '@pages/CheckoutCompletePage'
import { users } from '@data/users'
import { Product } from '@data/products'
import { uiRoutes, uiUrls } from '@data/routes'

type PageFixtures = {
    loginPage: LoginPage
    inventoryPage: InventoryPage
    cartPage: CartPage
    checkoutInfoPage: CheckoutInfoPage
    checkoutOverviewPage: CheckoutOverviewPage
    checkoutCompletePage: CheckoutCompletePage
    /** Puts exactly these products in the cart without the UI, so a test doesn't depend on Add to cart working. */
    seedCart: (items: Product[]) => Promise<void>
}

type WorkerFixtures = { authStorageState: string }

export const test = base.extend<PageFixtures, WorkerFixtures>({
    // Logs in once per worker; the SauceDemo session cookie lives 10 min, so the file is rebuilt every run.
    authStorageState: [async ({ browser, playwright }, use, workerInfo) => {
        // The config's testIdAttribute is applied only to test-scoped pages, not to one opened in a worker fixture.
        playwright.selectors.setTestIdAttribute(workerInfo.project.use.testIdAttribute ?? 'data-test')
        const file = path.resolve('.auth', `worker-${workerInfo.parallelIndex}.json`)
        const page = await browser.newPage({ baseURL: workerInfo.project.use.baseURL })
        await new LoginPage(page).loginAs(users.standard)
        await expect(page, 'Login failed in auth fixture').toHaveURL(uiUrls.inventory)
        await page.context().storageState({ path: file })
        await page.close()
        await use(file)
    }, { scope: 'worker' }],
    storageState: ({ authStorageState }, use) => use(authStorageState),

    loginPage: async ({ page }, use) => use(new LoginPage(page)),
    inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
    cartPage: async ({ page }, use) => use(new CartPage(page)),
    checkoutInfoPage: async ({ page }, use) => use(new CheckoutInfoPage(page)),
    checkoutOverviewPage: async ({ page }, use) => use(new CheckoutOverviewPage(page)),
    checkoutCompletePage: async ({ page }, use) => use(new CheckoutCompletePage(page)),

    // SauceDemo keeps the cart in localStorage `cart-contents` as product ids; the next navigation renders it.
    seedCart: async ({ page }, use) => use(async (items) => {
        await page.goto(uiRoutes.inventory)
        await page.evaluate((ids) => localStorage.setItem('cart-contents', JSON.stringify(ids)), items.map(({ id }) => id))
    }),
})

export { expect }

/** Spread into `test.use()` for tests that must start logged out. */
export const loggedOut = { storageState: { cookies: [], origins: [] } }
