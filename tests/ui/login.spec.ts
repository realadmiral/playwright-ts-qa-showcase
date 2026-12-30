import { test, expect, loggedOut } from '@fixtures/ui'
import { users } from '@data/users'
import { loginErrors, pageTitles } from '@data/messages'
import { uiUrls } from '@data/routes'

test.describe('logged out', () => {
    test.use(loggedOut)

    test('Login: standard user lands on the Products page', async ({ loginPage, inventoryPage }) => {
        await loginPage.loginAs(users.standard)

        await expect(loginPage.page).toHaveURL(uiUrls.inventory)
        await expect(inventoryPage.header.title).toHaveText(pageTitles.inventory)
    })

    test('Login: a locked-out user is rejected with its error and stays on the login page', async ({ loginPage }) => {
        await loginPage.loginAs(users.lockedOut)

        await expect(loginPage.error).toHaveText(loginErrors.lockedOut)
        await expect(loginPage.loginButton).toBeVisible()
    })

    test('Login: a wrong password is rejected with its error and stays on the login page', async ({ loginPage }) => {
        await loginPage.loginAs(users.wrongPassword)

        await expect(loginPage.error).toHaveText(loginErrors.wrongCredentials)
        await expect(loginPage.loginButton).toBeVisible()
    })

    test('Login: an empty username is rejected with its error and stays on the login page', async ({ loginPage }) => {
        await loginPage.loginAs(users.noUsername)

        await expect(loginPage.error).toHaveText(loginErrors.usernameRequired)
        await expect(loginPage.loginButton).toBeVisible()
    })

    // Generated from generator/examples/empty-password/testcase.md
    test('Login: an empty password is rejected with its error and stays on the login page', async ({ loginPage }) => {
        await loginPage.loginAs(users.noPassword)

        await expect(loginPage.error).toHaveText(loginErrors.passwordRequired)
        await expect(loginPage.loginButton).toBeVisible()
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
