// Generated from generator/test-cases/empty-password.md — draft, review it before use
import { test, expect, loggedOut } from '@fixtures/ui'
import { users } from '@data/users'
import { loginErrors } from '@data/messages'

test.use(loggedOut)

test('Login: empty password is rejected with an error', async ({ loginPage }) => {
    await loginPage.open()

    await loginPage.login({ ...users.standard, password: '' })

    await expect(loginPage.error).toHaveText(loginErrors.passwordRequired)
    await expect(loginPage.loginButton).toBeVisible()
})
