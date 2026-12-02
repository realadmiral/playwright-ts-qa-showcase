// Generated from generator/test-cases/empty-password.md — draft, reviewed by a human before use
import { test, expect, loggedOut } from '@fixtures/ui'
import { users } from '@data/users'
import { loginErrors } from '@data/messages'

test.use(loggedOut)

test('Login: empty password is rejected with a required-password error', async ({ loginPage }) => {
    await loginPage.open()

    await loginPage.login({ username: users.standard.username, password: '' })

    await expect(loginPage.error).toHaveText(loginErrors.passwordRequired)
    await expect(loginPage.loginButton).toBeVisible()
})
