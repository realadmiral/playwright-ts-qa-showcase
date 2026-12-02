import { Locator, Page } from '@playwright/test'
import { Product, SortOption } from '@data/products'
import { priceValue } from '@data/money'
import { uiRoutes } from '@data/routes'
import { HeaderComponent } from './components/HeaderComponent'

export class InventoryPage {
    readonly header: HeaderComponent
    readonly list: Locator
    readonly items: Locator
    readonly itemNames: Locator
    readonly itemPrices: Locator
    readonly sortSelect: Locator

    constructor(readonly page: Page) {
        this.header = new HeaderComponent(page)
        this.list = page.getByTestId('inventory-list')
        this.items = page.getByTestId('inventory-item')
        this.itemNames = page.getByTestId('inventory-item-name')
        this.itemPrices = page.getByTestId('inventory-item-price')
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

    /** The first `count` products as the page shows them — for tests that need "some product", not a particular one. */
    async firstProducts(count: number): Promise<Product[]> {
        const names = await this.itemNames.allTextContents()
        const prices = await this.itemPrices.allTextContents()
        const links = await this.page.getByTestId(/^item-\d+-title-link$/).evaluateAll((els) => els.map((el) => el.getAttribute('data-test') ?? ''))
        return names.slice(0, count).map((name, i) => {
            const id = /^item-(\d+)-/.exec(links[i])?.[1]
            if (id === undefined) throw new Error(`Product "${name}" has no item-<id>-title-link element, found: ${JSON.stringify(links[i])}`)
            return { id: Number(id), name, price: priceValue(prices[i]) / 100 }
        })
    }

    item(name: string): Locator {
        return this.items.filter({ has: this.page.getByTestId('inventory-item-name').getByText(name, { exact: true }) })
    }

    itemPrice(name: string): Locator {
        return this.item(name).getByTestId('inventory-item-price')
    }

    async addToCart(name: string): Promise<void> {
        await this.item(name).getByRole('button', { name: 'Add to cart' }).click()
    }

    async sortBy(option: SortOption): Promise<void> {
        await this.sortSelect.selectOption({ label: option })
    }
}
