Type: API
Title: Searching bookings by first and last name finds the booking just created
Steps:
1. Create a booking with valid data (POST /booking) and note its id
2. Search bookings: GET /booking with the query parameters firstname and lastname taken from that booking
Expected:
- The response status is 200
- The response is a list that contains an entry with the id from step 1
