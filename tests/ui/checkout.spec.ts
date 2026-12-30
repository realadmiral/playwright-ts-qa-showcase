import { test, expect } from '@fixtures/ui'
import { blankCustomer, customer, observedBackpackCart, observedCart, spacesCustomer } from '@data/checkout'
import { checkoutComplete, checkoutErrors } from '@data/messages'
import { priceLabel } from '@data/money'
import { products } from '@data/products'
import { uiUrls } from '@data/routes'

test('Checkout: the summary of a known cart shows the recorded item total, tax and total', async ({ seedCart, cartPage, checkoutInfoPage, checkoutOverviewPage }) => {
    await seedCart(observedCart.items)

    await cartPage.open()
    await cartPage.checkout()
    await checkoutInfoPage.submit(customer)

    await expect(checkoutOverviewPage.itemNames).toHaveText(observedCart.items.map(({ name }) => name))
    await expect.soft(checkoutOverviewPage.itemPrices).toHaveText(observedCart.items.map(({ price }) => priceLabel(price)))
    await expect.soft(checkoutOverviewPage.subtotal).toHaveText(observedCart.subtotal)
    await expect.soft(checkoutOverviewPage.tax).toHaveText(observedCart.tax)
    await expect.soft(checkoutOverviewPage.total).toHaveText(observedCart.total)
})

test('Checkout: the order contains only the remaining product when the other one is removed from the cart', async ({ inventoryPage, cartPage, checkoutInfoPage, checkoutOverviewPage }) => {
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
    await expect.soft(checkoutOverviewPage.subtotal).toHaveText(observedBackpackCart.subtotal)
    await expect.soft(checkoutOverviewPage.tax).toHaveText(observedBackpackCart.tax)
    await expect.soft(checkoutOverviewPage.total).toHaveText(observedBackpackCart.total)
})

test('Checkout: finishing the order shows the confirmation', async ({ seedCart, cartPage, checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage }) => {
    await seedCart([products.backpack])

    await cartPage.open()
    await cartPage.checkout()
    await checkoutInfoPage.submit(customer)
    await checkoutOverviewPage.finish()

    await expect(checkoutCompletePage.heading).toHaveText(checkoutComplete.header)
})

test('Checkout: Continue with an empty first name shows its error and stays on the form', async ({ seedCart, cartPage, checkoutInfoPage }) => {
    await seedCart([products.backpack])
    await cartPage.open()
    await cartPage.checkout()

    await checkoutInfoPage.submit({ ...customer, firstName: '' })

    await expect(checkoutInfoPage.error).toHaveText(checkoutErrors.firstNameRequired)
    await expect(checkoutInfoPage.page).toHaveURL(uiUrls.checkoutInfo)
})

test('Checkout: Continue with an empty last name shows its error and stays on the form', async ({ seedCart, cartPage, checkoutInfoPage }) => {
    await seedCart([products.backpack])
    await cartPage.open()
    await cartPage.checkout()

    await checkoutInfoPage.submit({ ...customer, lastName: '' })

    await expect(checkoutInfoPage.error).toHaveText(checkoutErrors.lastNameRequired)
    await expect(checkoutInfoPage.page).toHaveURL(uiUrls.checkoutInfo)
})

test('Checkout: Continue with an empty postal code shows its error and stays on the form', async ({ seedCart, cartPage, checkoutInfoPage }) => {
    await seedCart([products.backpack])
    await cartPage.open()
    await cartPage.checkout()

    await checkoutInfoPage.submit({ ...customer, postalCode: '' })

    await expect(checkoutInfoPage.error).toHaveText(checkoutErrors.postalCodeRequired)
    await expect(checkoutInfoPage.page).toHaveURL(uiUrls.checkoutInfo)
})

// Bug: README.md#bug-2
test('Checkout: Continue is rejected when every field holds only spaces', async ({ seedCart, cartPage, checkoutInfoPage }) => {
    await seedCart([products.backpack])
    await cartPage.open()
    await cartPage.checkout()
    // Control: an empty form is rejected, so Continue is processed and the validation exists.
    await checkoutInfoPage.submit(blankCustomer)
    await expect(checkoutInfoPage.error).toHaveText(checkoutErrors.firstNameRequired)
    await checkoutInfoPage.submit(spacesCustomer)
    // Marked after the control: a form that cannot be filled or a dropped click leaves the error in place and fails for real.
    test.fail()

    await expect(checkoutInfoPage.error).toHaveText(checkoutErrors.firstNameRequired)
    await expect(checkoutInfoPage.page).toHaveURL(uiUrls.checkoutInfo)
})
