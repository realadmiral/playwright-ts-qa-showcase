import { asMoney, cents } from './money'
import { checkoutErrors } from './messages'
import { Product } from './products'

export type Customer = { firstName: string; lastName: string; postalCode: string }

export const customer: Customer = { firstName: 'Auto', lastName: 'Tester', postalCode: '01001' }

/** Each required field and the error shown when it is left empty. */
export const requiredFieldErrors: { field: keyof Customer; error: string }[] = [
    { field: 'firstName', error: checkoutErrors.firstNameRequired },
    { field: 'lastName', error: checkoutErrors.lastNameRequired },
    { field: 'postalCode', error: checkoutErrors.postalCodeRequired },
]

/** Observed on 9 carts (2026-12-01, table in AI_WORKLOG.md): tax = 8% of the item total, rounded to the nearest cent. The app documents no rule. */
export const TAX_RATE = 0.08

/** The three summary lines the order overview must show for these products. */
export function orderTotals(items: Product[]): { subtotal: string; tax: string; total: string } {
    const subtotal = items.reduce((sum, { price }) => sum + cents(price), 0)
    const tax = Math.round(subtotal * TAX_RATE)
    return { subtotal: `Item total: ${asMoney(subtotal)}`, tax: `Tax: ${asMoney(tax)}`, total: `Total: ${asMoney(subtotal + tax)}` }
}
