Type: UI
Title: Removing the only product empties the cart
Source: "After removing, the product disappears and the badge is updated."
Priority: medium, a leftover badge misleads the user about what is in the cart
Suggestion: automate, the existing test removes one of two products
Pages: /inventory.html, /cart.html
Session: logged-in
Steps:
1. Open the product catalog
2. Click "Add to cart" on the Sauce Labs Backpack and check that the cart badge shows 1
3. Click the cart icon in the header and check that the cart lists only the Sauce Labs Backpack
4. Click "Remove" on the Sauce Labs Backpack in the cart
Expected:
- The cart page lists no items
- The cart badge is not shown
