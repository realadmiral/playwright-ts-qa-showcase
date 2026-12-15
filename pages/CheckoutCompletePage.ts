import { Locator, Page } from '@playwright/test'

export class CheckoutCompletePage {
    readonly heading: Locator

    constructor(readonly page: Page) {
        this.heading = page.getByTestId('complete-header')
    }
}
