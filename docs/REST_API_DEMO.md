# Trình diễn REST API – Ví Của Tôi

Ứng dụng quản lý tài chính cá nhân phục vụ đồ án Phát triển ứng dụng hướng dịch vụ, Đại học Trà Vinh.

## 1. Kiến trúc Client–Server

```mermaid
sequenceDiagram
  participant U as Người dùng
  participant R as React/Vite
  participant A as Axios
  participant E as Express REST API
  participant M as MongoDB/Mongoose
  U->>R: Thêm khoản chi
  R->>A: amount, type, category, date, note
  A->>E: POST /api/transactions + Bearer JWT
  E->>E: Xác minh JWT, tài khoản, validation, chủ sở hữu
  E->>M: Lưu Transaction thuộc userId từ JWT
  M-->>E: Bản ghi mới
  E-->>A: HTTP 201, JSON data.transaction
  A-->>R: Cập nhật danh sách và thống kê
  R-->>U: Hiển thị khoản chi mới
```

React xử lý tương tác và hiển thị; Axios tập trung base URL và Authorization. Express tách routes → middleware → controller → service → Mongoose. MongoDB giữ dữ liệu lâu dài. JWT ký bằng secret hiện có, middleware đọc lại User để kiểm tra trạng thái và quyền. Admin sử dụng cùng API đăng nhập email/password, quyền lấy từ server. Google Identity Services gửi ID token tới `/auth/google`; backend xác minh bằng `google-auth-library`, sau đó cấp JWT của ứng dụng.

## 2. Công nghệ và hợp đồng API

- Express 4, MongoDB/Mongoose, bcrypt, jsonwebtoken, express-validator, CORS.
- OpenAPI 3.0.3 + `swagger-ui-express`; đặc tả ở `back-end/src/docs/openapi.js`.
- Swagger: `http://localhost:5000/api-docs`.
- JSON đặc tả: `http://localhost:5000/api-docs/openapi.json`.
- Snapshot: `docs/openapi.json`; bảng endpoint: [API_INVENTORY.md](./API_INVENTORY.md).
- Postman Collection 2.1: [ViCuaToi_REST_API.postman_collection.json](./postman/ViCuaToi_REST_API.postman_collection.json).

Response thông thường: `{success:true,message,data}`. Lỗi: `{success:false,message}`. Giữ nguyên hai ngoại lệ tương thích: health có `timestamp` ở cấp đầu; GET budgets có `data` là mảng và không có `message`. Goal/Budget dùng `_id`; Category/Transaction/User dùng `id`. Client không được giả định mọi tài nguyên có cùng key ID.

POST tạo thường trả 201; ngân sách upsert trả 200. PUT hiện cập nhật từng trường; đây là hợp đồng đang được frontend sử dụng, chưa chuyển sang thay thế toàn bộ tài nguyên. DELETE trả 200 và `data.id`, không trả 204. 400 cho validation/ràng buộc nghiệp vụ, 401 cho thiếu/sai JWT hoặc sai đăng nhập, 403 cho tài khoản khóa/quyền Admin, 404 cho ID không tồn tại/không thuộc user, 409 cho xung đột đóng góp hoặc liên kết Google, 503 khi Google Client ID chưa cấu hình, 500 cho lỗi máy chủ.

## 3. Cách chạy

Bảng tổng hợp các nhóm (bảng từng method/URL/request/response/status đầy đủ tại API_INVENTORY.md):

| Nhóm | Prefix URL | Số operations | Quyền |
|---|---|---:|---|
| Health | /api/health | 1 | Công khai |
| Xác thực | /api/auth | 5 | Register/login/google công khai; profile cần JWT |
| Danh mục | /api/categories | 4 | JWT, tài nguyên của user |
| Giao dịch | /api/transactions | 5 | JWT, tài nguyên của user |
| Ngân sách | /api/budgets | 2 | JWT, tài nguyên của user |
| Mục tiêu/đóng góp | /api/goals | 7 | JWT, tài nguyên của user |
| Thống kê | /api/statistics | 2 | JWT, dữ liệu của user |
| Dashboard | /api/dashboard | 1 | JWT, dữ liệu của user |
| Admin | /api/admin | 7 | JWT và role Admin |

Terminal backend, thư mục `back-end`:

```powershell
npm install
npm run docs:generate
npm run dev
```

Giữ cấu hình MongoDB, port 5000, JWT và Google hiện có. Không chạy seed Admin để chuẩn bị demo nếu tài khoản đang hoạt động. Có thể dùng `npm run verify:admin` để kiểm tra chỉ đọc, không in mật khẩu/JWT.

Terminal frontend, thư mục `front-end`:

```powershell
npm install
npm run dev
```

Truy cập URL Vite in trong terminal. Không sửa `.env` nếu đã gọi đúng backend. `docs:generate` tạo lại OpenAPI JSON, bảng endpoint và Postman từ cùng một nguồn; không ghi dữ liệu MongoDB.

## 4. Swagger UI

1. Mở `/api-docs`, mở nhóm Hệ thống, GET health → Try it out → Execute. Kết quả phải 200.
2. Tạo tài khoản demo riêng qua POST `/auth/register` với email demo do bạn chọn và mật khẩu nhập trực tiếp. Không dùng tài khoản thật khi trình chiếu.
3. POST `/auth/login`, lấy `data.token` trong response. Không chụp/đưa token vào bài nộp.
4. Nút Authorize → dán **chỉ token**, Swagger tự thêm `Bearer`. JWT không được lưu bền qua tùy chọn persistAuthorization.
5. GET profile/categories/transactions để chứng minh xác thực và dữ liệu riêng.
6. Trước POST/PUT/PATCH/DELETE, đọc ghi chú tác động và dùng đúng ID demo. Ví dụ ID trong tài liệu chỉ là minh họa, phải thay bằng ID vừa tạo.
7. Logout trong Authorize rồi GET transactions sẽ trả 401. Swagger vẫn công khai tài liệu, nhưng endpoint nghiệp vụ giữ middleware như trước.

## 5. Minh họa CRUD giao dịch

Tạo danh mục expense qua POST `/api/categories`:

```json
{"name":"Ăn uống demo","type":"expense"}
```

Lấy `data.category.id`. Tạo khoản chi qua POST `/api/transactions`:

```json
{"amount":50000,"type":"expense","category":"507f1f77bcf86cd799439011","date":"2026-11-14T05:00:00.000Z","note":"Bữa trưa demo"}
```

Ví dụ response minh họa (ID không phải dữ liệu thật):

```json
{"success":true,"message":"Transaction created successfully","data":{"transaction":{"id":"507f1f77bcf86cd799439012","amount":50000,"type":"expense","note":"Bữa trưa demo","date":"2026-11-14T05:00:00.000Z","user":"507f1f77bcf86cd799439013","category":{"id":"507f1f77bcf86cd799439011","name":"Ăn uống demo","type":"expense"},"createdAt":"2026-11-14T05:00:00.000Z"}}}
```

Tiếp theo GET `/transactions/{id}`; PUT cùng URL với `{"amount":60000}`; GET lại xác nhận 60000; DELETE cùng URL; GET lại phải 404. Sau khi xóa giao dịch, mới xóa danh mục demo nếu không có ngân sách liên kết. Không xóa danh mục/tài khoản có dữ liệu thật.

Trong demo tại thời điểm khác, dùng ngày hiện tại và chọn đúng tháng/năm trên giao diện để thấy giao dịch trong Dashboard. Dashboard chỉ tính tháng hiện tại theo Asia/Ho_Chi_Minh.

## 6. Postman

Xem [hướng dẫn import](./postman/README.md). Collection có 34 request, chia 9 nhóm, dùng `baseUrl`, `token`, `adminToken`, `categoryId`, `transactionId`, `goalId`, `fundingId`, `userId`. Login/register lưu JWT và request tạo lưu ID vào collection variables. Chạy từng request; các bài test mặc định kỳ vọng thành công, vì vậy request cố ý gây 401/403/404 sẽ báo test status thất bại dù đó là kết quả demo mong muốn.

## 7. Kịch bản JWT và phân quyền

- Không Authorization → GET transactions → 401.
- JWT User → GET admin/users → 403.
- Tạo hai tài khoản demo A/B. A tạo danh mục/giao dịch/mục tiêu. Dùng JWT B và ID A → GET/PUT/DELETE tài nguyên phải 404; B không thể dùng category A để tạo giao dịch hoặc ngân sách.
- Đăng nhập Admin hiện có bằng thông tin do người vận hành nhập. GET admin/dashboard và admin/users. Khóa/mở khóa chỉ tài khoản demo, kiểm tra JWT demo bị khóa nhận 403.
- Không trình diễn xóa Admin thật. DELETE user xóa cả dữ liệu tài chính liên quan; cơ chế hiện tại dùng nhiều lệnh MongoDB, chưa phải transaction đa collection.

## 8. Chứng minh Frontend thực sự gọi API

Mở DevTools → Network → Fetch/XHR, xóa danh sách request trước mỗi thao tác:

| Chức năng UI | Module Axios | Request thật |
|---|---|---|
| Login/Register/Admin login | authApi.js + AuthContext | POST auth/login, auth/register |
| Google | SocialAuthButton + authApi.js | POST auth/google với credential GIS |
| Giao dịch /income /expenses /history | transactionApi.js | GET/POST transactions; GET/PUT/DELETE transactions/:id |
| Danh mục | categoryApi.js | GET/POST categories; PUT/DELETE categories/:id |
| Ngân sách | budgetApi.js | GET budgets?month&year; POST budgets |
| Mục tiêu/đóng góp | goalApi.js | CRUD goals; PATCH add-funds/undo-last-fund |
| Báo cáo | statisticsApi.js | GET statistics/monthly?year; categories?year&month&type=expense |
| Dashboard | dashboardApi.js và các module liên quan | GET dashboard, giao dịch/ngân sách/mục tiêu |
| Quản lý User | adminApi.js | GET/POST admin/users; GET/PUT/DELETE users/:id; PATCH status |

Khi thêm khoản chi từ UI, chỉ rõ URL/method/status/request/response trong Network (che Authorization). Reload trang, dữ liệu vẫn còn. Trong MongoDB Compass, lọc đúng `_id` từ response để chứng minh bản ghi tồn tại; không chỉnh/xóa bản ghi thật. Sửa trong UI rồi GET cùng ID bằng Postman để thấy số tiền mới. Xóa bản ghi demo trong UI rồi GET lại 404.

Các trang dùng Axios thật và hook refresh sau mutation. Fixtures chỉ nằm trong scripts/test-artifacts. Chức năng UI được tính từ giao dịch thật; icon, nhãn danh mục gợi ý và minh họa trang auth không phải dữ liệu tài chính giả.

## 9. Kiểm tra REST và giới hạn đã xác định

- JWT, Admin middleware, validation và error handler tập trung đã có; tài nguyên tài chính truy vấn theo `user`/`userId` của JWT.
- Giao dịch hỗ trợ lọc loại/danh mục/khoảng ngày hoặc cặp tháng/năm. Search/sort/phân trang là xử lý frontend, chưa có tham số server tương ứng.
- Danh mục lọc type; API chưa validate type query ở GET (giá trị không hợp lệ hiện trả mảng rỗng). Không ghi nhận điều này là validation đã hoàn thiện.
- Goals và Admin users chưa có phân trang server. Danh sách lớn cần tối ưu sau; không thêm phân trang mặc định vì sẽ làm frontend đang lấy toàn bộ dữ liệu bị thiếu.
- Monthly trả 12 tháng theo year (hoặc 12 tháng gần nhất). UI tự lọc tháng, API này không áp dụng month/type. Categories stats mặc định expense, không cộng income.
- Ngân sách là POST upsert; chưa có endpoint xóa ngân sách. Không tạo endpoint giả trong tài liệu.
- Funding history nằm trong Goal; chưa có endpoint sửa/xóa một khoản bất kỳ. Undo chỉ phần tử cuối và bắt buộc fundingId, trả 409 nếu lịch sử đổi. Add-funds không tạo transaction thu/chi.
- CORS hiện cho phép mọi origin với Bearer header; phù hợp demo local. Chưa giới hạn origin cho triển khai công khai; không sửa hợp đồng hiện tại.
- Chưa có rate limit, refresh token, phân trang server hoặc transaction đa collection cho admin delete. Đây là giới hạn, không tuyên bố mức sẵn sàng production.
- Google thành công cần cấu hình Client ID/origin và credential thật. Test token rỗng không thay thế việc demo popup Google thật.
- Ứng dụng duy trì vài khác biệt response nói trên và PUT dạng cập nhật từng trường để tương thích frontend.

## 10. Kiểm thử và kết quả

Trong `back-end`: `npm run test:api`. Bộ test dùng HTTP thật và MongoDB hiện cấu hình, tạo tài khoản demo có ID riêng và mật khẩu ngẫu nhiên trong bộ nhớ; dọn theo ID riêng trong finally. Không sửa tài khoản Admin hiện có, không log JWT/mật khẩu. Đừng tắt tiến trình giữa lượt test vì có thể để lại fixtures chưa dọn.

Bộ test kiểm tra CRUD, GET, validation, 401/403/404/409, ownership, ngân sách upsert, đóng góp/undo, thống kê, CORS, Swagger HTML/asset/JSON và đối chiếu tất cả routes với OpenAPI/Postman. Kết quả thực thi nằm ở [REST_API_TEST_RESULTS.json](./REST_API_TEST_RESULTS.json). Dữ liệu báo cáo chỉ gồm tên kiểm tra, method/path/status, không chứa mật khẩu/token.

Kết quả lượt hoàn thiện này: **PASS 82 request HTTP**; dữ liệu test đã dọn và số bản ghi còn lại của các ID test là 0. Backend khởi động tại cổng 5000, health/Swagger trả 200. Kiểm tra Edge headless đã xác nhận đủ 34 operations, nút Authorize và Try it out gửi GET health thật nhận 200, không có lỗi JavaScript console. Kết quả tại [SWAGGER_UI_TEST_RESULTS.json](./SWAGGER_UI_TEST_RESULTS.json). Có thể chạy lại `node scripts/verifySwaggerUI.mjs` trong backend sau khi server chạy; script trình duyệt này cần Microsoft Edge trên Windows.

Frontend: `npm run lint`, `npm run build`. Build có cảnh báo kích thước chunk hiện hữu; không chặn build. Postman được kiểm tra cấu trúc và khớp endpoint; chưa tự động chạy ứng dụng Postman Desktop. Không có kết quả Google OAuth thành công với tài khoản thật trong lượt kiểm thử này.

## 11. File và API bổ sung

Không bổ sung/thay tên endpoint nghiệp vụ. Chỉ thêm `/api-docs` và `/api-docs/openapi.json` cho tài liệu. `src/app.js` gắn Swagger trước notFound, giữ các middleware nghiệp vụ cũ. `package.json`/lock thêm swagger-ui-express và lệnh docs:generate/test:api. Tạo `src/docs/openapi.js`, `scripts/generateApiDocs.mjs`, `scripts/verifyRestApi.mjs`, tài liệu/collection/JSON trong docs. Không sửa frontend, .env, model hoặc collection.

Script bổ sung: `back-end/scripts/verifySwaggerUI.mjs`. Danh sách file docs: `REST_API_DEMO.md`, `API_INVENTORY.md`, `openapi.json`, `REST_API_TEST_RESULTS.json`, `SWAGGER_UI_TEST_RESULTS.json`, `postman/README.md`, `postman/ViCuaToi_REST_API.postman_collection.json`.

Nguồn tham khảo thư viện: https://github.com/scottie1984/swagger-ui-express và https://spec.openapis.org/oas/v3.0.3 .
