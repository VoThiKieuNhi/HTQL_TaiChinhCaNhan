# Kiểm tra ổn định hệ thống trước demo

Hoàn tất lượt rà soát ngày 05/10/2026. Giữ nguyên giao diện đã duyệt, route, cấu hình API, .env, port backend 5000, kết nối MongoDB và mã login/register/auth. Chỉ sửa lỗi được xác định qua đọc mã và kiểm thử.

## Bảng kết quả

| Chức năng | Trạng thái | Đã test | Ghi chú |
|---|---|---|---|
| Auth | Đạt | Register/login API thật; đổi mật khẩu tài khoản kiểm thử; JWT hết hạn; logout; ProtectedRoute; form và responsive | Không sửa mã auth; thử lỗi form bằng API fixtures |
| Dashboard | Đạt | Thu 5.000.000, chi 100.000, số dư 4.900.000; thay đổi giao dịch cập nhật UI; biểu đồ và danh sách; tải/rỗng/lỗi | Đồng bộ tháng/tuần về ngày Việt Nam; tiến độ mục tiêu tối đa 100% |
| Category | Đạt | CRUD UI + API + MongoDB; cách ly user; chặn xóa/đổi loại khi còn dữ liệu liên kết | Không dữ liệu mẫu trong ứng dụng |
| Transaction | Đạt | CRUD UI + API + MongoDB; chi tiết; search/filter/phân trang/Excel; người dùng khác bị từ chối | Chặn số vượt giới hạn và ngày không tồn tại |
| Income | Đạt | Mở trang, API thật, responsive; loading/empty/error | Dùng transaction API type=income; CRUD chung đã kiểm thử |
| Expense | Đạt | Mở trang, API thật, responsive; loading/empty/error | Dùng transaction API type=expense; CRUD chung đã kiểm thử |
| Budget | Đạt trong API hiện có | Create/read/update UI + API + MongoDB; tổng chi/còn lại/vượt mức; danh mục expense và owner | Không có DELETE budget; không giả chức năng xóa |
| Reports | Đạt | Mở trang và API thống kê thật; loading/empty/error; responsive | Thu/chi và expense-only; các test filter chi tiết đã có từ bước hoàn thiện trang |
| History | Đạt | Mở trang/API thật; nhóm ngày; responsive; loading/empty/error | Dùng CRUD transaction và utility export hiện có |
| Goals | Đạt | CRUD UI/API/MongoDB; add funds; history; undo; completed trở lại active; ownership | Module giữ nguyên chức năng đã hoàn thiện |
| Profile | Đạt trong API hiện có | Đọc/cập nhật tên qua UI/API; đổi mật khẩu API; lỗi tải và responsive | Ngày sinh/điện thoại/địa chỉ/nghề nghiệp chưa có API, UI đã ghi rõ |
| Settings | Đạt trong API hiện có | Mở trang/responsive; review preference localStorage, đổi mật khẩu, export utility | Các chức năng chưa hỗ trợ vẫn thông báo rõ; test thao tác chi tiết có trong verifySettingsUI.mjs từ bước trước |
| Admin | Đạt | Login; dashboard; danh sách; tìm kiếm tên/email/không có kết quả qua browser fixture; đọc user API; khóa/mở khóa; xóa user kiểm thử; cascade; user thường bị chặn | Thêm error/retry thật và giữ nền sáng trong phần nội dung quản trị |

## Lỗi phát hiện và đã sửa

1. Validator giao dịch chấp nhận chuỗi `1e309` (chuyển thành Infinity) và ngày như 30/02. Bổ sung max an toàn cho số tiền và strict ISO date cho tạo/sửa/lọc ngày. Kiểm thử API trả 400.
2. Trang admin dashboard báo các số 0 khi tải lỗi; trang users hiển thị như danh sách rỗng khi API thất bại. Bổ sung trạng thái lỗi có thử lại, giữ loading tách biệt với dữ liệu rỗng.
3. Xóa admin chỉ đếm tổng admin, có thể bỏ qua trường hợp chỉ còn một admin đang hoạt động và những admin khác đã khóa. Dùng cùng kiểm tra last-active-admin như sửa/khóa; unit kiểm thử bảo vệ trường hợp này.
4. Nội dung admin còn chuyển sang nền tối theo preference cũ. CSS scoped giữ layout hiện tại, điều chỉnh bề mặt/card/form/header về sáng. Không sửa sidebar quản trị hoặc sidebar user.
5. Dashboard dùng tháng/ngày theo timezone trình duyệt trong khi backend tính theo Việt Nam; thống kê/chart có thể lệch ở ranh giới tháng. Dùng currentMonth/localDate chung, không đổi bố cục.
6. Phần trăm mục tiêu trên Dashboard có thể vượt 100% khi tiết kiệm vượt target. Giới hạn phần trăm hiển thị và giữ số tiền thật.
7. Thông báo xóa user chỉ nói đến giao dịch/danh mục dù backend xóa cả ngân sách/mục tiêu. Cập nhật nội dung xác nhận và chặn submit form admin lặp khi đang gửi.

Trong quá trình sửa, kiểm thử bắt được lỗi biến timezone trong bản Dashboard trung gian; lỗi đã sửa và toàn bộ kiểm thử liên quan đã chạy lại đạt. Một số bộ chọn form/nhãn trong script kiểm thử cũ cũng được cập nhật theo UI đã duyệt, không thay đổi auth để làm test chạy.

## File đã sửa

- back-end/src/validators/transactionValidator.js
- back-end/src/services/adminService.js
- front-end/src/pages/admin/AdminDashboardPage.jsx
- front-end/src/pages/admin/UserManagementPage.jsx
- front-end/src/layouts/AdminLayout.jsx
- front-end/src/pages/DashboardPage.jsx
- front-end/src/components/dashboard/DashboardCharts.jsx
- front-end/src/components/dashboard/DashboardLists.jsx

## File đã tạo

- front-end/src/styles/admin-stability.css
- front-end/scripts/verifySystemStates.mjs
- back-end/scripts/verifySystemAudit.mjs
- back-end/scripts/systemBrowserAudit.mjs
- back-end/scripts/verifyAdminGuard.mjs
- SYSTEM_FINAL_AUDIT.md
- Kết quả sinh ra: back-end/SYSTEM_AUDIT_RESULTS.json; back-end/test-artifacts/system-audit/; front-end/test-artifacts/system-states/ (ảnh và JSON). Bộ auth cũng cập nhật artifact riêng.

## Bằng chứng kiểm thử

- `node scripts/verifySystemAudit.mjs --browser` (backend): PASS 12 nhóm. API Express thật và MongoDB thật; trình duyệt production build thực hiện 137 request API không HTTP error ngoài các ca lỗi có chủ đích ở phần API test, không runtime/console error. Browser dùng proxy kiểm thử đến instance app biệt lập; không thay đổi API URL hoặc port production.
- CRUD category/transaction/goal kiểm tra lưu MongoDB và refresh UI. Budget create/read/update đã kiểm tra, không gọi API DELETE không tồn tại.
- Admin khóa/mở khóa user, token user khóa bị từ chối, xóa user kiểm thử và xác nhận User/Category/Transaction/Budget/FinancialGoal đều không còn bản ghi của user đó.
- `node scripts/verifySystemStates.mjs` (frontend): PASS 13 route được bảo vệ, gồm 11 route user và 2 admin. Loading, empty (nơi có danh sách), lỗi API, không overflow ở 1536/768/390 px. Auth form, profile và settings không có khái niệm danh sách rỗng; kiểm tra theo trạng thái tương ứng.
- `node scripts/verifyAuthUI.mjs`: PASS login/register validation, lỗi API, payload/token/redirect, admin guard và 10 kiểm tra responsive/light. Đây là API fixtures, không phải thêm tài khoản production.
- `node scripts/verifyAdminGuard.mjs`: PASS chặn xóa admin hoạt động cuối cùng, mock persistence, không truy cập DB.
- Truy vấn chỉ đọc kiểm tra owner không tồn tại trên DB sau test: Category=0, Transaction=0, Budget=0, FinancialGoal=0. Không sửa/xóa dữ liệu cũ để đạt kết quả này.
- Các tài khoản/dữ liệu do lượt kiểm thử tạo được dọn theo đúng ID riêng. Không xóa dữ liệu tài khoản hiện có. Không log mật khẩu/token.

## Build, lint và chạy backend

- `npm run build` frontend: PASS. Còn warning bundle lớn hơn 500 kB, không phải lỗi build.
- `npm run lint` frontend: PASS.
- Backend hiện tại trả health thành công ở `http://localhost:5000/api/health`.
- Đã thử `npm run dev`: báo EADDRINUSE vì server port 5000 đang chạy. Dừng riêng tiến trình vừa mở, không đổi port/không dừng server người dùng. Kiểm thử backend tải app mới trong instance biệt lập; nếu server đang chạy không có watch thì cần restart server đó để nhận thay đổi validator/admin service.

## Chức năng/API còn thiếu trong phạm vi hiện tại

- Chưa có API xóa ngân sách (không được thêm mới trong đợt ổn định).
- Hồ sơ chỉ hỗ trợ tên/email/mật khẩu; các trường mở rộng chưa được backend hỗ trợ.
- Settings chưa có đổi định dạng tài chính, trang sau đăng nhập, widget Dashboard, thông báo server, cloud backup hoặc tự xóa tài khoản. Các giới hạn đã được hiển thị, không báo chức năng giả là đang hoạt động.
- Không thêm endpoint/schema mới. Không cần migration.

Kết quả kiểm thử là trên môi trường local hiện tại và dữ liệu kiểm thử có kiểm soát, không phải cam kết đã thử mọi trình duyệt, tải đồng thời lớn hoặc sự cố hạ tầng.
