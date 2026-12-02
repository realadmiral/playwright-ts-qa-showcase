import { test, expect } from '@fixtures/ui'
import { customer, orderTotals, requiredFieldErrors } from '@data/checkout'
import { checkoutComplete } from '@data/messages'
import { priceLabel } from '@data/money'
import { uiUrls } from '@data/routes'

test('Checkout: the order summary shows correct prices', async ({ inventoryPage, seedCart, cartPage, checkoutInfoPage, checkoutOverviewPage }) => {
    await inventoryPage.openCatalog()
    const items = await inventoryPage.firstProducts(2)
    await seedCart(items)

    await cartPage.open()
    await cartPage.checkout()
    await checkoutInfoPage.submit(customer)

    const totals = orderTotals(items)
    await expect(checkoutOverviewPage.itemNames).toHaveText(items.map(({ name }) => name))
    await expect.soft(checkoutOverviewPage.itemPrices).toHaveText(items.map(({ price }) => priceLabel(price)))
    await expect.soft(checkoutOverviewPage.subtotal).toHaveText(totals.subtotal)
    await expect.soft(checkoutOverviewPage.tax).toHaveText(totals.tax)
    await expect.soft(checkoutOverviewPage.total).toHaveText(totals.total)
})

test('Checkout: finishing the order shows the confirmation', async ({ inventoryPage, seedCart, cartPage, checkoutInfoPage, checkoutOverviewPage, checkoutCompletePage }) => {
    await inventoryPage.openCatalog()
    await seedCart(await inventoryPage.firstProducts(1))

    await cartPage.open()
    await cartPage.checkout()
    await checkoutInfoPage.submit(customer)
    await checkoutOverviewPage.finish()

    await expect(checkoutCompletePage.heading).toHaveText(checkoutComplete.header)
})

test('Checkout: each empty required field blocks Continue with its own error', async ({ checkoutInfoPage }) => {
    for (const { field, error } of requiredFieldErrors) {
        await test.step(`${field} empty (fresh form)`, async () => {
            await checkoutInfoPage.open()
            await checkoutInfoPage.submit({ ...customer, [field]: '' })

            await expect(checkoutInfoPage.error).toHaveText(error)
            await expect(checkoutInfoPage.page).toHaveURL(uiUrls.checkoutInfo)
        })
    }
})

// Bug: README.md#bug-2
test('Checkout: Continue is rejected when every field holds only spaces', async ({ checkoutInfoPage }) => {
    await checkoutInfoPage.open()
    await checkoutInfoPage.submit({ firstName: ' ', lastName: ' ', postalCode: ' ' })
    // Marked after the form was filled and submitted: a form that cannot be filled fails for real, but a broken Continue still counts as the bug.
    test.fail()

    await expect(checkoutInfoPage.error).toBeVisible()
    await expect(checkoutInfoPage.page).toHaveURL(uiUrls.checkoutInfo)
})
