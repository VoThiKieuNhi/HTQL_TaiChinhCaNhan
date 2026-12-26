# Các thay đổi giao diện Dashboard

Đã chỉnh trực tiếp front-end theo ảnh tham khảo: sidebar sáng, header chào người dùng, bốn thẻ pastel, biểu đồ thu chi, donut chi tiêu, giao dịch gần đây, ngân sách và khu vực mục tiêu tài chính.

## File đã thêm / sửa

Đường dẫn bên dưới tính từ thư mục `front-end`.

| File | Thay đổi |
| --- | --- |
| `src/pages/DashboardPage.jsx` | Ghép dashboard mới; dùng API thật; loading, lỗi từng nguồn dữ liệu và nút thử lại. |
| `src/components/Sidebar.jsx` | Sidebar sáng, tên ứng dụng tiếng Việt, menu theo mẫu, drawer mobile, liên kết tới các route hiện có. |
| `src/layouts/MainLayout.jsx` | Dùng header mới trên Dashboard, CSS riêng, cuộn tới biểu đồ/mục tiêu khi bấm menu. |
| `src/components/dashboard/DashboardHeader.jsx` | Header chào user đang đăng nhập, tìm kiếm giao dịch, avatar, menu tài khoản và thông báo rỗng. |
| `src/components/dashboard/SummaryCard.jsx` | Thẻ tổng quan pastel, icon, thông tin so sánh và sparkline từ thống kê thật. |
| `src/components/dashboard/DashboardCharts.jsx` | Recharts cột theo tuần hoặc 12 tháng; donut chỉ cộng giao dịch expense trong tháng hiện tại. |
| `src/components/dashboard/DashboardLists.jsx` | Giao dịch gần đây, ngân sách và cảnh báo vượt hạn mức; component mục tiêu có fallback rõ ràng. |
| `src/styles/dashboard.css` | Màu sắc, khoảng cách, hover, focus, trạng thái rỗng/loading và responsive desktop/tablet/mobile. |
| `src/api/budgetApi.js` | Tái sử dụng Axios client và JWT hiện có để đọc `/budgets`. |
| `src/pages/TransactionsPage.jsx` | Nhận bộ lọc thu/chi và tìm kiếm từ dashboard; lịch sử tất cả thời gian; tránh phản hồi cũ ghi đè khi đổi bộ lọc. |
| `src/utils/exportExcel.js` | Giữ xuất theo tháng, thêm xuất kết quả tìm kiếm/lịch sử tất cả thời gian. |
| `src/pages/ProfilePage.jsx` | Thêm điểm cuộn cho menu cài đặt tài khoản, giữ form cập nhật hiện có. |
| `src/pages/BudgetManagement.jsx` | Sửa lỗi lint có sẵn, dùng budget service khi tải theo tháng và bỏ qua phản hồi khi effect hết hiệu lực. |
| `src/pages/CategoriesPage.jsx` | Sửa lỗi effect có sẵn; bỏ qua phản hồi của bộ lọc trước. |
| `src/pages/admin/UserManagementPage.jsx` | Sửa lỗi lint ở effect tải dữ liệu ban đầu, giữ chức năng quản trị hiện có. |
| `src/context/contexts.js` | Tách khai báo AuthContext và ThemeContext để Fast Refresh hợp lệ. |
| `src/context/AuthContext.jsx` | Dùng context đã tách, bỏ export không dùng; giữ logic auth/JWT. |
| `src/context/ThemeContext.jsx` | Dùng context đã tách, giữ logic giao diện sáng/tối. |
| `src/hooks/useAuth.js` | Cập nhật đường dẫn import context. |
| `src/hooks/useTheme.js` | Cập nhật đường dẫn import context. |
| `src/utils/chartTheme.js` | Tách hàm cấu hình màu biểu đồ khỏi file component để sửa lỗi Fast Refresh. |
| `src/utils/chartHelpers.jsx` | Dùng chartTheme đã tách; giữ tooltip hiện có. |
| `src/components/charts/MonthlyBarChart.jsx` | Cập nhật import chartTheme. |
| `src/components/charts/CategoryPieChart.jsx` | Cập nhật import chartTheme, bỏ biến không dùng gây lỗi lint. |
| `DASHBOARD_CHANGES.md` | Ghi lại danh sách thay đổi và kết quả kiểm tra. |

## Dữ liệu và phạm vi

- Không thay đổi backend, MongoDB, cấu trúc API, định nghĩa route, hay cài thêm package.
- Thu/chi tháng và so sánh tháng trước dùng `/statistics/monthly`; số dư dùng `/dashboard`.
- API `/statistics/categories` hiện cộng lẫn income/expense và không nhận bộ lọc type. Dashboard vì vậy nhóm các giao dịch `expense` thật từ `/transactions`, không sử dụng tổng bị trộn và không sửa backend.
- Ngân sách dùng `/budgets` theo tháng/năm hiện tại; giao dịch gần đây dùng `/transactions`.
- Chưa có API mục tiêu tài chính: hiển thị “Sắp ra mắt”, không tạo số liệu giả hoặc nút lưu giả.
- Biểu đồ theo tuần chia tháng thành các khoảng 7 ngày; có thể xuất hiện tuần 5. Chọn “12 tháng gần nhất” để xem thống kê tháng.

## Kiểm tra

- `npm.cmd run build`: thành công. Vite vẫn cảnh báo bundle JavaScript lớn hơn 500 kB, không phải lỗi build.
- `npm.cmd run lint`: thành công, không lỗi.
- Edge headless với API giả lập trong hồ sơ trình duyệt riêng: kiểm tra 1536, 1280, 768, 390 px; không tràn ngang; đủ bốn thẻ tổng quan.
- Đã kiểm tra drawer mobile, tìm kiếm, lọc thu nhập, biểu đồ, trạng thái rỗng/lỗi và dashboard sáng khi theme lưu là dark.
- Không phát hiện ngoại lệ JavaScript trong kiểm tra trình duyệt. Đây là kiểm tra UI bằng fixture; chưa xác minh dữ liệu trên MongoDB/API đang triển khai của bạn.
