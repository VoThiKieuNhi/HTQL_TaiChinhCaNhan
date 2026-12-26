# Trang /history

Hoàn thiện giao diện sáng/pastel, bộ lọc phía trên và bảng lịch sử có phân nhóm theo ngày. Giữ nguyên sidebar, thiết kế header, route, backend và MongoDB. Chỉ bổ sung subtitle cho /history trong MainLayout.

## File sửa/thêm

- front-end/src/pages/TransactionsPage.jsx: nhánh giao diện riêng cho mode history, giữ API và form CRUD dùng chung.
- front-end/src/components/transactions/HistoryFilters.jsx: tìm kiếm, loại, danh mục, từ/đến ngày, sắp xếp và xuất Excel.
- front-end/src/styles/history.css: CSS giới hạn trong history, card trắng, pastel, responsive và cuộn ngang trong bảng.
- front-end/src/layouts/MainLayout.jsx: subtitle của history.
- front-end/scripts/verifyHistoryUI.mjs: kiểm thử trình duyệt biệt lập.
- HISTORY_UI_CHANGES.md: ghi nhận thay đổi và kiểm tra.

## Dữ liệu và chức năng

Dùng transactionApi hiện có; không thêm dữ liệu mẫu vào ứng dụng. API xử lý loại, danh mục và khoảng ngày. Tìm kiếm ghi chú/danh mục và sắp xếp chạy trên danh sách trả về trước khi phân trang. Ngày lọc sử dụng múi giờ Việt Nam theo utility hiện có.

Giữ xem chi tiết, sửa/xóa và cơ chế refresh sau mutation. Giao dịch có một trường note chung cho mô tả/ghi chú nên cả nội dung và ghi chú lấy từ trường thật này. Excel dùng exportRevenueToExcel hiện có, xuất tập đang lọc hoặc các mục được chọn. Nút bị vô hiệu khi đang tải, lỗi hoặc không có dữ liệu.

## Kiểm tra

- npm run build: PASS; còn cảnh báo bundle lớn hơn 500 kB.
- npm run lint: PASS.
- Edge headless trên bản build: PASS tìm kiếm, loại, danh mục, khoảng ngày, mới nhất/cũ nhất, phân trang, xem chi tiết, sửa/xóa và cập nhật ngay, empty state và error/retry.
- Tải file .xlsx thật qua utility hiện có và đọc workbook xác nhận số dòng: PASS.
- 1536, 1280, 768 và 390 px: không overflow toàn trang, panel sáng. Không ghi nhận lỗi console/runtime trong kịch bản kiểm tra.
- Kiểm thử trình duyệt dùng API fixtures biệt lập trong script, không ghi MongoDB; không thay thế kiểm thử đăng nhập với API production và dữ liệu người dùng thật.
- Ảnh và kết quả: front-end/test-artifacts/history/.

Dừng sau /history để người dùng kiểm tra.
