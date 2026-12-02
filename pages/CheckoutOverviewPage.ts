import { Locator, Page } from '@playwright/test'

export class CheckoutOverviewPage {
    readonly itemNames: Locator
    readonly itemPrices: Locator
    readonly subtotal: Locator
    readonly tax: Locator
    readonly total: Locator
    readonly finishButton: Locator

    constructor(readonly page: Page) {
        this.itemNames = page.getByTestId('inventory-item-name')
        this.itemPrices = page.getByTestId('inventory-item-price')
        this.subtotal = page.getByTestId('subtotal-label')
        this.tax = page.getByTestId('tax-label')
        this.total = page.getByTestId('total-label')
        this.finishButton = page.getByTestId('finish')
    }

    async finish(): Promise<void> {
        await this.finishButton.click()
    }
}
