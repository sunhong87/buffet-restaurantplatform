# Product Requirements Document (PRD): Nền Tảng Quản Lý Nhà Hàng Buffet

## 1. Giới thiệu & Mục đích (Introduction & Purpose)

**1.1. Tổng quan**
Sản phẩm này là một nền tảng phần mềm quản lý toàn diện (SaaS) được thiết kế đặc thù cho mô hình nhà hàng Buffet. Nền tảng cho phép chủ nhà hàng đăng ký tài khoản, thiết lập và quản lý mọi khía cạnh của nhà hàng từ thực đơn, đặt bàn, nhân sự đến việc theo dõi doanh thu và kiểm soát chi phí thực phẩm.

**1.2. Vấn đề cần giải quyết (Problem Statement)**
Các phần mềm quản lý nhà hàng (POS) thông thường thường tập trung vào mô hình gọi món (a-la-carte), không tối ưu cho mô hình buffet. Các nhà hàng buffet gặp khó khăn trong việc:
*   Kiểm soát lượng thức ăn tiêu thụ tại các quầy (food stations).
*   Định giá linh hoạt (theo độ tuổi, chiều cao, khung giờ, ngày lễ).
*   Theo dõi và giảm thiểu lãng phí thực phẩm (food waste).
*   Tối ưu hóa việc sắp xếp bàn và quay vòng bàn (table turnover) do khách hàng thường nán lại lâu.

**1.3. Mục tiêu (Goals & Objectives)**
*   Cung cấp một giải pháp "tất cả trong một" chuyên biệt cho nhà hàng buffet.
*   Tối ưu hóa quy trình vận hành và giao tiếp giữa các bộ phận (Bếp, Phục vụ, Thu ngân, Quản lý).
*   Cung cấp báo cáo thời gian thực giúp chủ nhà hàng ra quyết định chính xác để tối đa hóa doanh thu và giảm thiểu chi phí hao hụt.

## 2. Chân dung người dùng (User Personas)

1.  **Chủ nhà hàng / Quản lý cấp cao (Restaurant Owner / Manager):** Quan tâm đến tổng thể hoạt động kinh doanh, báo cáo doanh thu, chi phí, quản lý chuỗi, và thiết lập các chương trình khuyến mãi.
2.  **Nhân viên Thu ngân / Phục vụ (Cashier / Waitstaff):** Cần hệ thống POS dễ sử dụng, thao tác nhanh để nhập thông tin khách, bán vé/gói buffet, ghi nhận thêm các món gọi ngoài (nước uống, món đặc biệt).
3.  **Bếp trưởng / Nhân viên Bếp (Head Chef / Kitchen Staff):** Cần hệ thống Kitchen Display System (KDS) để theo dõi tốc độ tiêu thụ tại các quầy thức ăn, nhận cảnh báo hết món cần bổ sung kịp thời.
4.  **Khách hàng thực khách (Customers):** Có thể giao tiếp với hệ thống qua tính năng đặt vé trước (online reservation), quét mã QR xem menu, tham gia chương trình khách hàng thân thiết.

## 3. Tính năng chính (Features & Functionality)

### 3.1. Phân hệ POS và Quản lý Thanh toán (Point of Sale & Payments)
*   **Bán vé/gói Buffet linh hoạt:** Hỗ trợ cấu hình mức giá phức tạp (Người lớn/Trẻ em, Ngày thường/Cuối tuần/Lễ tết, Giá theo chiều cao hoặc độ tuổi).
*   **Quản lý Add-ons:** Cho phép dễ dàng upsell các gói đồ uống (drink packages), món ăn đặc biệt (premium items).
*   **Thanh toán đa phương thức:** Hỗ trợ tiền mặt, quẹt thẻ, mã QR, ví điện tử. Hỗ trợ tách hóa đơn (split bill) nhanh chóng.

### 3.2. Quản lý Bàn và Sơ đồ nhà hàng (Table & Floor Plan Management)
*   **Sơ đồ phòng bàn trực quan:** Thiết kế sơ đồ bàn kéo thả linh hoạt theo không gian thực tế.
*   **Quản lý trạng thái bàn (Real-time Status):** Trống, Đang có khách, Chờ dọn dẹp, Đã đặt trước. Cảnh báo các bàn ngồi quá thời gian quy định của gói buffet giới hạn thời gian.
*   **Hệ thống Đặt bàn (Reservation System):** Nhận đặt chỗ trực tuyến, quản lý danh sách chờ (waitlist), tích hợp gửi SMS/Email xác nhận.

### 3.3. Quản lý Quầy thức ăn và Thực đơn (Menu & Food Station Management)
*   **Quản lý danh sách món:** Dễ dàng cập nhật món ăn theo ca (Trưa, Tối), theo ngày trong tuần.
*   **Quản lý Khay/Quầy (Food Stations):** Gắn các món ăn vào từng quầy cụ thể (Quầy hải sản, Quầy tráng miệng, Quầy đồ nướng) để dễ dàng kiểm soát việc bổ sung thức ăn.

### 3.4. Quản lý Kho, Công thức và Kiểm soát lãng phí (Inventory & Waste Control)
*   **Định lượng công thức (Recipe Management):** Thiết lập định lượng nguyên vật liệu cho từng món.
*   **Kiểm soát lãng phí thực phẩm (Food Waste Tracking):** Ghi nhận lượng thức ăn thừa bị bỏ đi cuối ngày từ các quầy và từ bàn khách (plate waste). Tính toán chi phí lãng phí để tối ưu hóa lượng nấu.
*   **Cảnh báo tồn kho:** Tự động trừ kho dựa trên định mức tiêu thụ ước tính, báo cáo nguyên vật liệu sắp hết.

### 3.5. Hệ thống hiển thị bếp (KDS - Kitchen Display System)
*   Màn hình cho đầu bếp hiển thị khối lượng thực phẩm cần chuẩn bị dựa trên lượng khách đặt bàn hoặc ước lượng.
*   **Cảnh báo quầy trống:** Phục vụ có thể bấm nút từ tablet/app báo "Hết hàu ở quầy Hải sản", thông báo lập tức hiện lên màn hình KDS của bếp để bổ sung.

### 3.6. Quản lý Nhân sự (Staff Management)
*   **Phân quyền (Role-based Access Control):** Giới hạn quyền truy cập và thao tác (chỉ quản lý mới được hủy hóa đơn, chiết khấu).
*   **Chấm công và Tính lương:** Theo dõi thời gian làm việc (clock-in/clock-out), lập lịch làm việc (shift scheduling).

### 3.7. Hệ thống Báo cáo & Phân tích (Reporting & Analytics Chart)
*   **Dashboard thời gian thực:** Hiển thị doanh thu, số lượng khách, doanh thu trung bình trên đầu người (ARPU).
*   **Phân tích hiệu suất món ăn:** Món nào được tiêu thụ nhanh nhất, món nào thừa nhiều nhất để điều chỉnh thực đơn.
*   **Báo cáo tài chính & Tồn kho:** Xuất báo cáo theo ngày, tuần, tháng.

### 3.8. Chăm sóc khách hàng CRM (Customer Relationship Management)
*   **Lưu trữ hồ sơ khách hàng:** Sở thích, lịch sử ăn uống, dị ứng (nếu có).
*   **Khách hàng thân thiết (Loyalty Program):** Tích điểm đổi quà/giảm giá. Gửi tin nhắn marketing tự động nhân dịp sinh nhật.

## 4. Yêu cầu phi chức năng (Non-Functional Requirements)

*   **Hiệu suất (Performance):** Hệ thống POS cần hoạt động mượt mà, thời gian phản hồi dưới 1 giây. Có chế độ hoạt động ngoại tuyến (Offline Mode) tạm thời khi mất mạng internet và tự động đồng bộ khi có mạng lại.
*   **Khả năng mở rộng (Scalability):** Dễ dàng nâng cấp cho dạng chuỗi nhà hàng (nhấn multi-location) quản lý xuyên suốt từ trụ sở chính.
*   **Bảo mật hệ thống (Security):** Tuân thủ tiêu chuẩn an toàn dữ liệu thẻ thanh toán (PCI-DSS), mã hóa mật khẩu, sao lưu dữ liệu tự động trên Cloud.
*   **Tính khả dụng (Usability):** Giao diện (UI/UX) phải trực quan, dễ đào tạo cho nhân viên mới chỉ trong 15-30 phút.

## 5. Đề xuất Kiến trúc Kỹ thuật (Tech Stack & Architecture Proposal)

Đề xuất xây dựng hệ thống theo mô hình hiện đại trên nền tảng Cloud:
*   **Frontend (Ứng dụng POS & Web Quản trị):**
    *   Sử dụng Responsive Web (hoạt động tốt trên Desktop, Tablet, và máy POS), không cần phát triển native app riêng.
    *   Công nghệ: React.js, Next.js, hoặc Vue.js kết hợp với TailwindCSS để xây dựng giao diện nhanh và chuẩn.
*   **Backend & API:**
    *   Go (để đáp ứng concurrency cao trong các giờ cao điểm).
    *   Cung cấp RESTful API hoặc GraphQL.
*   **Database:**
    *   PostgreSQL làm cơ sở dữ liệu quan hệ chính (Lưu thông tin tài khoản, đơn hàng, hóa đơn).
    *   Redis để caching dữ liệu realtime (trạng thái bàn, session).
*   **Infrastructure (Hạ tầng):**
    *   AWS (Amazon Web Services).
    *   Docker để dễ dàng mở rộng và triển khai (CI/CD).
*   **Real-time Communication:**
    *   Sử dụng WebSockets (Socket.io) để đồng bộ trạng thái bàn giữa các máy POS và gửi alert đến màn hình bếp KDS ngay lập tức.

## 6. Kế hoạch ra mắt (Release Plan)

*   **Phase 1 (Hạt nhân - MVP):** Ra mắt phiên bản Web quản lý cơ bản và Web POS trên máy tính bảng. Tính năng cốt lõi gồm: Quản lý thực đơn cơ bản, bán vé buffet (chỉ giá cố định), thu tiền, quản lý sơ đồ bàn trống/đang phục vụ, báo cáo doanh thu cuối ngày.
*   **Phase 2 (Mở rộng nghiệp vụ):** Bổ sung quản lý giá phức tạp, chức năng KDS cho bếp, cảnh báo hết món tự động, và module quản lý Kho/Định lượng công thức cơ bản.
*   **Phase 3 (Tối ưu chuỗi & CRM):** Quản lý chuỗi nhà hàng, chương trình khách hàng thân thiết, tích hợp giao hàng (nếu bán thêm buffet mang về) và phân tích sử dụng AI dự đoán lượng nguyên liệu cần mua sắm.
