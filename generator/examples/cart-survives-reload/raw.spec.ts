// Generated from generator/test-cases/cart-survives-reload.md — draft, reviewed by a human before use
import { test, expect } from '@fixtures/ui'
import { products } from '@data/products'

test('Cart: contents and badge are kept after the page is reloaded', async ({ inventoryPage, cartPage }) => {
    const { backpack } = products
    await inventoryPage.open()
    await inventoryPage.addToCart(backpack.name)
    await inventoryPage.header.openCart()
    // Precondition: the cart page is reached with the product before the reload.
    await expect(cartPage.itemNames).toHaveText([backpack.name])

    await cartPage.page.reload()

    await expect(cartPage.itemNames).toHaveText([backpack.name])
    await expect(cartPage.header.cartBadge).toHaveText('1')
})
