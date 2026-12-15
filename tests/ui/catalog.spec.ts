import { test, expect } from '@fixtures/ui'
import { catalog, sortOptions, sortedNames, sortedPrices } from '@data/products'
import { priceLabel } from '@data/money'

const names = catalog.map(({ name }) => name)

test('Catalog: shows every product with its name, price and an Add to cart button', async ({ inventoryPage }) => {
    await inventoryPage.openCatalog()

    await expect(inventoryPage.itemNames).toHaveText(names)
    await expect.soft(inventoryPage.itemPrices).toHaveText(catalog.map(({ price }) => priceLabel(price)))
    await expect(inventoryPage.addToCartButtons).toHaveCount(catalog.length)
})

// Expected orders come from the known catalog (test-data); the catalog test above pins that data against the page.
// Each test starts from another order and proves the list is NOT yet in the target order, so a selection that does nothing fails instead of passing.
test('Sorting: Name (A to Z) orders the whole list', async ({ inventoryPage }) => {
    await inventoryPage.openCatalog()
    await inventoryPage.sortBy(sortOptions.priceDesc)
    await expect(inventoryPage.itemNames).not.toHaveText(sortedNames.asc)

    await inventoryPage.sortBy(sortOptions.nameAsc)

    await expect(inventoryPage.itemNames).toHaveText(sortedNames.asc)
})

test('Sorting: Name (Z to A) orders the whole list', async ({ inventoryPage }) => {
    await inventoryPage.openCatalog()
    await inventoryPage.sortBy(sortOptions.priceAsc)
    await expect(inventoryPage.itemNames).not.toHaveText(sortedNames.desc)

    await inventoryPage.sortBy(sortOptions.nameDesc)

    await expect(inventoryPage.itemNames).toHaveText(sortedNames.desc)
})

test('Sorting: Price (low to high) orders the whole list', async ({ inventoryPage }) => {
    await inventoryPage.openCatalog()
    await inventoryPage.sortBy(sortOptions.nameDesc)
    await expect(inventoryPage.itemPrices).not.toHaveText(sortedPrices.asc)

    await inventoryPage.sortBy(sortOptions.priceAsc)

    await expect(inventoryPage.itemPrices).toHaveText(sortedPrices.asc)
})

test('Sorting: Price (high to low) orders the whole list', async ({ inventoryPage }) => {
    await inventoryPage.openCatalog()
    await inventoryPage.sortBy(sortOptions.nameDesc)
    await expect(inventoryPage.itemPrices).not.toHaveText(sortedPrices.desc)

    await inventoryPage.sortBy(sortOptions.priceDesc)

    await expect(inventoryPage.itemPrices).toHaveText(sortedPrices.desc)
})
