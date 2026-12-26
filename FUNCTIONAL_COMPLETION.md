# Báo cáo hoàn thiện chức năng

## Kết quả

Đã hoàn thiện dữ liệu và chức năng trên các route `/dashboard`, `/transactions`, `/income`, `/expenses`, `/categories`, `/budgets`, `/reports`, `/goals`, `/history`, `/profile`, `/settings`. Tất cả route người dùng nằm trong ProtectedRoute; giữ nguyên route admin.

Giữ nguyên thiết kế Dashboard, CSS Dashboard và kiểu sidebar đã duyệt. Trang Giao dịch dùng bố cục tham khảo đã gửi; các lần bổ sung tiếp theo chỉ thêm logic/dữ liệu và sửa kích thước control trên màn hình nhỏ. Không thay đổi `.env`, MongoDB connection, JWT secret, hoặc schema User/Category/Transaction/Budget. Không cài thêm package.

| Chức năng | Đã hoạt động |
| --- | --- |
| Giao dịch | CRUD thật, xem chi tiết, xác nhận xóa, loading/empty/error, tìm kiếm, lọc loại/danh mục/tháng/năm/khoảng ngày, sắp xếp, chọn dòng, xuất Excel, phân trang frontend. |
| Danh mục | CRUD, phân loại thu/chi, số giao dịch liên kết; chặn xóa/đổi loại khi đang được giao dịch hoặc ngân sách sử dụng; cách ly theo user. |
| Thu nhập | Tái sử dụng Transaction income; thêm/sửa/xóa, bộ lọc, tổng thu, biểu đồ xu hướng, danh sách nguồn thu và các khoản thu gần đây. |
| Chi tiêu | Tái sử dụng Transaction expense; CRUD/bộ lọc, tổng chi, khoản chi cao nhất, trung bình mỗi khoản chi, xu hướng và donut theo danh mục. |
| Dashboard | Thu/chi/số dư tháng hiện tại, biểu đồ thật, 5 giao dịch mới nhất, ngân sách thật và mục tiêu thật. Tải lại khi có mutation hoặc quay lại trang. |
| Ngân sách | Tạo/cập nhật hạn mức tổng hoặc danh mục expense của chính user, tháng/năm, đã chi/còn lại/%, cảnh báo từ 80% và vượt hạn mức. |
| Báo cáo | API thống kê theo năm/tháng, tổng thu/chi/tiết kiệm, biểu đồ tháng, donut chỉ expense, so sánh chi tiêu giữa các tháng trong năm. |
| Lịch sử | Dùng Transaction, tất cả thời gian, nhóm ngày, lọc/tìm/sắp xếp/phân trang/chi tiết/xuất Excel. |
| Hồ sơ | Đọc/cập nhật họ tên, email; giữ chức năng đổi mật khẩu hiện có và kiểm thử lại. |
| Mục tiêu | CRUD thật, mô tả, hạn hoàn thành, cập nhật tiền tiết kiệm, progress, tự hoàn thành khi currentAmount >= targetAmount; hạ số tiền thì trở về active. |
| Cài đặt | Theme hiện có và số dòng giao dịch mặc định lưu theo tài khoản trên trình duyệt. Các khu vực đã duyệt giao diện sáng giữ nguyên giao diện sáng. |
| Admin | Đăng nhập, dashboard, danh sách user, xóa user và dọn Transaction/Category/Budget/FinancialGoal của user đó. |

`description` và `transactionDate` trong yêu cầu form giao dịch được ánh xạ vào `note` và `date` hiện có của API; không tạo field trùng hoặc đổi hợp đồng Transaction.

## API và schema

API mới duy nhất là nhóm Goals, tất cả yêu cầu JWT và luôn giới hạn theo `req.userId`:

- `GET /api/goals`
- `POST /api/goals`
- `GET /api/goals/:id`
- `PUT /api/goals/:id`
- `DELETE /api/goals/:id`

Model mới `FinancialGoal`, collection thực tế `financialgoals`: `user`, `name`, `description`, `targetAmount`, `currentAmount`, `deadline`, `status`, `createdAt`, `updatedAt`. Không tạo collection Income/Expense/History. Tiền mục tiêu là dữ liệu theo dõi riêng, không tự sinh giao dịch thu/chi.

API cũ được tái sử dụng và sửa đúng phạm vi:

- `/api/dashboard` trả tổng trong tháng hiện tại, số dư = thu − chi.
- `/api/statistics/monthly?year=YYYY` bổ sung chọn năm; không truyền năm vẫn trả 12 tháng gần nhất.
- `/api/statistics/categories?year=YYYY&month=M&type=expense` lọc kỳ và loại; mặc định expense.
- `/api/transactions` giữ CRUD và bộ lọc, bổ sung validate tháng/năm/khoảng ngày.
- `/api/budgets` giữ GET/POST; validate hạn mức, kỳ, category expense và quyền sở hữu.
- Thống kê tháng, ngân sách và lọc tháng giao dịch thống nhất ranh giới tháng theo giờ Việt Nam.

## Phần chưa hỗ trợ / placeholder

- Thông báo máy chủ, 2FA và sao lưu đám mây chưa có backend; giao diện ghi rõ chưa hỗ trợ, không giả lưu/gửi thành công.
- API ngân sách hiện chỉ GET/POST: đã kiểm thử Create/Read/Update (upsert). Không tự bổ sung DELETE ngoài API hiện có, nên chưa có chức năng xóa ngân sách.
- Schema danh mục hiện chưa có icon/color tùy chọn; không thêm tính năng giả lưu icon/color.
- Phân trang giao dịch chạy phía frontend vì API hiện trả danh sách, chưa có hợp đồng phân trang server. Khi dữ liệu lớn nên bổ sung pagination server trong công việc riêng.

## Kiểm thử thực tế

- `front-end`: `npm.cmd run build` thành công; `npm.cmd run lint` thành công.
- Vite còn cảnh báo bundle JS > 500 kB; không có lỗi build/import.
- Backend `npm.cmd run dev` kết nối MongoDB và khởi động thành công trên cổng kiểm thử 5017. Cổng 5000 đã có backend đang chạy nên không dừng/thay thế tiến trình của người dùng. Tiến trình 5017 đã dừng sau kiểm tra.
- Health cổng 5000 và 5017 đều trả 200; Goals không có token trả 401.
- `node scripts/verifyFunctional.mjs --browser`: **11 nhóm kiểm thử thành công**, xác nhận document thực sự được tạo/sửa/xóa trong MongoDB.
- Trình duyệt Edge: **84 request API thật**, không lỗi HTTP, không console.error và không ngoại lệ JavaScript.
- Kiểm tra login, CRUD giao dịch/danh mục/mục tiêu, cập nhật ngân sách, cảnh báo vượt, cập nhật hồ sơ, lọc/tìm kiếm/phân trang/xuất Excel, grouping lịch sử, admin login/xóa user.
- Kiểm tra 1536, 1280, 768, 390 px; không tràn ngang toàn trang, bảng cuộn trong vùng riêng; menu mobile hoạt động.
- Đã thử hai user độc lập: không thể đọc/sửa/xóa giao dịch hoặc mục tiêu của nhau; không thể tạo ngân sách từ danh mục user khác hoặc từ danh mục income.
- Đã thử đổi mật khẩu: mật khẩu cũ bị từ chối, mật khẩu mới đăng nhập được.
- Đã thử admin xóa user có đủ 4 loại dữ liệu: số User/Category/Transaction/Budget/FinancialGoal của user mục tiêu đều về 0, JWT user đã xóa không truy cập tiếp được.
- Luồng 5.000.000 đ thu + 100.000 đ chi cho đúng 4.900.000 đ số dư, hai giao dịch và donut expense 100.000 đ; kiểm tra cả ranh giới tháng.
- Tài khoản/đối tượng kiểm thử tạo riêng và dọn bằng đúng ID đã tạo; không xóa/sửa dữ liệu tài khoản có sẵn của người dùng.

Kết quả máy đọc: [FUNCTIONAL_TEST_RESULTS.json](back-end/FUNCTIONAL_TEST_RESULTS.json). Dữ liệu Network và ảnh kiểm thử là đầu ra tạm, có thể tạo lại bằng các script kiểm thử trình duyệt.

Chạy lại kiểm thử từ `back-end`: `node scripts/verifyFunctional.mjs`; thêm `--browser` để kiểm tra giao diện sau khi build frontend. Browser test dùng Edge trên Windows hoặc đường dẫn `EDGE_PATH`. Test có tạo và dọn các tài khoản kiểm thử riêng trên MongoDB đang cấu hình, không mock dữ liệu API.

## File tạo mới

| File | Nội dung |
| --- | --- |
| `back-end/src/models/FinancialGoal.js` | Model mục tiêu, validation và tự tính trạng thái. |
| `back-end/src/services/goalService.js` | CRUD mục tiêu theo user; chỉ nhận field cho phép. |
| `back-end/src/controllers/goalController.js` | Controller Goals theo định dạng response hiện có. |
| `back-end/src/routes/goalRoutes.js` | 5 endpoint mục tiêu được bảo vệ bằng JWT. |
| `back-end/src/validators/goalValidator.js` | Kiểm tra ID/tên/mô tả/số tiền/deadline. |
| `back-end/src/validators/budgetValidator.js` | Kiểm tra tham số ngân sách. |
| `back-end/src/validators/statisticsValidator.js` | Kiểm tra năm/tháng/type thống kê. |
| `back-end/src/utils/dateRange.js` | Kỳ tháng và múi giờ Việt Nam. |
| `back-end/scripts/verifyFunctional.mjs` | Integration test API/MongoDB, xác thực/cách ly user/admin cleanup, dọn fixture. |
| `back-end/scripts/browserSmoke.mjs` | Kiểm thử Edge với API thật, ghi ảnh và request Network. |
| `front-end/src/api/goalApi.js` | Client API mục tiêu. |
| `front-end/src/hooks/useFinanceQuery.js` | Tải dữ liệu, chống phản hồi cũ, thông báo refetch sau mutation. |
| `front-end/src/utils/finance.js` | Ngày/tháng, tổng giao dịch và tiến độ mục tiêu. |
| `front-end/src/components/transactions/TransactionForm.jsx` | Form tạo/sửa tái sử dụng, danh mục từ API. |
| `front-end/src/components/transactions/TransactionIcon.jsx` | Icon trình bày cho danh mục hiện có. |
| `front-end/src/components/transactions/TransactionInsights.jsx` | Xu hướng/nguồn thu/donut, khoản cao nhất và chi trung bình. |
| `front-end/src/pages/FinancialGoalsPage.jsx` | CRUD và tiến độ mục tiêu. |
| `front-end/src/pages/ReportsPage.jsx` | Báo cáo theo tháng/năm. |
| `front-end/src/pages/SettingsPage.jsx` | Cài đặt có chức năng thật, ghi rõ tính năng chưa hỗ trợ. |
| `front-end/src/styles/transactions.css` | Style riêng cho trang giao dịch và các trang mới, không sửa CSS Dashboard. |
| `FUNCTIONAL_AUDIT.md` | Kiểm kê trước khi triển khai. |
| `FUNCTIONAL_COMPLETION.md` | Báo cáo này. |
| `back-end/FUNCTIONAL_TEST_RESULTS.json`, `back-end/test-artifacts/*` | Kết quả, Network, ảnh và Excel của tài khoản kiểm thử. |

## File đã sửa

| File | Nội dung |
| --- | --- |
| `back-end/src/app.js` | Mount `/api/goals`. |
| `back-end/src/controllers/budgetController.js` | Sửa import Transaction, validate/category ownership, tính đã chi/còn lại. |
| `back-end/src/routes/budgetRoutes.js` | Gắn validators cho GET/POST. |
| `back-end/src/services/statisticsService.js` | Lọc kỳ, năm, loại expense, ranh giới tháng Việt Nam. |
| `back-end/src/controllers/statisticsController.js` | Chuyển tham số lọc vào service. |
| `back-end/src/routes/statisticsRoutes.js` | Gắn validation thống kê. |
| `back-end/src/services/dashboardService.js` | Tổng thu/chi/số dư trong tháng hiện tại. |
| `back-end/src/controllers/transactionController.js` | Lọc tháng thống nhất với thống kê/ngân sách. |
| `back-end/src/validators/transactionValidator.js` | Validate tháng/năm và thứ tự khoảng ngày. |
| `back-end/src/services/categoryService.js` | Đếm giao dịch và ngăn hỏng tham chiếu ngân sách. |
| `back-end/src/services/adminService.js` | Dọn Budget/FinancialGoal khi xóa user. |
| `front-end/src/api/axios.js` | Báo refetch sau mutation tài chính thành công, giữ JWT interceptor. |
| `front-end/src/api/budgetApi.js` | Bổ sung saveBudget dùng POST hiện có. |
| `front-end/src/api/statisticsApi.js` | Nhận params tháng/năm/type. |
| `front-end/src/pages/TransactionsPage.jsx` | Workspace giao dịch dùng chung cho `/transactions`, `/income`, `/expenses`, `/history`. |
| `front-end/src/pages/BudgetManagement.jsx` | Dùng Axios client chung, cập nhật hạn mức/còn lại/cảnh báo 80% và vượt. |
| `front-end/src/pages/CategoriesPage.jsx` | Hiển thị số giao dịch theo danh mục. |
| `front-end/src/pages/DashboardPage.jsx` | Đọc Goals API, refetch khi mutation, số dư tháng; giữ bố cục. |
| `front-end/src/components/dashboard/DashboardLists.jsx` | Mục tiêu thật, nút thêm và link xem tất cả. |
| `front-end/src/components/dashboard/SummaryCard.jsx` | Nhận tiến độ mục tiêu thật. |
| `front-end/src/components/dashboard/DashboardHeader.jsx` | Tái sử dụng header cho route khác; giữ chào user ở Dashboard. |
| `front-end/src/components/Sidebar.jsx` | Link tới route thật và active theo pathname; giữ thiết kế. |
| `front-end/src/layouts/MainLayout.jsx` | Header/layout theo route, các trang riêng dùng bố cục đã có. |
| `front-end/src/routes/AppRoutes.jsx` | Thêm route được ProtectedRoute bảo vệ, giữ admin. |
| `front-end/src/components/charts/MonthlyBarChart.jsx` | Tùy chọn theme sáng cho báo cáo. |
| `front-end/src/components/charts/CategoryPieChart.jsx` | Tùy chọn theme sáng cho báo cáo. |
| `front-end/src/components/Input.jsx` | ID tự sinh cho label khi không có name/id. |
| `front-end/src/components/Select.jsx` | ID tự sinh để label liên kết đúng control. |
| `front-end/src/components/Modal.jsx` | ARIA dialog và nhãn nút đóng; không đổi thiết kế. |
