/** `id` is SauceDemo's own product id (its cart stores these in localStorage). Prices in dollars. */
export type Product = { id: number; name: string; price: number }

/** Names and prices as read from the live catalog on 2026-12-15; the catalog test pins them against the page. Every other test takes its expected values from here. */
export const products = {
    backpack: { id: 4, name: 'Sauce Labs Backpack', price: 29.99 },
    bikeLight: { id: 0, name: 'Sauce Labs Bike Light', price: 9.99 },
    boltTShirt: { id: 1, name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
    fleeceJacket: { id: 5, name: 'Sauce Labs Fleece Jacket', price: 49.99 },
    onesie: { id: 2, name: 'Sauce Labs Onesie', price: 7.99 },
    redTShirt: { id: 3, name: 'Test.allTheThings() T-Shirt (Red)', price: 15.99 },
} satisfies Record<string, Product>

/** The whole catalog in its default (A to Z) display order. */
export const catalog: Product[] = Object.values(products)

/** Visible labels of the sort dropdown. */
export const sortOptions = {
    nameAsc: 'Name (A to Z)',
    nameDesc: 'Name (Z to A)',
    priceAsc: 'Price (low to high)',
    priceDesc: 'Price (high to low)',
} as const

export type SortOption = (typeof sortOptions)[keyof typeof sortOptions]

/** What the page must list after each sort; written out on purpose, so a wrong catalog entry cannot make a sort test agree with it. */
export const sortedNames = {
    asc: ['Sauce Labs Backpack', 'Sauce Labs Bike Light', 'Sauce Labs Bolt T-Shirt', 'Sauce Labs Fleece Jacket', 'Sauce Labs Onesie', 'Test.allTheThings() T-Shirt (Red)'],
    desc: ['Test.allTheThings() T-Shirt (Red)', 'Sauce Labs Onesie', 'Sauce Labs Fleece Jacket', 'Sauce Labs Bolt T-Shirt', 'Sauce Labs Bike Light', 'Sauce Labs Backpack'],
}
// Prices only: two products share $15.99, so their relative order is not defined.
export const sortedPrices = {
    asc: ['$7.99', '$9.99', '$15.99', '$15.99', '$29.99', '$49.99'],
    desc: ['$49.99', '$29.99', '$15.99', '$15.99', '$9.99', '$7.99'],
}
