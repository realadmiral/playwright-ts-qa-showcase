/** `id` is SauceDemo's own product id (its cart stores these in localStorage). Prices in dollars. */
export type Product = { id: number; name: string; price: number }

/** Only the catalog test (and the generator examples tied to their cases) names these; other tests take products from the page. */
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
