# Issues to Create

These are the known limitations from the README that should be tracked as issues:

1. SQLite runs on ephemeral container disk — data is wiped on restart
2. No booking history log — approval history tracking was dropped
3. onCancelSingleBooking may not properly call backend
4. No self-service signup — manual Role Collection assignment required
