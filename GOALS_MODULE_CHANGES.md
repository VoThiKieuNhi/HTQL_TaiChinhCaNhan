# Hoàn thiện module /goals

## File tạo mới

- front-end/src/components/goals/GoalDetail.jsx
- front-end/src/utils/goals.js
- front-end/scripts/verifyGoalMetrics.mjs
- front-end/scripts/verifyGoalModuleUI.mjs
- back-end/scripts/verifyGoalModule.mjs
- GOALS_MODULE_CHANGES.md

## File sửa

- back-end/src/models/FinancialGoal.js
- back-end/src/validators/goalValidator.js
- back-end/src/services/goalService.js
- back-end/src/controllers/goalController.js
- back-end/src/routes/goalRoutes.js
- front-end/src/api/goalApi.js
- front-end/src/pages/FinancialGoalsPage.jsx
- front-end/src/components/goals/GoalFunding.jsx
- front-end/src/styles/goals.css

## API / schema

- Mới: PATCH /api/goals/:id/undo-last-fund, body { fundingId }. fundingId là _id khoản cuối đang hiển thị; giúp từ chối thao tác cũ hoặc gửi lại thay vì vô tình hoàn tác khoản khác.
- Giữ PATCH /api/goals/:id/add-funds, tiếp tục cộng số dư và lưu fundingHistory.
- PUT /api/goals/:id hỗ trợ priority boolean, vẫn giữ CRUD cũ.
- Mọi route dùng authMiddleware; service truy vấn theo cả _id và user. Undo kiểm tra khoản cuối, số dư và mục tiêu còn khớp trước khi cập nhật nguyên tử số tiền, trạng thái và pop lịch sử. Từ chối nếu trừ sẽ âm hoặc dữ liệu đã thay đổi.
- Field mới: priority (false), completedAt (null). completedAt đánh dấu lần hoàn thành đầu tiên được ghi nhận, giữ lại sau undo để không chúc mừng lặp lại.
- fundingHistory đã có từ bước trước, không tạo collection mới.

## Giao diện

- Hoàn tác có xác nhận và thông báo, cập nhật list/detail/chart/history.
- Chi tiết gồm tên, mô tả, số tiền, còn thiếu, tiến độ, trạng thái, deadline, ngày tạo và chart tổng đóng góp từng tháng từ dữ liệu thật.
- Ưu tiên có ngôi sao và luôn đứng trước trong mọi cách sắp xếp.
- Đủ filter trạng thái và năm sort: deadline, tiến độ cao/thấp, còn thiếu nhiều nhất, mới tạo.
- Tiết kiệm mỗi tháng tính trên số tháng lịch còn lại làm tròn lên, tối thiểu một tháng khi chưa quá hạn. Không chia khi đã quá hạn/không có deadline. Tiền còn thiếu tối thiểu 0, tiến độ tối đa 100%.
- Thời gian dùng ngày Việt Nam. Lịch sử mới nhất theo thứ tự ghi nhận, không theo ngày người dùng nhập lùi.
- Chỉ đổi module goals; giữ sidebar/header và phong cách sáng pastel.

## Kiểm thử

- Service thực với persistence stub: sở hữu tài khoản, validation, đóng góp đồng thời, số dư âm, undo cũ/gửi lại, history rỗng, schema.
- Đúng chuỗi yêu cầu: target 10.000.000; thêm 500.000 và 1.000.000 thành 1.500.000/2 dòng; undo còn 500.000/1 dòng; thêm 9.500.000 thành completed/100%.
- Unit tính toán: 9.000.000 còn thiếu trong 9 tháng = 1.000.000/tháng; cùng ngày, 7 ngày, quá hạn, không deadline, vượt mục tiêu, cả năm kiểu sort, priority và nhóm tháng theo Việt Nam.
- Edge production build với API fixtures: chuỗi thêm/undo/hoàn thành; số tiền/tiến độ/còn thiếu; lịch sử; chart; priority/filter/sort; xóa goal; empty/error; bốn độ rộng; modal mobile không tràn; không lỗi console.
- npm run build và npm run lint: PASS. Còn cảnh báo bundle >500 kB.
- Không chạy ghi thử trên MongoDB/tài khoản thật; các kết quả trên không phải kiểm thử tích hợp MongoDB production.

## Tương thích dữ liệu

Không cần migration bắt buộc: tài liệu cũ thiếu priority/completedAt nhận default khi đọc bằng model, history thiếu được xem là rỗng. Không backfill đóng góp từ số dư ban đầu. Không thể suy ra lần hoàn thành trong quá khứ của dữ liệu cũ; completedAt chỉ ghi nhận khi có thao tác hoàn thành theo logic mới. Nếu người dùng từng sửa currentAmount xuống thấp hơn khoản cuối thì undo bị từ chối, không tự sửa tiền hay lịch sử.

Khởi động lại backend nếu server không tự reload để nhận route/schema mới.

## Kiểm tra bổ sung theo yêu cầu tiếp tục

- Sửa front-end/src/components/goals/GoalDetail.jsx: bổ sung progress bar trong chi tiết, cập nhật từ 100% xuống 5% khi hoàn tác khoản làm hoàn thành mục tiêu.
- Sửa front-end/scripts/verifyGoalModuleUI.mjs: kiểm tra rõ trạng thái Hoàn thành -> Đang thực hiện và progress bar sau undo.
- Tạo back-end/scripts/verifyGoalPersistence.mjs: kiểm thử service/model với MongoDB thật bằng một mục tiêu tạm thuộc owner ID riêng. Không tạo/sửa user và không gọi login/register. Mục tiêu tạm đã được xóa sau kiểm thử.
- MongoDB thật: CRUD, quyền sở hữu, 500.000 + 1.000.000 = 1.500.000, hai lịch sử đúng ngày/ghi chú, undo còn 500.000/một lịch sử, thêm 9.500.000 thành completed, undo trở lại active/500.000, ưu tiên và xóa: PASS.
- Trình duyệt vẫn dùng API fixtures biệt lập: chuỗi cập nhật, progress bar, chi tiết, biểu đồ, filter/sort, ưu tiên, responsive và console: PASS.
- Chạy lại unit service, unit metrics, npm run build và lint: PASS. Vẫn có cảnh báo bundle >500 kB.
- Không thêm API/schema ở lần tiếp tục này; dùng các endpoint/field goals đã hoàn thiện trước đó. Không đổi login/register/authRoutes/AuthContext/API URL/port/.env/MongoDB connection/sidebar/dashboard.
- Kết quả MongoDB thật ở phần này bổ sung cho giới hạn kiểm thử được ghi ở phần trước; không phải kiểm thử đăng nhập end-to-end với tài khoản người dùng.
