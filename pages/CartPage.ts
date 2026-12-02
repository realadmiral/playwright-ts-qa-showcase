import { Locator, Page } from '@playwright/test'
import { uiRoutes } from '@data/routes'
import { HeaderComponent } from './components/HeaderComponent'

export class CartPage {
    readonly header: HeaderComponent
    readonly items: Locator
    readonly itemNames: Locator
    readonly checkoutButton: Locator

    constructor(readonly page: Page) {
        this.header = new HeaderComponent(page)
        this.items = page.getByTestId('inventory-item')
        this.itemNames = page.getByTestId('inventory-item-name')
        this.checkoutButton = page.getByTestId('checkout')
    }

    async open(): Promise<void> {
        await this.page.goto(uiRoutes.cart)
    }

    item(name: string): Locator {
        return this.items.filter({ has: this.page.getByTestId('inventory-item-name').getByText(name, { exact: true }) })
    }

    itemPrice(name: string): Locator {
        return this.item(name).getByTestId('inventory-item-price')
    }

    itemQuantity(name: string): Locator {
        return this.item(name).getByTestId('item-quantity')
    }

    async remove(name: string): Promise<void> {
        await this.item(name).getByRole('button', { name: 'Remove' }).click()
    }

    async checkout(): Promise<void> {
        await this.checkoutButton.click()
    }
}
