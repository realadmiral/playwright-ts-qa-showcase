Type: UI
Title: Login with an empty password is rejected
Pages: /
Session: logged-out
Steps:
1. Open the login page
2. Enter the username of the standard user in the Username field
3. Leave the Password field empty
4. Click Login
Expected:
- The error "Epic sadface: Password is required" is shown
- The user stays on the login page (the Login button is still visible)
