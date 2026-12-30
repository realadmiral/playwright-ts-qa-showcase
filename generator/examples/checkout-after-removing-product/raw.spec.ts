// Generated from generator/test-cases/checkout-after-removing-product.md — draft, reviewed by a human before use
import { test, expect } from '@fixtures/ui'
import { customer } from '@data/checkout'
import { products } from '@data/products'

test('Checkout: the order contains only the remaining product when the other one is removed from the cart', async ({
    inventoryPage,
    cartPage,
    checkoutInfoPage,
    checkoutOverviewPage,
}) => {
    const [kept, removed] = [products.backpack, products.bikeLight]
    await inventoryPage.openCatalog()
    await inventoryPage.addToCart(kept.name)
    await inventoryPage.addToCart(removed.name)
    await inventoryPage.header.openCart()
    await expect(cartPage.itemNames).toHaveText([kept.name, removed.name])

    await cartPage.remove(removed.name)
    await expect(cartPage.itemNames).toHaveText([kept.name])
    await cartPage.checkout()
    await checkoutInfoPage.submit(customer)

    await expect(checkoutOverviewPage.itemNames).toHaveText([kept.name])
    await expect(checkoutOverviewPage.subtotal).toHaveText('Item total: $29.99')
})
