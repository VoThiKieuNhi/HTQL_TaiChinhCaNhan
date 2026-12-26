# Hoàn thiện /goals

## Phạm vi và file

- front-end/src/pages/FinancialGoalsPage.jsx: summary, danh sách card, bộ lọc, trạng thái, form và validation.
- front-end/src/styles/goals.css: giao diện sáng/pastel và responsive giới hạn trong goals.
- front-end/src/layouts/MainLayout.jsx: chỉ bổ sung subtitle /goals, không đổi thiết kế header.
- front-end/scripts/verifyGoalsUI.mjs: kiểm thử trình duyệt biệt lập.
- GOALS_UI_CHANGES.md: ghi nhận thay đổi.

Không sửa backend, Goal API, MongoDB, sidebar, route hay các trang khác. Ứng dụng dùng goalApi và cơ chế refresh sau mutation hiện có, không chứa dữ liệu giả.

## Hành vi

Hoàn thành khi currentAmount >= targetAmount, ưu tiên trước trạng thái deadline. Quá hạn khi ngày deadline trước ngày hiện tại tại Việt Nam. Sắp đến hạn từ hôm nay đến 7 ngày tới. Đang thực hiện gồm mục tiêu chưa hoàn thành và chưa quá hạn; bộ lọc này bao gồm sắp đến hạn. Deadline vẫn không bắt buộc theo API hiện có.

Thanh tiến độ giới hạn 100%; con số phần trăm vẫn thể hiện phần tiết kiệm vượt mục tiêu. Tổng tiền tiết kiệm cộng currentAmount của tất cả mục tiêu. Số tiền mục tiêu phải dương, tiền hiện tại không âm, tên không chỉ có khoảng trắng, ngày nhập phải hợp lệ. Tiết kiệm mục tiêu không tự tạo giao dịch thu/chi.

## Kiểm tra

- npm run build: PASS; cảnh báo bundle lớn hơn 500 kB vẫn còn.
- npm run lint: PASS.
- Edge headless: PASS thêm/sửa/xóa, cập nhật danh sách và summary, trạng thái hoàn thành khi vượt mục tiêu, bốn trạng thái, bộ lọc, validation tiền, empty và lỗi có thử lại.
- Responsive 1536/1280/768/390 px: không overflow toàn trang, card và modal trắng. Không ghi nhận lỗi console/runtime trong kịch bản.
- Kiểm thử dùng API fixtures biệt lập trong script; không ghi MongoDB. Chưa thực hiện CRUD với tài khoản/dữ liệu production thật.
- Kết quả và ảnh: front-end/test-artifacts/goals/.

Dừng sau /goals để người dùng kiểm tra.
