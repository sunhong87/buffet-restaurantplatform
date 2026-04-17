This is enhancement plan whenever this project needs to be enhance one feature or functions. Enhancement plan will be separateb by section, each section is one enhancement version.

As a technical lead, you will update this file whenever this project needs to be enhance one feature or functions. You will create a new section for each enhancement version.

## Enhancement Plan v1

**1. Enhance feature: Reservation Management**
- Reservation has relationship ship with table.
- Reservation model already has foreign key which is Table ID.
- Add option to assign table to reservation when creating or editing reservation.
- Option list is tables list which status is Available.
- Load table list from DB when creating or editing reservation .
- When reservation is Pending, table status will be changed to Available.
- When reservation is Confirmed, table status will be changed to Available.
- When reservation is Arrived, table status will be changed to Occupied.
- When reservation is deleted, table status will be changed to Available.

**2. Add new feature: Ticket Management**
This feature is for managing ticket type.
- Design new screen for managing ticket type.
- Requirements:
    + Create new ticket type
    + Edit ticket type
    + Update ticket status (Active / Deprecated)
    + List all ticket type

**3. Add new feature: Payment Management**
This feature is selling ticket to customer. When customer comes to restaurant, they will buy ticket first, then go to table to eat. Counter staff will use this feature to sell ticket. Staff will create order, select ticket type and quantity, then add to order. If customer want to eat in restaurant, staff will assign table to order. If customer want to take away, staff will not assign table to order. If customer pays by cash, staff will select cash as payment method. If customer pays by credit card, staff will select credit card as payment method. If customer pays by QR code, staff will select QR code as payment method. After payment is completed, order status will be changed to Completed.
- Review Order model. Order model has foreigner key to Table by Table ID.
- Enhance order model to support ticket type. One order can have multiple ticket types.
- Design a screen for payment management.
- Requirements:
    + List all orders which status is Pending.
    + Create new orders.
    + View order details.
    + Edit order.
    + Delete order.
- Constraints:
    + Load only available tables list from DB when creating or editing order.
    + Load ticket type from DB for adding as order items.
    + Assign table is optional.
    + Add new order, total amount is 0.
    + Add new ticket, total amount will be updated.
    + Edit ticket, total amount will be updated.
    + Delete ticket, total amount will be updated.

## Enhancement Plan v2

**1. Enhance feature: Payment Management**
- Display all orders as list view.
- Load all orders with all status types from DB.
- Each row in the list, has functions:
    + View detail order: open order detail modal.
    + Edit order: open order edit modal.
    + Table option list: loadl all available tables from DB, and display as dropdown list. After user selects a table, call API to update table id for that order by order id.
    + Checkout order: change status to Completed
    + Delete order: delete order.
- Caution: Cannot delete Completed order.

## Enhancement Plan v3

**1. Enhance feature: Payment Management**
- Enhance [New Order] modal to have:
    + Add ticket selection (only Active ticket type): display [Ticket Name], [Price], [Ticket Category]
    + Add quantity selection
    + Add already added ticket list: display [Ticket Name], [Price], [Ticket Category], [Quantity], [Subtotal]
    + When click [Create Order] button, it will create order and order items if there are tickets added. Otherwise, it will not create order items.
- Enhance [Edit Order]:
    + Ticket selection list display only Active ticket type.
    + Ticket selection list display [Ticket Name], [Price], [Ticket Category]

## Enhancement Plan v4

**1. Enhance [feature: Payment Management]**
- Enhance [New Order] modal to have:
    + In added ticket list, make it able to change [QTY] column.
- Enhance [Edit Order] modal:
    + Add ticket category column in added ticket list.
    + In added ticket list, make it able to change [QTY] column.

## Enhancement Plan v5
The PRD is missing Login, Logout & Permissions features. You will:
- Research Login/Logout function for CRM platform.
- Research Authentication function for CRM platform.
- Research Authorization function for CRM.
- Update IMPLEMENTATION_PLAN.md under new section [Phase 4]
- Update IMPLEMENTATION_PLAN.md for new requirements as below:
 + A login page with login user name/password method
 + Instroduce roles: MANAGER, STAFF, CHIEF, COUNTER
 + Web screen permissions table:
    Screen       |Action                          |Role
    [Floor Plan] |View                            |MANAGER,STAFF,COUNTER
    [Floor Plan] |Request clean                   |MANAGER,STAFF
    [Reservation]|View,Create,Edit,Delete         |MANAGER,COUNTER
    [Ticket]     |View                            |MANAGER,COUNTER
    [Ticket]     |Create,Edit                     |MANAGER
    [Payments]   |View,Create,Edit,Confirm payment|MANAGER,COUNTER
    [Payments]   |Delete                          |MANAGER
    [Menu]       |View                            |MANAGER, STAFF, CHIEF, COUNTER
    [Menu]       |Create,Edit,Delete              |MANAGER,CHIEF
    [Revenue]    |View                            |MANAGER,COUNTER
 + Mobile screen permissions table: only role [STAFF,MANAGER,COUNTER] can access mobile app, and they have same permissions as web screen.
    Screen        |Action        |Role
    [Tasks]       |View          |MANAGER,STAFF
    [Tasks]       |Mark done     |STAFF
    [Tables]      |View          |MANAGER,STAFF
    [Tables]      |Mark clean    |STAFF
    [Sell tickets]|View,Check out|MANAGER,COUNTER
 + Audit activiies feature: record user name and updated date time for all actions of all screens, including web & mobile version.

## Enhancement Plan v6
Enhance mobile view:
- Auto detect device type.
- Enhance login page for mobile view.
- After login, redirect to mobile screen based on role & device type:
    + If device type is mobile, redirect to mobile screen /staff

## Enhancement Plan v7
Enhance mobile view:
- Build [Food Station] mobile view:
    + Design a compact UI/UX to display all food stations.
    + User can see the details, number of dishes, status of each food station.
    + Only MANAGER and CHIEF roles can access [Mark empty] function.
- CHIEF role users can only access [Food Station] mobile view.
