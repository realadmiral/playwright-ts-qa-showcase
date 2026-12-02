import { Locator, Page } from '@playwright/test'
import { User } from '@data/users'
import { uiRoutes } from '@data/routes'

export class LoginPage {
    readonly usernameInput: Locator
    readonly passwordInput: Locator
    readonly loginButton: Locator
    readonly error: Locator

    constructor(readonly page: Page) {
        this.usernameInput = page.getByTestId('username')
        this.passwordInput = page.getByTestId('password')
        this.loginButton = page.getByTestId('login-button')
        this.error = page.getByTestId('error')
    }

    async open(): Promise<void> {
        await this.page.goto(uiRoutes.login)
    }

    async login({ username, password }: User): Promise<void> {
        await this.usernameInput.fill(username)
        await this.passwordInput.fill(password)
        await this.loginButton.click()
    }

    async loginAs(user: User): Promise<void> {
        await this.open()
        await this.login(user)
    }
}
