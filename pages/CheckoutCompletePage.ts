import { Locator, Page } from '@playwright/test'
import { HeaderComponent } from './components/HeaderComponent'

export class CheckoutCompletePage {
    readonly header: HeaderComponent
    readonly heading: Locator

    constructor(readonly page: Page) {
        this.header = new HeaderComponent(page)
        this.heading = page.getByTestId('complete-header')
    }
}
