# Implementation Plan: Ứng dụng Quản lý Nhà hàng Buffet

Đứng dưới góc độ một Tech Lead, mình nhận thấy cấu trúc 3 Phase mà bạn gợi ý (tập trung vào "phòng", "booking", và "cleaner") rất giống với mô hình Khách sạn/Homestay. 

Tuy nhiên, dựa trên **PRD Quản lý Nhà hàng Buffet** của chúng ta, mình sẽ tiến hành **ánh xạ (map) các khái niệm này sang nghiệp vụ nhà hàng buffet** để đảm bảo tính nhất quán:
*   *Phòng và booking* $\rightarrow$ **Bàn (Table), Khu vực (Floor) và Đặt bàn (Reservation/Booking)**.
*   *Lịch dọn dẹp / Cleaner* $\rightarrow$ **Trạng thái dọn bàn (Table Status) và Nhân viên phục vụ/Housekeeping (Waitstaff/Busser)**.

Dưới đây là kế hoạch chi tiết xây dựng hệ thống từng bước một:

## Proposed Changes

---

### Phase 1: Backend & Database 
**(Thiết lập cơ sở dữ liệu và API xử lý logic quản lý bàn, booking và lịch dọn bàn)**

Trọng tâm của Phase 1 là xây dựng nền móng dữ liệu và các đầu nối API (RESTful hoặc GraphQL). Chúng ta sẽ dùng Golang (theo đề xuất PRD) để xử lý logic này.

#### [NEW] `server/models/table.go`
Định nghĩa schema Database cho Bàn (Table). Lưu trữ thông tin: ID Bàn, Số ghế, Vị trí (Khu vực nào), và đặc biệt là Trạng thái hiện tại enum (`Available`, `Occupied`, `Needs_Cleaning`).

#### [NEW] `server/models/reservation.go`
Định nghĩa schema cho việc Đặt bàn (Booking). Gồm thông tin khách hàng, số lượng người lớn/trẻ em, thời gian check-in dự kiến, và bàn được xếp (nếu có).

#### [NEW] `server/models/task.go`
Định nghĩa schema cho Công việc (Task) dành cho nhân viên (ví dụ: Yêu cầu dọn bàn số 5). Các properties gồm có: TaskType (`Clean_Table`, `Refill_Food`), Trạng thái (`Pending`, `Done`), Người được giao.

#### [NEW] `server/models/menu.go`
Định nghĩa schema cho Thực đơn (Menu). Lưu trữ thông tin món ăn, phân loại món.

#### [NEW] `server/models/ticket.go`
Định nghĩa schema cho Vé Buffet (Buffet Ticket) và thiết lập định giá vé linh hoạt.

#### [NEW] `server/models/revenue.go`
Định nghĩa schema cho Doanh thu cuối ngày (Daily Revenue). Ghi nhận tổng thu, số lượng vé bán ra.

#### [NEW] `server/models/payment.go`
Định nghĩa schema cho Giao dịch/Thanh toán thu tiền (Payment/Order). Lưu trữ thông tin từng giao dịch bán vé, phương thức thanh toán (Tiền mặt/Chuyển khoản).

#### [NEW] `server/controllers/table_controller.go`
Controller chứa logic xử lý API (CRUD) cho Bàn. Bao gồm API cho phép Cập nhật trạng thái bàn (VD: Chuyển từ Bẩn $\rightarrow$ Sạch) và tự phát trigger sự kiện WebSocket.

#### [NEW] `server/controllers/reservation_controller.go`
Controller chứa business logic của việc Đặt bàn. Kiểm tra xem trong khung giờ khách chọn có đủ sức chứa (capacity) hay không (tránh overbooking).

#### [NEW] `server/controllers/menu_controller.go`
Controller xử lý logic CRUD Thực đơn và định giá vé Buffet.

#### [NEW] `server/controllers/revenue_controller.go`
Controller API tổng hợp dữ liệu để phục vụ báo cáo doanh thu vé suất ăn cuối ngày.

#### [NEW] `server/controllers/payment_controller.go`
Controller API xử lý giao dịch bán vé, lưu trữ các khoản thu tiền và cập nhật trực tiếp vào doanh thu trong ngày.

#### [NEW] `server/routes/api.go`
Khai báo và gom nhóm các Router (Endpoints). Thiết lập Middleware xác thực (Authentication) để biết request đến từ ai (Quản lý hay Nhân viên dọn dẹp).

---

### Phase 2: Owner/Manager Dashboard 
**(Giao diện cho chủ/quản lý nhà hàng xem sơ đồ bàn và booking)**

Phase này xây dựng Web App với giao diện hiển thị trên màn hình lớn (Desktop/Tablet) dùng React/Next.js và TailwindCSS.

#### [NEW] `client/src/pages/ManagerDashboard.tsx`
Khung nhìn tổng quan (Overview), hiển thị các thẻ KPIs: Số lượng khách hiện tại, Số lượng booking sắp tới, và Số lượng bàn đang "Cần dọn dẹp" (Needs Cleaning).

#### [NEW] `client/src/pages/FloorPlan.tsx`
Trang hiển thị Sơ đồ nhà hàng. Một grid chứa nhiều thành phần Bàn. Bàn được hiển thị màu sắc theo trạng thái realtime (Xanh = Trống, Đỏ = Đang có khách, Vàng = Đang bẩn/Chờ dọn).

#### [NEW] `client/src/pages/MenuManagement.tsx`
Giao diện quản lý Thực đơn. Cho phép Chủ nhà hàng dễ dàng thêm món ăn và định giá vé buffet đơn giản.

#### [NEW] `client/src/pages/Reservations.tsx`
Danh sách dạng bảng (Table view) thống kê các booking trong ngày. Quản lý có thể kéo thả hoặc click chọn đổi trạng thái khách "Đã đến" (Arrived) và gán khách vào bàn cụ thể.

#### [NEW] `client/src/pages/RevenueReport.tsx`
Giao diện Báo cáo Doanh thu (phục vụ thu tiền & kiểm toán cuối ngày). Liệt kê tất cả giao dịch bán vé và tổng doanh thu cuối ngày theo yêu cầu của Phase 1 PRD.

#### [NEW] `client/src/components/TableCard.tsx`
Một UI Component dùng lại (reusable) dùng trong trang `FloorPlan`. Nó hiển thị hình dáng bàn, số lượng ghế, và một nút bấm "Yêu cầu dọn bàn" (dành cho quản lý điều phối).

#### [NEW] `client/src/services/apiClient.ts`
Chứa các function cấu hình Axios/Fetch để tương tác với Backend API (Phase 1).

---

### Phase 3: Staff/Cleaner Mobile View 
**(Giao diện mobile tối giản cho nhân viên phục vụ/dọn bàn check list công việc)**

Phase này tận dụng tính tương thích Responsive Web để làm màn hình chuyên biệt trên điện thoại cho các bạn nhân viên dọn bàn. Phải thiết kế cực kì tối giản (Nút bấm to, thao tác vuốt). This phase may include enhancements to Phase 2.

#### [ENHANCEMENT] `front-end/src/pages/FloorPlan.tsx`
Enhance FloorPlan.tsx to support create TODO task for Staff to clean table.

#### [NEW] `client/src/pages/StaffMobileView.tsx`
Trang đích (Home) khi nhân viên đăng nhập bằng điện thoại. Nó là một danh sách các công việc (To-Do List) xếp theo mức độ ưu tiên hoặc thời gian bị dơ của bàn.

#### [NEW] `client/src/components/MobileTaskItem.tsx`
Component thể hiện 1 đầu việc (VD: "Dọn dọn dẹp Bàn số 5"). Chiếm 1/4 màn hình, chữ to, có nút Swipe (Vuốt sang phải) hoặc Checkbox cực lớn để đánh dấu "Đã dọn xong".

#### [NEW] `client/src/pages/SellTicketMobile.tsx`
- Thêm chức năng bán vé Buffet cho nhân viên thu ngân/phục vụ với thiết bị Mobile. Nút bấm chọn loại vé/số lượng người siêu to, tiện lợi. Refer to [Payments] (front-end/src/pages/PaymentManagement.tsx) to design this view.
- Staff only can create, edit orders.

#### [NEW] `client/src/pages/MobileTableList.tsx`
Chế độ xem thay thế ngoài Task. Liệt kê danh sách tất cả các Bàn ở trạng thái `Needs_Cleaning`. 

#### [NEW] `client/src/hooks/useRealtimeSocket.ts`
Một Custom Hook tích hợp thư viện WebSocket client. Nó giúp Màn hình Mobile của nhân viên lập tức "nổi" lên công việc mới khi khách vừa đứng lên hoặc khi Quản lý ở Phase 2 bấm "Yêu cầu dọn bàn" mà không cần F5 tải lại trang.

---

### Phase 4: Authentication, Authorization & Auditing
**(Triển khai bảo mật, đăng nhập, phân quyền và lưu vết hoạt động (Auditing))**

Phase này tập trung vào việc áp dụng bảo mật, quản lý quyền truy cập qua mô hình Role-Based Access Control (RBAC), quy trình Authentication (Login/Logout) và lưu vết toàn bộ thay đổi hệ thống.

#### [NEW] Cấu trúc Authentication & Authorization (Login/Logout)
- **Đăng nhập (Login):** Bổ sung một trang đăng nhập (`LoginPage`) sử dụng cơ chế Username/Password cho tất cả người dùng.
- **Phiên làm việc (Session/JWT):** Thiết lập cơ chế cấp phát, duy trì và huỷ JWT (Logout) để theo dõi trạng thái đăng nhập.

#### [NEW] Roles & Phân quyền (RBAC)
- Khai báo các Role hệ thống: `MANAGER`, `STAFF`, `CHIEF`, `COUNTER`.
- Phân quyền giao diện **Web Screen**:
  | Screen | Action | Role |
  |---|---|---|
  | [Floor Plan] | View | MANAGER, STAFF, COUNTER |
  | [Floor Plan] | Request clean | MANAGER, STAFF |
  | [Reservation] | View, Create, Edit, Delete | MANAGER, COUNTER |
  | [Ticket] | View | MANAGER, COUNTER |
  | [Ticket] | Create, Edit | MANAGER |
  | [Payments] | View, Create, Edit, Confirm payment| MANAGER, COUNTER |
  | [Payments] | Delete | MANAGER |
  | [Menu] | View | MANAGER, STAFF, CHIEF, COUNTER |
  | [Menu] | Create, Edit, Delete | MANAGER, CHIEF |
  | [Revenue] | View | MANAGER, COUNTER |
  | [Food Stations] | View | MANAGER, STAFF, CHIEF, COUNTER |
  | [Food Stations] | Create, Edit, Delete | MANAGER, CHIEF |
  | [Inventory] | View | MANAGER, CHIEF |
  | [Inventory] | Create, Edit, Delete | MANAGER, CHIEF |
  | [Recipes] | View | MANAGER, CHIEF |
  | [Recipes] | Create, Edit, Delete | MANAGER, CHIEF |
  | [Waste Tracking] | View | MANAGER, CHIEF |
  | [Waste Tracking] | Create, Edit, Delete | MANAGER, CHIEF |
- Phân quyền giao diện **Mobile Screen** (Chỉ cho phép role: STAFF, MANAGER, COUNTER truy cập app mobile với quyền tương đương):
  | Screen | Action | Role |
  |---|---|---|
  | [Tasks] | View | MANAGER, STAFF |
  | [Tasks] | Mark done | STAFF |
  | [Tables] | View | MANAGER, STAFF |
  | [Tables] | Mark clean | STAFF |
  | [Sell tickets] | View, Check out | MANAGER, COUNTER |

#### [NEW] Tính năng Audit Activities (Lưu vết hoạt động)
- Yêu cầu mọi thao tác ghi/sửa/xoá trên hệ thống từ các màn hình Web và Mobile phải lưu lại thông tin: **Tên người dùng đã thực hiện (User name)** và **Thời điểm cập nhật (Updated Date Time)**.
- Có thể triển khai qua GORM Hooks vào các `Models` hoặc lưu riêng ở bảng `AuditLog`.

---

### Phase 5: Menu & Food Station Management
**(PRD 3.3 — Quản lý Quầy thức ăn và Thực đơn)**

Phase này triển khai quản lý quầy thức ăn (Food Stations) và nâng cấp module Thực đơn để hỗ trợ lịch theo ca (Sáng/Trưa/Tối) và theo ngày trong tuần. Đây là nền tảng cho hệ thống KDS (Phase 5 PRD) và kiểm soát lãng phí (Phase 6).

#### [NEW] `server/models/food_station.go`
Định nghĩa schema cho Quầy thức ăn (Food Station). Properties: `ID`, `Name` (Quầy Hải sản, Quầy Tráng miệng, Quầy Đồ Nướng), `Description`, `Location`, `Status` enum (`Active`, `Empty`, `Closed`).

#### [NEW] `server/models/station_dish.go`
Bảng liên kết (junction table) ánh xạ many-to-many giữa `FoodStation` và `Menu` (dish). Cho phép gán nhiều món vào một quầy và một món có thể xuất hiện ở nhiều quầy.

#### [ENHANCEMENT] `server/models/menu.go`
Bổ sung các trường quản lý lịch phục vụ:
- `AvailableShift` enum: `Lunch`, `Dinner`, `AllDay`
- `AvailableDays` (bitmask hoặc JSON array): cho phép cấu hình món chỉ xuất hiện vào các ngày nhất định trong tuần (VD: "Cua rang muối" chỉ có Thứ 6, 7, CN).

#### [NEW] `server/datasources/food_station_datasource.go`
Lớp truy vấn DB cho FoodStation: CRUD quầy, truy vấn danh sách món theo quầy, cập nhật trạng thái quầy (`Empty` / `Active`).

#### [NEW] `server/controllers/food_station_controller.go`
Controller xử lý API cho quầy thức ăn:
- `GET /api/v1/stations` — danh sách tất cả quầy kèm trạng thái.
- `POST /api/v1/stations` — tạo quầy mới.
- `PUT /api/v1/stations/:id` — cập nhật thông tin/trạng thái quầy.
- `POST /api/v1/stations/:id/dishes` — gán món ăn vào quầy.
- `DELETE /api/v1/stations/:id/dishes/:dishId` — gỡ món khỏi quầy.

#### [ENHANCEMENT] `server/controllers/menu_controller.go`
Mở rộng các endpoint hiện tại để hỗ trợ lọc theo ca (`shift`) và ngày (`day`):
- `GET /api/v1/menus?shift=lunch&day=friday` — trả về danh sách món phù hợp với ca và ngày được chỉ định.

#### [NEW] `front-end/src/pages/FoodStationManagement.tsx`
Trang quản lý toàn bộ quầy thức ăn. Cho phép Manager:
- Xem danh sách quầy với trạng thái màu (Xanh = Active, Đỏ = Empty, Xám = Closed).
- Tạo quầy mới, đặt tên và mô tả vị trí.
- Click vào quầy để xem và gán/bỏ gán các món ăn từ thực đơn.

#### [ENHANCEMENT] `front-end/src/pages/MenuManagement.tsx`
Nâng cấp giao diện Quản lý Thực đơn hiện tại:
- Thêm tab/dropdown lọc theo **Ca phục vụ** (Tất cả / Trưa / Tối).
- Thêm tab/dropdown lọc theo **Ngày trong tuần**.
- Khi thêm/sửa món, bổ sung trường chọn `AvailableShift` và checkbox ngày trong tuần.
- Hiển thị badge màu trên từng món cho biết món đó thuộc ca/ngày nào.

#### [NEW] `front-end/src/components/StationCard.tsx`
Component tái sử dụng dùng trong `FoodStationManagement`. Hiển thị: tên quầy, số lượng món được gán, trạng thái, và nút nhanh để báo "Hết hàng" (trigger cập nhật status → `Empty`).

#### [PERMISSION] Phân quyền Phase 5
- **Backend:** Áp dụng RBAC middleware trên tất cả các route của `food_station_controller` và các endpoint mở rộng của `menu_controller`:
  - `GET` endpoints (View): cho phép `MANAGER`, `STAFF`, `CHIEF`, `COUNTER`.
  - `POST`, `PUT`, `DELETE` endpoints (Create/Edit/Delete): chỉ cho phép `MANAGER`, `CHIEF`. Trả về `403 Forbidden` cho các role khác.
- **Frontend:** Ẩn/disable toàn bộ nút "Thêm", "Sửa", "Xóa" trên `FoodStationManagement.tsx` và các form chỉnh sửa ca/ngày trong `MenuManagement.tsx` với role `STAFF` và `COUNTER`. Các role này chỉ thấy chế độ xem (read-only).

#### [NEW] `server/tests/food_station_test.go`
Tests cho nghiệp vụ quầy thức ăn:
- Test gán/bỏ gán món vào quầy.
- Test lọc menu theo ca và ngày.
- Test cập nhật trạng thái quầy.
- Test phân quyền: request `POST /stations` với JWT của role `STAFF` phải nhận `403 Forbidden`; với role `CHIEF` phải thành công.

---

### Phase 6: Inventory, Recipe Management & Waste Control
**(PRD 3.4 — Quản lý Kho, Công thức và Kiểm soát lãng phí)**

Phase này xây dựng module quản lý kho nguyên vật liệu, định lượng công thức chế biến, và hệ thống ghi nhận + phân tích lãng phí thực phẩm — giúp chủ nhà hàng tối ưu hoá chi phí và lượng nấu hàng ngày.

#### [NEW] `server/models/ingredient.go`
Định nghĩa schema cho Nguyên vật liệu (Ingredient). Properties: `ID`, `Name`, `Unit` (kg, lít, cái), `CurrentStock`, `MinStockThreshold` (ngưỡng cảnh báo hết hàng), `CostPerUnit`.

#### [NEW] `server/models/recipe.go`
Định nghĩa schema cho Công thức (Recipe). Bảng liên kết many-to-many giữa `Menu` (dish) và `Ingredient`, với trường `QuantityPerServing` (định lượng mỗi phần ăn).

#### [NEW] `server/models/inventory_transaction.go`
Log các lần nhập/xuất kho (nhập nguyên liệu mới, tự động trừ kho dựa trên số khách). Properties: `Type` enum (`Import`, `AutoDeduct`, `ManualAdjust`), `Quantity`, `TriggeredBy`, `TransactionDate`.

#### [NEW] `server/models/food_waste.go`
Schema ghi nhận lãng phí thực phẩm cuối ca/cuối ngày. Hai nguồn lãng phí:
- **Station Waste**: Lượng thức ăn thừa thu gom từ các quầy (nhân viên nhập liệu).
- **Plate Waste**: Ước lượng lãng phí từ bàn khách.
Properties: `WasteType` enum (`StationWaste`, `PlateWaste`), `MenuID`, `StationID`, `WeightKg`, `EstimatedCost`, `RecordedBy`, `ShiftDate`.

#### [NEW] `server/datasources/ingredient_datasource.go`
Lớp truy vấn DB cho nguyên vật liệu: CRUD ingredient, truy vấn các nguyên liệu dưới ngưỡng tồn kho tối thiểu (`GetLowStockIngredients`), cộng/trừ stock.

#### [NEW] `server/datasources/recipe_datasource.go`
Lớp truy vấn DB cho công thức: CRUD recipe, lấy toàn bộ nguyên liệu của một món, tính tổng nguyên liệu cần thiết dựa trên số khách dự kiến.

#### [NEW] `server/datasources/food_waste_datasource.go`
Lớp truy vấn DB cho food waste: Tạo/lấy bản ghi lãng phí, tổng hợp chi phí lãng phí theo ngày/tuần.

#### [NEW] `server/controllers/ingredient_controller.go`
API quản lý nguyên vật liệu:
- `GET /api/v1/ingredients` — danh sách tất cả nguyên liệu với trạng thái tồn kho.
- `GET /api/v1/ingredients/low-stock` — danh sách nguyên liệu sắp hết (dưới `MinStockThreshold`).
- `POST /api/v1/ingredients` — thêm nguyên liệu mới.
- `PUT /api/v1/ingredients/:id/stock` — nhập kho thủ công (cộng thêm số lượng).

#### [NEW] `server/controllers/recipe_controller.go`
API quản lý công thức:
- `GET /api/v1/recipes` — danh sách công thức theo món.
- `POST /api/v1/recipes` — tạo/cập nhật công thức cho một món ăn (gán danh sách nguyên liệu + định lượng).
- `GET /api/v1/recipes/estimate?guests=N` — ước tính tổng nguyên liệu cần chuẩn bị cho N khách dựa trên menu hôm đó.

#### [NEW] `server/controllers/food_waste_controller.go`
API ghi nhận và báo cáo lãng phí:
- `POST /api/v1/waste` — nhân viên/Manager nhập liệu lượng thức ăn thừa cuối ca.
- `GET /api/v1/waste/report?date=YYYY-MM-DD` — báo cáo chi phí lãng phí theo ngày.
- `GET /api/v1/waste/summary` — tổng hợp theo tuần/tháng để so sánh xu hướng.

#### [ENHANCEMENT] `server/controllers/payment_controller.go`
Sau khi xác nhận thanh toán thành công, tự động kích hoạt logic **trừ kho ước tính**: dựa vào số vé (người lớn/trẻ em), lấy định mức tiêu thụ trung bình từ công thức để tạo `InventoryTransaction` loại `AutoDeduct`.

#### [NEW] `front-end/src/pages/InventoryManagement.tsx`
Trang quản lý kho nguyên vật liệu. Bao gồm:
- Bảng danh sách nguyên liệu: Tên, Đơn vị, Tồn kho hiện tại, Ngưỡng cảnh báo, Chi phí/đơn vị.
- Highlight đỏ các dòng tồn kho < ngưỡng tối thiểu.
- Form nhập kho nhanh (nhập số lượng, loại nguyên liệu, ngày nhập).
- Tab **Lịch sử xuất nhập kho** xem log các giao dịch `InventoryTransaction`.

#### [NEW] `front-end/src/pages/RecipeManagement.tsx`
Trang định nghĩa công thức (định lượng nguyên liệu cho từng món ăn):
- Danh sách món ăn (từ Menu), click vào để xem/sửa công thức.
- Form thêm nguyên liệu vào công thức với trường định lượng (quantity per serving).
- Nút **Ước tính nguyên liệu hôm nay**: nhập số khách dự kiến, hệ thống tính ra danh sách nguyên liệu cần chuẩn bị.

#### [NEW] `front-end/src/pages/WasteTracking.tsx`
Trang ghi nhận và phân tích lãng phí thực phẩm:
- Form nhập liệu cuối ca: chọn món/quầy, nhập số kg thừa.
- Bảng báo cáo lãng phí theo ngày kèm cột **Chi phí lãng phí ước tính**.
- Biểu đồ (bar chart) thể hiện xu hướng lãng phí theo tuần để Manager dễ so sánh và điều chỉnh lượng nấu.

#### [NEW] `front-end/src/components/InventoryAlert.tsx`
Component cảnh báo tồn kho thấp dùng lại được, hiển thị dưới dạng banner hoặc badge trên `ManagerDashboard` và `InventoryManagement`. Hiển thị số lượng nguyên liệu đang dưới ngưỡng tối thiểu với link điều hướng nhanh.

#### [PERMISSION] Phân quyền Phase 6
- **Backend:** Toàn bộ các route của `ingredient_controller`, `recipe_controller`, và `food_waste_controller` chỉ được phép truy cập bởi `MANAGER` và `CHIEF`. Mọi role khác (`STAFF`, `COUNTER`) nhận `403 Forbidden` cho tất cả methods (bao gồm cả `GET`). Áp dụng middleware RBAC ngay tại lớp router trong `server/routes/api.go`.
- **Frontend:** Các trang `InventoryManagement.tsx`, `RecipeManagement.tsx`, `WasteTracking.tsx` không được hiển thị trong navigation sidebar với role `STAFF` và `COUNTER`. Nếu truy cập trực tiếp qua URL, redirect về trang `403 Unauthorized`. Component `InventoryAlert.tsx` cũng chỉ render trên `ManagerDashboard` với điều kiện role là `MANAGER` hoặc `CHIEF`.

#### [NEW] `server/tests/inventory_test.go`
Tests cho nghiệp vụ kho và công thức:
- Test trừ kho tự động sau khi thanh toán: kiểm tra số lượng tồn kho được trừ đúng theo định lượng công thức × số khách.
- Test cảnh báo tồn kho thấp: sau khi trừ kho khiến số lượng < ngưỡng, API `low-stock` phải trả về nguyên liệu đó.
- Test báo cáo chi phí lãng phí: sau khi nhập dữ liệu waste, API `waste/report` phải tổng hợp đúng.
- Test phân quyền: request `GET /ingredients` với JWT của role `STAFF` hoặc `COUNTER` phải nhận `403 Forbidden`; với role `MANAGER` hoặc `CHIEF` phải thành công.

---

## Verification Plan

### Automated Tests
- **Backend:**
  - Viết Unit tests cho `reservation_controller` để giả lập quá trình đặt bàn đồng thời (concurrent bookings) tránh lỗi ghi đè rớt dữ liệu.
  - Viết Unit tests cho `menu_controller` (các nghiệp vụ thêm, sửa, xóa món ăn, thiết lập giá vé; lọc menu theo ca và ngày trong tuần).
  - Viết Unit tests cho `payment_controller` (các nghiệp vụ bán vé buffet, tính toán thanh toán, tổng hợp doanh thu, và trừ kho tự động sau thanh toán).
  - Viết Unit tests cho `food_station_controller` (gán/bỏ gán món vào quầy, cập nhật trạng thái quầy).
  - Viết Unit tests cho `inventory_controller` và `recipe_controller` (trừ kho ước tính, cảnh báo tồn kho thấp, ước tính nguyên liệu theo số khách).
  - Viết Unit tests cho `food_waste_controller` (ghi nhận lãng phí, tổng hợp chi phí lãng phí theo ngày).
- **Frontend:** Dùng Jest/React Testing Library test xem Component `MobileTaskItem` có render đúng màu không, và test Form `SellTicketMobile` có tính toán đúng tổng tiền khi thay đổi số lượng vé người lớn/trẻ em không.

### Manual Verification
- Chạy cả 2 môi trường: 1 Browser tab đóng vai Chủ nhà hàng (`FloorPlan`, `MenuManagement`), 1 Browser tab giả lập giao diện điện thoại (Mobile View) đóng vai Nhân viên dọn bàn/Thu ngân (`SellTicketMobile`).
- **Test flow 1:** Đổi trạng thái Bàn số 5 sang "Chờ dọn" ở màn hình Chủ nhà hàng. Phải thấy nhiệm vụ dọn Bàn số 5 lập tức hiện diện ở giao diện Điện thoại của Nhân viên.
- **Test flow 2:** Trên màn Điện thoại, nhân viên bấm "Đã dọn xong" Bàn số 5. Lập tức trên sơ đồ `FloorPlan` của Chủ, Bàn số 5 phải đổi sang màu Xanh (Available).
- **Test flow 3:** (Quản lý Thực đơn): Trên màn hình Chủ nhà hàng, thêm một món mới vào thực đơn và xóa một món cũ. Chuyển sang giao diện của Nhân viên/Khách (nếu có) để xem thực đơn cập nhật tức thì.
- **Test flow 4:** (Bán vé Buffet): Thu ngân mở `SellTicketMobile` trên Mobile View, tạo một đơn hàng với 2 vé Người lớn và 1 vé Trẻ em, tiến hành thanh toán. Kiểm tra xem doanh thu có cộng dồn vào thống kê cuối ngày không.
- **Test flow 5:** (Quầy thức ăn — Phase 5): Tạo "Quầy Hải sản", gán 3 món vào quầy. Lọc menu theo ca Trưa — chỉ thấy các món được cấu hình `AvailableShift=Lunch`. Bấm nút "Hết hàng" trên `StationCard` → trạng thái quầy đổi sang `Empty`.
- **Test flow 6:** (Kho & Công thức — Phase 6): Thiết lập công thức cho món "Tôm hấp" (0.2kg tôm tươi/phần). Tạo thanh toán 10 khách → kiểm tra tồn kho tôm tươi tự động bị trừ 2kg. Hạ `CurrentStock` xuống dưới ngưỡng → `InventoryAlert` phải hiện cảnh báo trên Dashboard.
- **Test flow 7:** (Lãng phí thực phẩm — Phase 6): Cuối ca, nhân viên nhập 3kg tôm thừa từ Quầy Hải sản. Mở `WasteTracking` → kiểm tra chi phí lãng phí được tính đúng dựa trên `CostPerUnit` của nguyên liệu tôm.
