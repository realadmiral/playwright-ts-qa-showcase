import { Product, products } from './products'

export type Customer = { firstName: string; lastName: string; postalCode: string }

type ObservedCart = { items: Product[]; subtotal: string; tax: string; total: string }

export const customer: Customer = { firstName: 'Auto', lastName: 'Tester', postalCode: '01001' }

/** Read from the live "Checkout: Overview" page (item total and tax 2026-12-01, table in AI_WORKLOG.md; total 2026-12-15); the app documents no tax rule. */
export const observedCart: ObservedCart = {
    items: [products.backpack, products.bikeLight],
    subtotal: 'Item total: $39.98',
    tax: 'Tax: $3.20',
    total: 'Total: $43.18',
}

/** The same page with only the Backpack (tax 2026-12-01, table in AI_WORKLOG.md; total 2026-12-30). */
export const observedBackpackCart: ObservedCart = {
    items: [products.backpack],
    subtotal: 'Item total: $29.99',
    tax: 'Tax: $2.40',
    total: 'Total: $32.39',
}

export const blankCustomer: Customer = { firstName: '', lastName: '', postalCode: '' }
export const spacesCustomer: Customer = { firstName: ' ', lastName: ' ', postalCode: ' ' }
