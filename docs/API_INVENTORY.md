# Danh mục REST API thực tế

Tổng: 56 operations. URL dưới đây đã gồm /api. Request/response chi tiết tại Swagger và docs/openapi.json.

| Method | URL | Chức năng | Quyền | Request | Response thành công | HTTP |
|---|---|---|---|---|---|---|
| GET | /api/health | Kiểm tra backend | Công khai | — | success, message, timestamp | 200, 500 |
| POST | /api/auth/register | Đăng ký tài khoản User | Công khai | Register | data: user, token | 201, 400, 500 |
| POST | /api/auth/login | Đăng nhập email/mật khẩu | Công khai | Login | data: user, token | 200, 400, 401, 403, 500 |
| POST | /api/auth/google | Đăng nhập hoặc đăng ký Google | Công khai | GoogleCredential | data: user, token | 200, 400, 401, 403, 409, 500, 503 |
| POST | /api/auth/password-resets | Yêu cầu OTP khôi phục | Công khai | PasswordResetRequest | data:  | 200, 400, 500, 503 |
| POST | /api/auth/password-resets/verify | Xác minh OTP khôi phục | Công khai | PasswordResetVerify | data:  | 200, 400, 500 |
| POST | /api/auth/password-resets/complete | Đặt lại mật khẩu | Công khai | PasswordResetComplete | data:  | 200, 400, 500 |
| POST | /api/auth/refresh | Làm mới access token | Công khai | — | data:  | 200, 401, 500 |
| POST | /api/auth/logout | Thu hồi phiên hiện tại | Công khai | — | data:  | 200, 500 |
| POST | /api/auth/email-changes | Yêu cầu xác minh email mới | JWT, dữ liệu của chính user | EmailChangeRequest | data:  | 200, 400, 401, 403, 409, 500, 503 |
| POST | /api/auth/email-changes/verify | Xác minh cả hai email | JWT, dữ liệu của chính user | EmailChangeVerify | data: user, token | 200, 400, 401, 403, 409, 500 |
| GET | /api/auth/profile | Hồ sơ tài khoản hiện tại | JWT, dữ liệu của chính user | — | data: user | 200, 401, 403, 500 |
| PUT | /api/auth/profile | Cập nhật hồ sơ hoặc mật khẩu | JWT, dữ liệu của chính user | ProfileUpdate | data: user, token | 200, 400, 401, 403, 404, 409, 500, 503 |
| GET | /api/categories | Danh sách danh mục của tôi | JWT, dữ liệu của chính user | — + type | data: categories | 200, 401, 403, 500 |
| POST | /api/categories | Tạo danh mục | JWT, dữ liệu của chính user | CategoryCreate | data: category | 201, 400, 401, 403, 500 |
| PUT | /api/categories/{id} | Cập nhật danh mục | JWT, dữ liệu của chính user | CategoryUpdate + id | data: category | 200, 400, 401, 403, 404, 500 |
| DELETE | /api/categories/{id} | Xóa danh mục | JWT, dữ liệu của chính user | — + id | data: id | 200, 400, 401, 403, 404, 500 |
| GET | /api/transactions | Danh sách giao dịch của tôi | JWT, dữ liệu của chính user | — + type, category, month, year, startDate, endDate | data: transactions | 200, 400, 401, 403, 500 |
| POST | /api/transactions | Tạo giao dịch | JWT, dữ liệu của chính user | TransactionCreate | data: transaction | 201, 400, 401, 403, 404, 500 |
| GET | /api/transactions/{id} | Chi tiết giao dịch | JWT, dữ liệu của chính user | — + id | data: transaction | 200, 400, 401, 403, 404, 500 |
| PUT | /api/transactions/{id} | Cập nhật giao dịch | JWT, dữ liệu của chính user | TransactionUpdate + id | data: transaction | 200, 400, 401, 403, 404, 500 |
| DELETE | /api/transactions/{id} | Xóa giao dịch | JWT, dữ liệu của chính user | — + id | data: id | 200, 400, 401, 403, 404, 500 |
| GET | /api/budgets | Danh sách ngân sách theo kỳ | JWT, dữ liệu của chính user | — + month, year | data: array | 200, 400, 401, 403, 500 |
| POST | /api/budgets | Tạo hoặc cập nhật hạn mức | JWT, dữ liệu của chính user | BudgetSave | Budget | 200, 400, 401, 403, 500 |
| PUT | /api/budgets/{id} | Cập nhật hạn mức theo ID | JWT, dữ liệu của chính user | BudgetUpdate + id | Budget | 200, 400, 401, 403, 404, 500 |
| DELETE | /api/budgets/{id} | Xóa ngân sách theo ID | JWT, dữ liệu của chính user | — + id | data: id | 200, 400, 401, 403, 404, 500 |
| GET | /api/goals | Danh sách mục tiêu | JWT, dữ liệu của chính user | — | data: goals | 200, 401, 403, 500 |
| POST | /api/goals | Tạo mục tiêu | JWT, dữ liệu của chính user | GoalCreate | data: goal | 201, 400, 401, 403, 500 |
| GET | /api/goals/{id} | Chi tiết và lịch sử đóng góp | JWT, dữ liệu của chính user | — + id | data: goal | 200, 400, 401, 403, 404, 500 |
| PUT | /api/goals/{id} | Cập nhật mục tiêu | JWT, dữ liệu của chính user | GoalUpdate + id | data: goal | 200, 400, 401, 403, 404, 500 |
| PATCH | /api/goals/{id}/add-funds | Thêm tiền và lưu lịch sử | JWT, dữ liệu của chính user | AddFunds + id | data: goal | 200, 400, 401, 403, 404, 409, 500 |
| PATCH | /api/goals/{id}/undo-last-fund | Hoàn tác khoản đóng góp cuối | JWT, dữ liệu của chính user | UndoFunds + id | data: goal | 200, 400, 401, 403, 404, 409, 500 |
| DELETE | /api/goals/{id} | Xóa mục tiêu và lịch sử | JWT, dữ liệu của chính user | — + id | data: id | 200, 400, 401, 403, 404, 500 |
| GET | /api/statistics/monthly | Thu chi theo 12 tháng | JWT, dữ liệu của chính user | — + year | data: monthly | 200, 400, 401, 403, 500 |
| GET | /api/statistics/categories | Tổng giao dịch theo danh mục | JWT, dữ liệu của chính user | — + month, year, type | data: categories | 200, 400, 401, 403, 500 |
| GET | /api/dashboard | Tổng quan tài chính tháng hiện tại | JWT, dữ liệu của chính user | — | data: dashboard | 200, 401, 403, 500 |
| GET | /api/admin/dashboard | Thống kê toàn hệ thống | Admin | — | data: dashboard | 200, 401, 403, 500 |
| GET | /api/admin/users | Danh sách người dùng | Admin | — | data: users | 200, 401, 403, 500 |
| POST | /api/admin/users | Tạo người dùng | Admin | AdminCreate | data: user | 201, 400, 401, 403, 500 |
| GET | /api/admin/users/{id} | Chi tiết người dùng | Admin | — + id | data: user | 200, 400, 401, 403, 404, 500 |
| PUT | /api/admin/users/{id} | Cập nhật người dùng | Admin | AdminUpdate + id | data: user | 200, 400, 401, 403, 404, 409, 500, 503 |
| PATCH | /api/admin/users/{id}/status | Khóa hoặc mở khóa người dùng | Admin | StatusUpdate + id | data: user | 200, 400, 401, 403, 404, 500 |
| DELETE | /api/admin/users/{id} | Xóa người dùng và dữ liệu liên quan | Admin | — + id | data: id | 200, 400, 401, 403, 404, 500 |
| GET | /api/settings | Đọc cài đặt tài khoản | JWT, dữ liệu của chính user | — | data: settings | 200, 401, 403, 500 |
| PATCH | /api/settings | Lưu cài đặt tài khoản | JWT, dữ liệu của chính user | SettingsUpdate | data: settings | 200, 400, 401, 403, 500 |
| GET | /api/notifications | Danh sách thông báo và số chưa đọc | JWT, dữ liệu của chính user | — + page | data: notifications, unreadCount, total, page, pageSize | 200, 400, 401, 403, 500 |
| PATCH | /api/notifications/read-all | Đánh dấu tất cả đã đọc | JWT, dữ liệu của chính user | — | data:  | 200, 401, 403, 500 |
| PATCH | /api/notifications/{id} | Đánh dấu một thông báo đã đọc | JWT, dữ liệu của chính user | NotificationRead + id | data: notification | 200, 400, 401, 403, 404, 500 |
| DELETE | /api/notifications/{id} | Xóa thông báo | JWT, dữ liệu của chính user | — + id | data:  | 200, 400, 401, 403, 404, 500 |
| DELETE | /api/users/me | Xóa vĩnh viễn tài khoản hiện tại | JWT, dữ liệu của chính user | AccountDelete | data:  | 200, 400, 401, 403, 404, 500, 503 |
| GET | /api/bank-connections | Danh sách liên kết thử | JWT, dữ liệu của chính user | — | data: connections | 200, 401, 403, 500 |
| POST | /api/bank-connections | Tạo liên kết thử và khóa một lần | JWT, dữ liệu của chính user | BankCreate | data: connection, webhookPath, secret | 201, 400, 401, 403, 500, 503 |
| DELETE | /api/bank-connections/{id} | Ngắt liên kết thử | JWT, dữ liệu của chính user | — + id | data:  | 200, 400, 401, 403, 404, 500 |
| GET | /api/bank-connections/{id}/events | Lịch sử webhook thử | JWT, dữ liệu của chính user | — + id | data: events | 200, 400, 401, 403, 404, 500 |
| PATCH | /api/bank-connections/{id}/events/{eventId} | Duyệt sự kiện thử | JWT, dữ liệu của chính user | BankReview + id, eventId | data: event | 200, 400, 401, 403, 404, 409, 500 |
| POST | /api/bank-webhooks/sepay/test/{id} | Nhận webhook SePay Test | HMAC SePay Test | SepayWebhook + id, X-SePay-Timestamp, X-SePay-Signature | data: duplicate | 200, 400, 401, 403, 404, 409, 500, 503 |
