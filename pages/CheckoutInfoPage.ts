import { Locator, Page } from '@playwright/test'
import { Customer } from '@data/checkout'
import { uiRoutes } from '@data/routes'

export class CheckoutInfoPage {
    readonly firstNameInput: Locator
    readonly lastNameInput: Locator
    readonly postalCodeInput: Locator
    readonly continueButton: Locator
    readonly error: Locator

    constructor(readonly page: Page) {
        this.firstNameInput = page.getByTestId('firstName')
        this.lastNameInput = page.getByTestId('lastName')
        this.postalCodeInput = page.getByTestId('postalCode')
        this.continueButton = page.getByTestId('continue')
        this.error = page.getByTestId('error')
    }

    async open(): Promise<void> {
        await this.page.goto(uiRoutes.checkoutInfo)
    }

    async fill(customer: Customer): Promise<void> {
        await this.firstNameInput.fill(customer.firstName)
        await this.lastNameInput.fill(customer.lastName)
        await this.postalCodeInput.fill(customer.postalCode)
    }

    async submit(customer: Customer): Promise<void> {
        await this.fill(customer)
        await this.continueButton.click()
    }
}
