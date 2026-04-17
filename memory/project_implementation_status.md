---
name: Implementation status — implementation_plan.md mapping
description: Phase-by-phase status of implementation_plan.md mapped to actual codebase as of 2026-03-28
type: project
---

Mapping of `implementation_plan.md` against actual files in the repo. Note: plan uses `client/src/` prefix; actual frontend lives at `front-end/src/`.

---

## Phase 1: Backend & Database — MOSTLY COMPLETE ✅

| Plan item | Actual file | Status |
|---|---|---|
| `server/models/table.go` | `server/models/table_model.go` | ✅ |
| `server/models/reservation.go` | `server/models/reservation_model.go` | ✅ |
| `server/models/task.go` | — | ❌ Not implemented |
| `server/models/menu.go` | `server/models/menu_model.go` | ✅ |
| `server/models/ticket.go` | `server/models/ticket_model.go` | ✅ |
| `server/models/revenue.go` | `server/models/revenue_model.go` | ✅ |
| `server/models/payment.go` | No separate model; payment handled via `server/models/order_model.go` + `order_item_model.go` | ⚠️ Partial |
| `server/controllers/table_controller.go` | `server/controllers/table_controller.go` | ✅ |
| `server/controllers/reservation_controller.go` | `server/controllers/reservation_controller.go` | ✅ |
| `server/controllers/menu_controller.go` | `server/controllers/menu_controller.go` | ✅ |
| `server/controllers/revenue_controller.go` | `server/controllers/revenue_controller.go` | ✅ |
| `server/controllers/payment_controller.go` | `server/controllers/payment_controller.go` | ✅ |
| `server/routes/api.go` | Routes wired directly in `server/main.go` (no separate routes file) | ⚠️ Partial |

**Extra (not in plan):** `server/controllers/order_controller.go`, `server/controllers/ticket_controller.go`, `server/datasources/*`, `server/tests/`

---

## Phase 2: Manager Dashboard — FULLY COMPLETE ✅

| Plan item | Actual file | Status |
|---|---|---|
| `client/src/pages/ManagerDashboard.tsx` | `front-end/src/pages/ManagerDashboard.tsx` | ✅ |
| `client/src/pages/FloorPlan.tsx` | `front-end/src/pages/FloorPlan.tsx` | ✅ |
| `client/src/pages/MenuManagement.tsx` | `front-end/src/pages/MenuManagement.tsx` | ✅ |
| `client/src/pages/Reservations.tsx` | `front-end/src/pages/Reservations.tsx` | ✅ |
| `client/src/pages/RevenueReport.tsx` | `front-end/src/pages/RevenueReport.tsx` | ✅ |
| `client/src/components/TableCard.tsx` | `front-end/src/components/TableCard.tsx` | ✅ |
| `client/src/services/apiClient.ts` | `front-end/src/services/apiClient.ts` | ✅ |

**Extra (not in plan):** `front-end/src/pages/TicketManagement.tsx`, `front-end/src/pages/PaymentManagement.tsx`, `front-end/src/components/Sidebar.tsx`

---

## Phase 3: Staff/Cleaner Mobile View — FULLY IMPLEMENTED ✅

| Plan item | Actual file | Status |
|---|---|---|
| `client/src/pages/StaffMobileView.tsx` | `front-end/src/pages/StaffMobileView.tsx` | ✅ |
| `client/src/components/MobileTaskItem.tsx` | `front-end/src/components/MobileTaskItem.tsx` | ✅ |
| `client/src/pages/SellTicketMobile.tsx` | `front-end/src/pages/SellTicketMobile.tsx` | ✅ |
| `client/src/pages/MobileTableList.tsx` | `front-end/src/pages/MobileTableList.tsx` | ✅ |
| `client/src/hooks/useRealtimeSocket.ts` | `front-end/src/hooks/useRealtimeSocket.ts` | ✅ |

**New backend additions (Phase 7):**
- `server/models/task_model.go` — TaskModel (TaskType, Status, TableID FK)
- `server/datasources/task_datasource.go`
- `server/controllers/task_controller.go`
- `server/websocket/hub.go` — gorilla/websocket pub-sub hub
- `table_controller.go` updated — injects TaskDS + Hub; auto-creates Clean_Table task on Needs_Cleaning
- `main.go` updated — AutoMigrate TaskModel, task routes, WebSocket route `/ws`

---

## Post-plan Enhancements (implemented beyond original plan)

These were added after the original plan and are fully implemented:
- Reservation status sync with table status (Arrived → Occupied, others → Available)
- `TicketModel.Status` field (Active/Deprecated), no hard deletes
- `OrderItemModel`, updated `OrderModel` (optional TableID, Items relation, Pending default)
- Full Order CRUD + `POST /orders/:id/pay` checkout endpoint
- `GET /orders` returns all orders; `PUT /orders/:id` supports standalone `table_id` update
- `DELETE /orders/:id` blocks deletion of Completed orders (400)
- Payment Management screen: full-width table, inline table dropdown, per-row actions
- New Order modal: draftItems, Active-only ticket selector, live subtotal
- Edit Order modal: Active-only ticket filter, editable Qty column, Category column

**Why:** Iterative feature additions confirmed by user on 2026-03-28.

---

## Phase 4: Authentication, Authorization & Auditing — IMPLEMENTED ✅ (with bugs)

| Plan item | Actual file | Status |
|---|---|---|
| `server/models/user_model.go` | `server/models/user_model.go` | ✅ |
| `server/models/audit_log_model.go` | `server/models/audit_log_model.go` | ✅ |
| `server/controllers/auth_controller.go` | `server/controllers/auth_controller.go` | ✅ |
| `server/middlewares/auth_middleware.go` | `server/middleware/auth_middleware.go` | ✅ |
| `server/middlewares/role_middleware.go` | `server/middleware/role_middleware.go` | ✅ |
| `server/middlewares/audit_middleware.go` | `server/middleware/audit_middleware.go` | ✅ |
| `front-end/src/pages/Login.tsx` | `front-end/src/pages/Login.tsx` | ✅ |
| `front-end/src/contexts/AuthContext.tsx` | `front-end/src/contexts/AuthContext.tsx` | ✅ |
| `front-end/src/components/ProtectedRoute.tsx` | `front-end/src/components/ProtectedRoute.tsx` | ✅ |
| `front-end/src/components/RoleRoute.tsx` | `front-end/src/components/RoleRoute.tsx` | ✅ |

**Pending Bug Fixes (.antigravity/PROBLEMS_20260404.md):**
- Missing Logout function (Sidebar display & auto-logout on browser close).
- Improper permissions for COUNTER role (can still access 'Request clean' on Floor Plan).
- Global CORS configuration issues preventing frontend API calls.

---

## Phase 5: Mobile Device Detection & Routing — IMPLEMENTED ✅

| Plan item | Actual file | Status |
|---|---|---|
| `front-end/src/utils/deviceDetection.ts` | `front-end/src/utils/deviceDetection.ts` | ✅ |

**Status Details:** Phase 1, Phase 2, Phase 3, Phase 4, and Phase 5 codebase structures are implemented. Current focus is bug fixing for Phase 4 & Phase 5 based on 2026-04-04 testing.

---

## Phase 6: Menu & Food Station Management — FULLY IMPLEMENTED ✅

| Plan item | Actual file | Status |
|---|---|---|
| `server/models/food_station_model.go` | `server/models/food_station_model.go` | ✅ |
| `server/models/station_dish_model.go` | `server/models/station_dish_model.go` | ✅ |
| `server/datasources/food_station_datasource.go` | `server/datasources/food_station_datasource.go` | ✅ |
| `server/controllers/food_station_controller.go` | `server/controllers/food_station_controller.go` | ✅ |
| `server/tests/food_station_test.go` | `server/tests/food_station_test.go` | ✅ |
| `front-end/src/components/StationCard.tsx` | `front-end/src/components/StationCard.tsx` | ✅ |
| `front-end/src/pages/FoodStationManagement.tsx` | `front-end/src/pages/FoodStationManagement.tsx` | ✅ |

**Enhancements (Phase 6):**
- Added `AvailableShift` and `AvailableDays` fields to `MenuModel`.
- Overhauled `MenuManagement.tsx` with filtering capabilities natively connected to backend.
- Computed `dishCount` optimally at the database layer (DTO) using SQL `.Select(...)` sub-querying to prevent N+1 frontend bugs.
- Hardened React event bubbling (`e.preventDefault()`, `e.stopPropagation()`) against browser dialog overlap bugs.

---

## Phase 7: Mobile Food Station View (Enhancement Plan v7) — FULLY IMPLEMENTED ✅

| Plan item | Actual file | Status |
|---|---|---|
| `front-end/src/pages/MobileFoodStationList.tsx` | `front-end/src/pages/MobileFoodStationList.tsx` | ✅ *(New)* |
| `front-end/src/pages/StaffMobileView.tsx` | `front-end/src/pages/StaffMobileView.tsx` | ✅ *(Updated)* |
| `front-end/src/pages/Login.tsx` | `front-end/src/pages/Login.tsx` | ✅ *(Updated)* |
| `front-end/src/App.tsx` | `front-end/src/App.tsx` | ✅ *(Updated)* |

**Enhancements (Phase 7):**
- Conceived and safely established `CHIEF` role mobile routing configurations.
- Integrated a completely cohesive expandable accordion element inside `MobileFoodStationList.tsx` offering instant internal data fetching structure.
- Developed dynamic tab filtering so `CHIEF` profiles explicitly only see targeted views mapping securely away from tables & reservations.
