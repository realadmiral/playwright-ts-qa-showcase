Type: UI
Title: After one of two products is removed from the cart, the order contains only the remaining one
Source: "The order contains only the products that remain." (owner's answer, 2026-12-30)
Priority: high, the customer could order a product they removed
Suggestion: automate, no test goes from removing a product to checkout
Pages: /inventory.html, /cart.html
Session: logged-in
Steps:
1. Open the product catalog
2. Add the Sauce Labs Backpack to the cart
3. Add the Sauce Labs Bike Light to the cart
4. Click the cart icon in the header and check that the cart lists exactly the Sauce Labs Backpack and the Sauce Labs Bike Light
5. Click "Remove" on the Sauce Labs Bike Light in the cart and check that the cart lists only the Sauce Labs Backpack
6. Click "Checkout"
7. Fill in First Name "Auto", Last Name "Tester", Zip/Postal Code "01001" and click "Continue"
Expected:
- The order overview lists exactly one product: Sauce Labs Backpack
- The item total is "Item total: $29.99"
