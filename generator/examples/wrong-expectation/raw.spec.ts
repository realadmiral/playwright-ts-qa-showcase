// Generated from generator/examples/wrong-expectation/testcase.md — draft, reviewed by a human before use
import { test, expect, loggedOut } from '@fixtures/ui'
import { users } from '@data/users'

test.use(loggedOut)

test('Login: empty password is rejected', async ({ loginPage }) => {
    await loginPage.open()

    await loginPage.login({ ...users.standard, password: '' })

    await expect(loginPage.error).toHaveText('Epic sadface: Password is mandatory')
})
