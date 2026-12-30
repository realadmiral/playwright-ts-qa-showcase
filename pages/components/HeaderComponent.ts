import { Locator, Page } from '@playwright/test'

export class HeaderComponent {
    readonly title: Locator
    readonly cartLink: Locator
    readonly cartBadge: Locator
    readonly menuButton: Locator
    readonly logoutLink: Locator
    readonly resetLink: Locator

    constructor(readonly page: Page) {
        this.title = page.getByTestId('title')
        this.cartLink = page.getByTestId('shopping-cart-link')
        this.cartBadge = page.getByTestId('shopping-cart-badge')
        this.menuButton = page.getByRole('button', { name: 'Open Menu' })
        this.logoutLink = page.getByTestId('logout-sidebar-link')
        this.resetLink = page.getByTestId('reset-sidebar-link')
    }

    async openCart(): Promise<void> {
        await this.cartLink.click()
    }

    /** Public only for the generator example generator/examples/reset-app-state; otherwise reached through logout(). */
    async openMenu(): Promise<void> {
        await this.menuButton.click()
    }

    async logout(): Promise<void> {
        await this.openMenu()
        await this.logoutLink.click()
    }

    /** The menu must already be open. Used only by the generator example generator/examples/reset-app-state (together with `resetLink`). */
    async resetAppState(): Promise<void> {
        await this.resetLink.click()
    }
}
