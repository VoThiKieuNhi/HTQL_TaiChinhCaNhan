# Hoàn thiện riêng /expenses

Trang Chi tiêu dùng giao diện sáng/pastel đồng bộ với Dashboard và Thu nhập: bốn thẻ tổng quan, biểu đồ xu hướng hồng, donut theo danh mục, bộ lọc và danh sách có CRUD. Dừng tại `/expenses`, chưa triển khai trang tiếp theo.

## File đã sửa/thêm

| File | Thay đổi |
| --- | --- |
| `front-end/src/pages/TransactionsPage.jsx` | Nhánh giao diện riêng cho expense; tái sử dụng handler CRUD, form, chi tiết, bộ lọc, phân trang và xuất Excel hiện có. |
| `front-end/src/components/transactions/ExpenseOverview.jsx` | Tổng chi tháng này, tháng trước, danh mục chi nhiều nhất, số giao dịch; chỉ gọi API với type expense. |
| `front-end/src/components/transactions/ExpenseCharts.jsx` | Biểu đồ theo ngày và donut danh mục từ giao dịch đã lọc; loading/empty/error state. |
| `front-end/src/styles/expenses.css` | CSS riêng cho Chi tiêu; trắng/hồng pastel, số tiền đỏ, modal sáng, tablet hai cột, mobile một cột, bảng cuộn riêng. |
| `front-end/src/layouts/MainLayout.jsx` | Chỉ bổ sung subtitle của Chi tiêu đúng yêu cầu; giữ nguyên thiết kế header và sidebar. |
| `front-end/scripts/verifyExpensesUI.mjs` | Kiểm tra trình duyệt với dữ liệu trong bộ nhớ, không ghi MongoDB. |
| `EXPENSES_UI_CHANGES.md` | Ghi nhận phạm vi, file thay đổi và kết quả kiểm tra. |

## Dữ liệu và phạm vi

- Không chỉnh backend, MongoDB, API base URL, API client hoặc route.
- Không sửa các component/CSS của Income, Dashboard hoặc sidebar.
- Giao diện ứng dụng đọc API thật; dữ liệu mẫu chỉ nằm trong script kiểm thử, không import vào ứng dụng.
- Tổng quan thể hiện toàn bộ chi tiêu tháng hiện tại/tháng trước. Có chú thích rõ rằng bộ lọc áp dụng cho biểu đồ và danh sách.
- Tổng quan, biểu đồ, danh sách tải lại sau CRUD qua cơ chế refresh hiện có.
- Tháng/năm chọn bằng input tháng; tìm kiếm, danh mục, khoảng ngày nâng cao, phân trang và Excel được giữ lại.

## Kết quả

- `npm.cmd run build`: PASS; còn cảnh báo bundle trên 500 kB, không có lỗi build.
- `npm.cmd run lint`: PASS.
- Browser: thêm/xem chi tiết/sửa/xóa khoản chi và cập nhật tổng quan: PASS.
- Tổng tháng này/tháng trước không tính giao dịch income được thêm vào dữ liệu kiểm thử: PASS.
- Tìm kiếm, danh mục, tháng/năm, khoảng ngày, phân trang, empty state và thử lại sau lỗi tải: PASS.
- Responsive 1536, 1280, 768, 390px: PASS, không tràn ngang trang.
- Panel và modal vẫn trắng khi theme lưu là dark: PASS.
- Trang `/income` không nhận lớp giao diện Expense: PASS.
- Không ghi nhận console error/runtime exception trong lượt kiểm tra cuối.

Kiểm tra trình duyệt dùng API contract fixtures trong bộ nhớ, có một phản hồi lỗi chủ động để kiểm tra nút thử lại. Đây là kiểm tra frontend, không phải xác nhận ghi dữ liệu trên backend/MongoDB đang chạy.

Ảnh: `front-end/test-artifacts/expenses/expense-1536.png` và các kích thước khác. Kết quả: `front-end/test-artifacts/expenses/result.json`.
