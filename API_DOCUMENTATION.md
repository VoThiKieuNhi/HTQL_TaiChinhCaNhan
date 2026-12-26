# API_DOCUMENTATION — Ví Của Tôi

Tài liệu đối chiếu source ngày 23/12/2026. URL mặc định `http://localhost:5000`, có thể khác theo cấu hình triển khai. Có **48 operation `/api`** đã đăng ký trong `back-end/src/app.js`; Swagger UI tại `/api-docs/`, OpenAPI JSON tại `/api-docs/openapi.json`. Hai đường dẫn tài liệu này ngoài `/api` và không cần JWT.

## Quy ước

- Gửi `Content-Type: application/json` cho body JSON và `Accept: application/json`; frontend Axios hiện đặt cả hai. Server cũng chấp nhận form URL-encoded và hiện **không kiểm tra chặt Accept**: yêu cầu `Accept: text/html` tới health vẫn nhận JSON 200.
- Các API có quyền JWT yêu cầu `Authorization: Bearer <access-token>`; tài nguyên tài chính được lọc theo người dùng, admin cần thêm `role=admin`. `refresh` và `logout` dùng cookie phiên HttpOnly; gửi credentials và origin được CORS cho phép.
- Thành công thường là `{ "success": true, "message": "...", "data": {...} }`; một số endpoint không có `data` hoặc `message` (ví dụ GET budgets), health dùng `timestamp`. Lỗi có dạng `{ "success": false, "message": "..." }`; validation có thể bổ sung chi tiết.
- Mã thường gặp: 200/201 thành công, 400 dữ liệu không hợp lệ, 401 thiếu/hết hạn JWT hoặc credential sai, 403 không đủ quyền/tài khoản khóa, 404 không tồn tại hoặc không thuộc user, 409 xung đột, 413 body quá giới hạn, 429 quá số lần OTP, 500 lỗi server, 503 dịch vụ phụ trợ chưa sẵn sàng. Không phải endpoint nào cũng trả tất cả mã; danh sách trong bảng là mô tả OpenAPI, không phải bảo đảm đầy đủ mọi nhánh.
- `{id}` là MongoDB ObjectId. Các tên như `TransactionCreate` là schema trong OpenAPI; xem `/api-docs/` hoặc `back-end/src/docs/openapi.js` để biết trường bắt buộc và ví dụ. PUT hiện cập nhật từng trường được cung cấp, không yêu cầu thay thế toàn bộ tài nguyên.
- `GET /api/notifications` trả số chưa đọc toàn bộ tài khoản, còn danh sách phân trang. `POST /api/budgets` là thao tác tạo hoặc cập nhật hạn mức theo user/danh mục/tháng/năm, trả 200; API hiện không có DELETE budget.

# Danh mục REST API thực tế

Tổng: 48 operations. URL dưới đây đã gồm /api. Request/response chi tiết tại Swagger và docs/openapi.json.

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


## Ví dụ giao dịch

```http
POST /api/transactions HTTP/1.1
Authorization: Bearer <access-token>
Content-Type: application/json
Accept: application/json

{"type":"expense","amount":250000,"category":"<category-id>","date":"2026-12-23T10:30:00+07:00","note":"Ăn trưa"}
```

`GET /api/transactions` hỗ trợ `type`, `category`, `month` + `year`, hoặc `startDate` + `endDate`. Danh mục phải thuộc người dùng và cùng loại giao dịch. Người dùng có thể tạo nhiều giao dịch có cùng số tiền/ngày; backend chưa có idempotency key hoặc chống trùng giao dịch tổng quát. Màn quét OCR chỉ cảnh báo dựa trên loại, ngày và số tiền, không bảo đảm phát hiện trùng.

## Xác thực, OCR và dịch vụ bên ngoài

- Google: `POST /api/auth/google` chỉ nhận `credential` ID token; backend xác minh với Google và dùng client ID từ cấu hình. Kiểm thử bằng khóa thử đã được chạy; đăng nhập thật phụ thuộc Google Cloud, origin và tài khoản Google.
- OTP: gửi, xác minh, hoàn tất theo ba endpoint trong bảng. Mã sáu số băm, hiệu lực 5 phút, giới hạn gửi/nhập sai; yêu cầu SMTP được cấu hình. Kiểm thử SMTP cục bộ không chứng minh thư Gmail đã được giao; xem `docs/SMTP_SETUP.md`.
- OCR dùng Tesseract.js trên trình duyệt, không có endpoint OCR riêng. Kết quả được người dùng kiểm tra rồi lưu qua API transactions. Dữ liệu ngôn ngữ cần tải khi quét lần đầu; xem `docs/OCR_BANKING.md`.
- Chưa có API liên kết ngân hàng hoặc webhook, chưa có đồng bộ và chưa có chống trùng theo mã nhà cung cấp. Không có endpoint nào trong bảng đại diện cho các chức năng này.

## Phạm vi kiểm thử lần rà soát

- `test:api`: HTTP thực và MongoDB với dữ liệu kiểm thử riêng; đối chiếu toàn bộ route/OpenAPI, CORS, JWT, quyền, CRUD tài chính, dashboard và admin, sau đó xóa dữ liệu thử.
- `test:settings`, `test:account`, `verifyGoogleAuth.mjs`, `verifyGoalModule.mjs`, `verifySmtpFlow.mjs`: kiểm tra thông báo, tài khoản, JWT, Google bằng chứng thư thử và SMTP cục bộ. Không chứng minh Google/Gmail thật.
- `testReceiptParser.mjs`: kiểm thử phân tích chuỗi OCR; chưa chứng minh nhận diện ảnh thật. `verifyAuthUI.mjs` và `verifyFintechUI.mjs` dùng API giả lập để kiểm tra một số luồng và giao diện; không chứng minh toàn bộ nút frontend-to-backend hoạt động với dữ liệu thật.
