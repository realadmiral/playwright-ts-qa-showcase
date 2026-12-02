// Generated from generator/test-cases/reset-app-state.md — draft, reviewed by a human before use
import { test, expect } from '@fixtures/ui'
import { products } from '@data/products'

test('Cart: Reset App State empties the cart', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.open()
    await inventoryPage.addToCart(products.backpack.name)
    await expect(inventoryPage.header.cartBadge).toHaveText('1')

    await inventoryPage.header.openMenu()
    await inventoryPage.header.resetAppState()

    await expect(inventoryPage.header.cartBadge).toBeHidden()

    await inventoryPage.header.openCart()
    await expect(cartPage.items).toHaveCount(0)
})
