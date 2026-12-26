# Thêm tiền và lịch sử đóng góp

## Thay đổi

- PATCH /api/goals/:id/add-funds nhận amount, date, note; kiểm tra đăng nhập, quyền sở hữu, số tiền dương, ngày hợp lệ và giới hạn ghi chú.
- Cộng currentAmount, thêm fundingHistory và cập nhật trạng thái trong cùng một cập nhật có điều kiện. Các đóng góp đồng thời được thử lại khi số dư thay đổi, tránh mất khoản đóng góp.
- Model thêm subdocument amount/date/note/createdAt. Mục tiêu cũ mặc định có lịch sử rỗng; không tạo lịch sử giả từ số dư ban đầu.
- Card có Thêm tiền, Sửa / cập nhật, Xóa và Xem lịch sử đóng góp. Modal sáng/pastel, báo lỗi, khóa submit khi đang lưu; refresh dùng cơ chế mutation hiện có.
- Phần trăm và thanh tiến độ không vượt 100%. Lịch sử sắp theo thời điểm ghi nhận mới nhất trước, hiển thị ngày đóng góp theo Việt Nam.
- Chỉnh sửa số tiền thủ công vẫn hoạt động nhưng không tạo dòng đóng góp. Đóng góp không tự tạo giao dịch thu/chi.

## File sửa/thêm

- back-end/src/models/FinancialGoal.js
- back-end/src/validators/goalValidator.js
- back-end/src/services/goalService.js
- back-end/src/controllers/goalController.js
- back-end/src/routes/goalRoutes.js
- back-end/scripts/verifyGoalFunding.mjs
- front-end/src/api/goalApi.js
- front-end/src/pages/FinancialGoalsPage.jsx
- front-end/src/components/goals/GoalFunding.jsx
- front-end/src/styles/goals.css
- front-end/scripts/verifyGoalFundingUI.mjs
- GOAL_FUNDING_CHANGES.md

## Kiểm tra

- Build và lint frontend: PASS; cảnh báo kích thước bundle vẫn còn.
- Service thật với persistence stub trong bộ nhớ: kiểm tra sở hữu, số tiền/ngày không hợp lệ, 3000 + 500000 = 503000, còn thiếu 497000, thêm 1000000 = 1503000, completed, hai dòng lịch sử, ngày/ghi chú, đóng góp đồng thời và Mongoose schema validation: PASS.
- Edge với API fixtures: thêm hai lần, kiểm tra tổng/lịch sử và dòng mới nhất, CRUD goal cũ, trạng thái, responsive và console: PASS.
- Không ghi MongoDB/tài khoản thật trong kiểm thử; chưa kiểm thử tích hợp với MongoDB thật. Khởi động lại backend để nhận endpoint/model mới nếu server không tự reload.
