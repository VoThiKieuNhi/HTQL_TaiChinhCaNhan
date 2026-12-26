# Hoàn thiện riêng /income

Đã hoàn thiện trang Thu nhập theo phong cách sáng/pastel. Dừng tại trang này để người dùng kiểm tra; chưa thiết kế lại `/expenses`, `/reports`, `/history`, `/goals`, `/settings`.

## Các file thay đổi

- `front-end/src/pages/TransactionsPage.jsx`: thêm giao diện riêng khi `mode === 'income'`; giữ các handler/API CRUD, chi tiết, phân trang và xuất Excel hiện có. Đưa bộ lọc khoảng ngày vào khu vực nâng cao có thể mở/đóng.
- `front-end/src/components/transactions/IncomeOverview.jsx`: bốn card tổng quan từ API giao dịch: tổng thu tháng hiện tại, tháng trước, nguồn thu lớn nhất và số giao dịch thu. Không hiển thị phần trăm tăng/giảm khi tháng trước không có thu nhập.
- `front-end/src/components/transactions/IncomeCharts.jsx`: thu nhập theo ngày có giao dịch, donut tỷ trọng theo nguồn, loading/empty/error state. Biểu đồ lấy dữ liệu cùng bộ lọc với danh sách.
- `front-end/src/styles/income.css`: style giới hạn trong `.income-page`; card pastel, nền sáng, biểu đồ responsive, modal sáng và bảng cuộn riêng.
- `front-end/src/layouts/MainLayout.jsx`: subtitle chính xác cho Thu nhập; tìm kiếm ở header của `/income` giữ người dùng trong trang Thu nhập. Không sửa sidebar, route hoặc Dashboard.
- `front-end/scripts/verifyIncomeUI.mjs`: kiểm tra UI với API contract fixtures trong bộ nhớ; không ghi MongoDB.
- `INCOME_UI_CHANGES.md`: bản ghi thay đổi và kiểm tra.

## Dữ liệu

Ứng dụng sử dụng API thật hiện có, không thêm số liệu mẫu. Tổng quan luôn thể hiện tháng hiện tại/tháng trước, có ghi chú rõ; tìm kiếm, danh mục, tháng/năm và khoảng ngày áp dụng cho biểu đồ/danh sách. Thay đổi giao dịch làm tổng quan tải lại thông qua cơ chế refresh hiện có.

## Kiểm tra

- `npm.cmd run build`: PASS, chỉ có cảnh báo bundle hơn 500 kB.
- `npm.cmd run lint`: PASS.
- Edge: thêm, xem chi tiết, sửa, xóa khoản thu và tải lại tổng quan: PASS.
- Tổng tháng hiện tại/tháng trước, tìm kiếm, lọc danh mục/tháng/khoảng ngày và phân trang: PASS.
- Empty state; responsive tại 1536, 1280, 768, 390px; giao diện và modal trắng khi theme là dark: PASS.
- Trang Chi tiêu không nhận lớp giao diện Thu nhập: PASS.
- Không ghi nhận console error hoặc runtime exception trong lượt kiểm tra cuối.

Kiểm tra trình duyệt dùng API contract fixtures để không thay đổi MongoDB. Đây là kiểm tra luồng frontend, không phải xác nhận ghi dữ liệu trên backend đang chạy. Fixtures chỉ nằm trong script kiểm thử, không được import vào ứng dụng.

Ảnh chụp: `front-end/test-artifacts/income/income-1536.png` và các độ rộng khác. Kết quả: `front-end/test-artifacts/income/result.json`.
