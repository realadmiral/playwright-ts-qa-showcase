/** Money is handled in cents so float error never reaches an assertion. */
export const cents = (dollars: number) => Math.round(dollars * 100)
export const asMoney = (amountInCents: number) => `$${(amountInCents / 100).toFixed(2)}`
export const priceLabel = (dollars: number) => asMoney(cents(dollars))
