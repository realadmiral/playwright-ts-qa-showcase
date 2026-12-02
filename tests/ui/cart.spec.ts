import { test, expect } from '@fixtures/ui'
import { priceLabel } from '@data/money'

test('Cart: an added product is listed with the price from the catalog', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.openCatalog()
    const [product] = await inventoryPage.firstProducts(1)

    await inventoryPage.addToCart(product.name)
    await inventoryPage.header.openCart()

    await expect(cartPage.itemNames).toHaveText([product.name])
    await expect.soft(cartPage.itemPrice(product.name)).toHaveText(priceLabel(product.price))
    await expect.soft(cartPage.itemQuantity(product.name)).toHaveText('1')
    await expect(cartPage.header.cartBadge).toHaveText('1')
})

test('Cart: removing a product updates the list and the badge', async ({ inventoryPage, cartPage, seedCart }) => {
    await inventoryPage.openCatalog()
    const [first, second] = await inventoryPage.firstProducts(2)
    await seedCart([first, second])
    await cartPage.open()
    await expect(cartPage.itemNames).toHaveText([first.name, second.name])

    await cartPage.remove(second.name)

    await expect(cartPage.itemNames).toHaveText([first.name])
    await expect(cartPage.header.cartBadge).toHaveText('1')
})

// Bug: README.md#bug-1
// Covers only the "disabled button" fix (a post-click check races the navigation); another fix keeps it red.
test('Cart: Checkout button is disabled when the cart is empty', async ({ cartPage }) => {
    await cartPage.open()
    await expect(cartPage.checkoutButton).toBeVisible()
    await expect(cartPage.items).toHaveCount(0)
    // Marked only after the preconditions: a broken page must fail for real, not count as the known bug.
    test.fail()

    await expect(cartPage.checkoutButton).toBeDisabled()
})
