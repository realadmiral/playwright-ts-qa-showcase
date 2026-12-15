import { Locator, Page } from '@playwright/test'
import { SortOption } from '@data/products'
import { uiRoutes } from '@data/routes'
import { HeaderComponent } from './components/HeaderComponent'

export class InventoryPage {
    readonly header: HeaderComponent
    readonly list: Locator
    readonly items: Locator
    readonly itemNames: Locator
    readonly itemPrices: Locator
    readonly addToCartButtons: Locator
    readonly sortSelect: Locator

    constructor(readonly page: Page) {
        this.header = new HeaderComponent(page)
        this.list = page.getByTestId('inventory-list')
        this.items = page.getByTestId('inventory-item')
        this.itemNames = page.getByTestId('inventory-item-name')
        this.itemPrices = page.getByTestId('inventory-item-price')
        this.addToCartButtons = this.items.getByRole('button', { name: 'Add to cart' })
        this.sortSelect = page.getByTestId('product-sort-container')
    }

    async open(): Promise<void> {
        await this.page.goto(uiRoutes.inventory)
    }

    /** Opens the catalog and waits until the product list is rendered (open() alone is also used without a session). */
    async openCatalog(): Promise<void> {
        await this.open()
        await this.list.waitFor()
    }

    /** The product card with exactly this name. */
    item(name: string): Locator {
        return this.items.filter({ has: this.page.getByTestId('inventory-item-name').getByText(name, { exact: true }) })
    }

    async addToCart(name: string): Promise<void> {
        await this.item(name).getByRole('button', { name: 'Add to cart' }).click()
    }

    async sortBy(option: SortOption): Promise<void> {
        await this.sortSelect.selectOption({ label: option })
    }
}
