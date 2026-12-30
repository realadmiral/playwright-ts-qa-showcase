import { test, expect } from '@fixtures/ui'
import { priceLabel } from '@data/money'
import { pageTitles } from '@data/messages'
import { products } from '@data/products'
import { uiUrls } from '@data/routes'
import { users } from '@data/users'

test('Cart: an added product is listed with its catalog price', async ({ inventoryPage, cartPage }) => {
    const product = products.backpack
    await inventoryPage.openCatalog()

    await inventoryPage.addToCart(product.name)
    await inventoryPage.header.openCart()

    await expect(cartPage.itemNames).toHaveText([product.name])
    await expect.soft(cartPage.itemPrice(product.name)).toHaveText(priceLabel(product.price))
    await expect.soft(cartPage.itemQuantity(product.name)).toHaveText('1')
    await expect(cartPage.header.cartBadge).toHaveText('1')
})

test('Cart: removing a product updates the list and the badge', async ({ cartPage, seedCart }) => {
    const [first, second] = [products.backpack, products.bikeLight]
    await seedCart([first, second])
    await cartPage.open()
    await expect(cartPage.itemNames).toHaveText([first.name, second.name])

    await cartPage.remove(second.name)

    await expect(cartPage.itemNames).toHaveText([first.name])
    await expect(cartPage.header.cartBadge).toHaveText('1')
})

// Generated from generator/examples/cart-survives-reload/testcase.md
test('Cart: the list and the badge are kept after a page reload', async ({ inventoryPage, cartPage }) => {
    const product = products.backpack
    await inventoryPage.openCatalog()
    await inventoryPage.addToCart(product.name)
    await inventoryPage.header.openCart()
    await expect(cartPage.header.title).toHaveText(pageTitles.cart)
    await expect(cartPage.itemNames).toHaveText([product.name])

    await cartPage.page.reload()

    await expect(cartPage.itemNames).toHaveText([product.name])
    await expect(cartPage.header.cartBadge).toHaveText('1')
})

// Generated from generator/examples/reset-app-state/testcase.md
test('Cart: Reset App State empties the cart', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.openCatalog()
    await inventoryPage.addToCart(products.backpack.name)
    await expect(inventoryPage.header.cartBadge).toHaveText('1')

    await inventoryPage.header.openMenu()
    await inventoryPage.header.resetAppState()

    await expect(inventoryPage.header.cartBadge).toBeHidden()
    await inventoryPage.header.openCart()
    // The catalog and the cart share the item locator: wait for the cart page before counting.
    await expect(cartPage.header.title).toHaveText(pageTitles.cart)
    await expect(cartPage.checkoutButton).toBeVisible()
    await expect(cartPage.items).toHaveCount(0)
})

// Bug: README.md#bug-1
// Outcome-based: any fix (disabled button, a message) passes as long as the user stays on the cart.
test('Cart: an empty cart cannot proceed to checkout', async ({ cartPage }) => {
    await cartPage.open()
    await expect(cartPage.header.title).toHaveText(pageTitles.cart)
    await expect(cartPage.checkoutButton).toBeVisible()
    await expect(cartPage.header.cartBadge).toBeHidden()
    await expect(cartPage.items).toHaveCount(0)
    // Marked only after the preconditions: a broken page must fail for real, not count as the known bug.
    test.fail()

    await cartPage.tryCheckout()

    await expect(cartPage.page).toHaveURL(uiUrls.cart)
    await expect(cartPage.header.title).toHaveText(pageTitles.cart)
})

// Bug: README.md#bug-7
test('Cart: the cart is empty after logging out and logging in again', async ({ inventoryPage, loginPage, cartPage }) => {
    await inventoryPage.openCatalog()
    await inventoryPage.addToCart(products.backpack.name)
    await expect(inventoryPage.header.cartBadge).toHaveText('1')
    await inventoryPage.header.logout()
    await expect(loginPage.loginButton).toBeVisible()
    await loginPage.login(users.standard)
    await expect(inventoryPage.page).toHaveURL(uiUrls.inventory)
    await expect(inventoryPage.list).toBeVisible()
    await inventoryPage.header.openCart()
    // The catalog and the cart share the item locator: wait for the cart page before counting.
    await expect(cartPage.header.title).toHaveText(pageTitles.cart)
    await expect(cartPage.checkoutButton).toBeVisible()
    // Marked only after the preconditions: a failed logout or login must fail for real.
    test.fail()

    await expect(cartPage.items).toHaveCount(0)
    await expect(cartPage.header.cartBadge).toBeHidden()
})
