import { test, expect, loggedOut } from '@fixtures/ui'
import { rejectedLogins, users } from '@data/users'
import { loginErrors, pageTitles } from '@data/messages'
import { uiUrls } from '@data/routes'

test.describe('logged out', () => {
    test.use(loggedOut)

    test('Login: standard user lands on the Products page', async ({ loginPage, inventoryPage }) => {
        await loginPage.loginAs(users.standard)

        await expect(loginPage.page).toHaveURL(uiUrls.inventory)
        await expect(inventoryPage.header.title).toHaveText(pageTitles.inventory)
    })

    test('Login: rejected credentials show the matching error and keep the user on the login page', async ({ loginPage }) => {
        for (const { case: name, user, error } of rejectedLogins) {
            await test.step(name, async () => {
                await loginPage.loginAs(user)

                await expect(loginPage.error).toHaveText(error)
                await expect(loginPage.loginButton).toBeVisible()
            })
        }
    })

    test('Login: opening the catalog without a session shows an access error', async ({ inventoryPage, loginPage }) => {
        await inventoryPage.open()

        await expect(loginPage.error).toHaveText(loginErrors.inventoryRequiresLogin)
        await expect(loginPage.loginButton).toBeVisible()
        await expect(inventoryPage.items).toHaveCount(0)
    })
})

test('Logout: ends the session and the catalog is no longer reachable', async ({ inventoryPage, loginPage }) => {
    await inventoryPage.open()
    await expect(inventoryPage.header.title).toHaveText(pageTitles.inventory)

    await inventoryPage.header.logout()

    await expect(loginPage.loginButton).toBeVisible()
    await inventoryPage.open()
    await expect(loginPage.error).toHaveText(loginErrors.inventoryRequiresLogin)
})
