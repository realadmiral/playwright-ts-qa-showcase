export const loginErrors = {
    usernameRequired: 'Epic sadface: Username is required',
    passwordRequired: 'Epic sadface: Password is required',
    lockedOut: 'Epic sadface: Sorry, this user has been locked out.',
    wrongCredentials: 'Epic sadface: Username and password do not match any user in this service',
    inventoryRequiresLogin: "Epic sadface: You can only access '/inventory.html' when you are logged in.",
} as const

export const checkoutErrors = {
    firstNameRequired: 'Error: First Name is required',
    lastNameRequired: 'Error: Last Name is required',
    postalCodeRequired: 'Error: Postal Code is required',
} as const

export const pageTitles = { inventory: 'Products', cart: 'Your Cart' } as const

export const checkoutComplete = { header: 'Thank you for your order!' } as const
