# Hoàn thiện giao diện Danh mục, Ngân sách, Thông tin cá nhân

## Phạm vi

Chỉ thay giao diện của `/categories`, `/budgets`, `/profile` theo ba ảnh reference: nền sáng, card trắng/pastel, bo góc, viền và shadow nhẹ. Giữ nguyên Dashboard, sidebar, khai báo route, backend, API và MongoDB. Không chỉnh `.env` hoặc `node_modules`.

## File đã sửa / thêm

| File (từ thư mục project) | Thay đổi |
| --- | --- |
| `front-end/src/pages/CategoriesPage.jsx` | Hai bộ lọc pastel; hai nhóm danh mục; tìm kiếm; ghép số tiền tháng hiện tại từ API giao dịch; giữ thao tác thêm/sửa/xóa. |
| `front-end/src/pages/BudgetManagement.jsx` | Bốn card tổng quan; bảng hạn mức; chọn tháng/năm; form tạo/cập nhật; biểu đồ và giao dịch liên quan. |
| `front-end/src/pages/ProfilePage.jsx` | Tải hồ sơ thật; bố cục hai cột; trạng thái đang tải/lỗi. |
| `front-end/src/layouts/MainLayout.jsx` | Cho đúng ba trang sử dụng header sáng hiện có, với tiêu đề và mô tả tương ứng. Không đổi route hoặc sidebar. |
| `front-end/src/components/dashboard/DashboardHeader.jsx` | Thêm props tùy chọn cho icon và đích tìm kiếm danh mục; giữ mặc định của Dashboard và các trang khác. |
| `front-end/src/components/management/categoryVisual.js` | Ánh xạ tên/loại danh mục sang icon và màu pastel. |
| `front-end/src/components/management/CategoryIcon.jsx` | Icon danh mục tái sử dụng ở card, bảng, thống kê và giao dịch. |
| `front-end/src/components/management/CategoryCard.jsx` | Card tên danh mục, số giao dịch, số tiền tháng, nút sửa/xóa. |
| `front-end/src/components/management/CategoryStatistics.jsx` | Tổng thu/chi, tỷ trọng chi tiêu, thanh tiến độ và mẹo quản lý. |
| `front-end/src/components/management/BudgetProgressRow.jsx` | Dòng ngân sách, tiến độ, số dư, cảnh báo và nút chỉnh hạn mức. |
| `front-end/src/components/management/BudgetCharts.jsx` | Donut, biểu đồ so sánh, chi tiêu lũy kế so với hạn mức tháng; empty state khi thiếu dữ liệu. |
| `front-end/src/components/management/ProfileSummary.jsx` | Avatar chữ cái từ tên thật, vai trò, thông tin tóm tắt và ngày tham gia. |
| `front-end/src/components/management/ProfileForm.jsx` | Form thông tin và mật khẩu, hiện/ẩn mật khẩu, Hủy/Lưu và validation hiện có. |
| `front-end/src/styles/management.css` | CSS giới hạn trong ba trang; desktop/tablet/mobile; vùng cuộn riêng cho bảng ngân sách. |
| `front-end/scripts/verifyManagementUI.mjs` | Kiểm tra trình duyệt bằng API contract fixtures trong bộ nhớ; không kết nối MongoDB. |
| `THREE_PAGE_UI_CHANGES.md` | Danh sách thay đổi và kết quả kiểm tra. |

## Dữ liệu và chức năng

- Giao diện ứng dụng dùng API hiện có, không đưa số liệu mẫu vào trang.
- Danh mục: số giao dịch lấy từ API danh mục; tổng tiền và tỷ trọng lấy từ giao dịch tháng hiện tại. Tìm kiếm/lọc không làm thay đổi tổng thống kê.
- Ngân sách: vẫn dùng `GET /budgets` và `POST /budgets` cho hạn mức tổng hoặc theo danh mục; không cộng trùng hạn mức tổng với các hạn mức con. Cảnh báo giữ ngưỡng hiện tại: trên 100% là vượt, từ 80% là gần vượt.
- Biểu đồ xu hướng thể hiện chi tiêu thực tế lũy kế và hạn mức tháng, không tạo lịch sử ngân sách giả. Không hiển thị tăng/giảm so với tháng trước khi chưa có dữ liệu so sánh.
- Hồ sơ: chỉ gửi `name`, `email`, và khi đổi mật khẩu thêm `currentPassword`, `newPassword`. Ngày sinh, điện thoại, địa chỉ, nghề nghiệp và thu nhập ước tính bị vô hiệu hóa vì API chưa hỗ trợ. Không có thông báo lưu giả cho các trường này.

## Kiểm tra

- `npm.cmd run build`: **PASS**. Có cảnh báo bundle lớn hơn 500 kB, không có lỗi build.
- `npm.cmd run lint`: **PASS**.
- Edge headless: **PASS** luồng thêm/đọc/sửa/xóa, tìm kiếm và lọc danh mục; lưu/cập nhật ngân sách tổng và danh mục; chọn tháng và empty state; tải/lưu/hủy hồ sơ; validation/hiện-ẩn mật khẩu và payload đúng trường.
- Responsive: **PASS** cả ba route ở 1536, 1280, 768, 390px; không tràn ngang trang. Bảng ngân sách cuộn trong vùng riêng.
- Khi tùy chọn theme là dark, các panel của ba trang vẫn trắng: **PASS**.
- Không ghi nhận console error hoặc runtime exception trong lượt kiểm tra cuối; 47 request được intercept trong bộ kiểm tra.

Kiểm tra thao tác dùng response theo hợp đồng API trong bộ nhớ trình duyệt để tuân thủ yêu cầu không sửa MongoDB. Đây là kiểm tra frontend, **không phải xác nhận ghi dữ liệu trên backend/MongoDB đang chạy**. Ứng dụng vẫn gọi API thật như trước; dữ liệu kiểm thử chỉ nằm trong script, không được import vào ứng dụng.

Ảnh kiểm tra: `front-end/test-artifacts/management/{categories,budgets,profile}-{1536,1280,768,390}.png`. Kết quả máy đọc: `front-end/test-artifacts/management/result.json`.
