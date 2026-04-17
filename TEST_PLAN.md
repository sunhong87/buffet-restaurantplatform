## Test Plan

### 2026-03-27 v1
Test "Floor Plan" page
1. Startup front-end
2. Test list all tables
    * Should return all tables
    * All table card should display correctly.
    * Each table card should display table name, status. No "undefined" value in HTML value
3. Test update table status when table has "Occupied" status
    * Should be able to update table status
    * Expect API return 200 OK
4. mark down any issues found and save as PROBLEMS_20260327.md

### 2026-03-27 v2
Test "Floor Plan" page
1. Open browser and navigate http://localhost:8083
2. Open "Reservations" page
3. Test create reservation
    * New reservation form should display correctly
    * New reservation does not need Status field
    * Input random customer name, phone, time
    * Click "Save Booking" button
    * Should be able to create reservation
    * New reservation should have "Pending" status
    * Expect API return 2xx OK
4. Test list all reservations
    * Should return all reservations in list
    * All reservation row data should display correctly and map corectly with HTML table headers.
5. Test update a reservation from pending to confirmed
    * Should be able to update reservation
    * Should update status from "Pending" to "Confirmed"
    * Expect API return 2xx OK
6. mark down any issues found, make new section "# Test Problems Report - 2026-03-27 v2" and save in .antigravity/PROBLEMS_20260327.md
