import { Product, products } from './products'

export type Customer = { firstName: string; lastName: string; postalCode: string }

export const customer: Customer = { firstName: 'Auto', lastName: 'Tester', postalCode: '01001' }

/** Read from the live "Checkout: Overview" page (item total and tax 2026-12-01, table in AI_WORKLOG.md; total 2026-12-15); the app documents no tax rule. */
export const observedCart: { items: Product[]; subtotal: string; tax: string; total: string } = {
    items: [products.backpack, products.bikeLight],
    subtotal: 'Item total: $39.98',
    tax: 'Tax: $3.20',
    total: 'Total: $43.18',
}

export const blankCustomer: Customer = { firstName: '', lastName: '', postalCode: '' }
export const spacesCustomer: Customer = { firstName: ' ', lastName: ' ', postalCode: ' ' }
