import { test, expect } from '@fixtures/ui'
import { catalog, sortOptions } from '@data/products'
import { priceLabel, priceValue } from '@data/money'

const names = catalog.map(({ name }) => name)

test('Catalog: shows every product with its name, price and an Add to cart button', async ({ inventoryPage }) => {
    await inventoryPage.openCatalog()

    await expect(inventoryPage.itemNames).toHaveText(names)
    await expect.soft(inventoryPage.itemPrices).toHaveText(catalog.map(({ price }) => priceLabel(price)))
    await expect(inventoryPage.items.getByRole('button', { name: 'Add to cart' })).toHaveCount(catalog.length)
})

// Sorting is checked against the page's own list read before the change, so these tests don't depend on which products exist.
// Each step proves the list is NOT yet in the target order, so a selection that does nothing fails instead of passing.
const byName = { asc: (a: string, b: string) => a.localeCompare(b), desc: (a: string, b: string) => b.localeCompare(a) }
const byPrice = { asc: (a: string, b: string) => priceValue(a) - priceValue(b), desc: (a: string, b: string) => priceValue(b) - priceValue(a) }

test('Sorting: by name, both directions', async ({ inventoryPage }) => {
    await test.step(sortOptions.nameDesc, async () => {
        await inventoryPage.openCatalog()
        const expected = (await inventoryPage.itemNames.allTextContents()).sort(byName.desc)

        await expect(inventoryPage.itemNames).not.toHaveText(expected)
        await inventoryPage.sortBy(sortOptions.nameDesc)
        await expect.soft(inventoryPage.itemNames).toHaveText(expected)
    })

    // The default order is A to Z, so this step starts from a price sort instead.
    await test.step(sortOptions.nameAsc, async () => {
        await inventoryPage.openCatalog()
        await inventoryPage.sortBy(sortOptions.priceDesc)
        const expected = (await inventoryPage.itemNames.allTextContents()).sort(byName.asc)

        await expect(inventoryPage.itemNames).not.toHaveText(expected)
        await inventoryPage.sortBy(sortOptions.nameAsc)
        await expect.soft(inventoryPage.itemNames).toHaveText(expected)
    })
})

// Prices are compared, not names: products with the same price may come in any order.
test('Sorting: by price, both directions', async ({ inventoryPage }) => {
    await test.step(sortOptions.priceAsc, async () => {
        await inventoryPage.openCatalog()
        const expected = (await inventoryPage.itemPrices.allTextContents()).sort(byPrice.asc)

        await expect(inventoryPage.itemPrices).not.toHaveText(expected)
        await inventoryPage.sortBy(sortOptions.priceAsc)
        await expect.soft(inventoryPage.itemPrices).toHaveText(expected)
    })

    await test.step(sortOptions.priceDesc, async () => {
        await inventoryPage.openCatalog()
        const expected = (await inventoryPage.itemPrices.allTextContents()).sort(byPrice.desc)

        await expect(inventoryPage.itemPrices).not.toHaveText(expected)
        await inventoryPage.sortBy(sortOptions.priceDesc)
        await expect.soft(inventoryPage.itemPrices).toHaveText(expected)
    })
})
