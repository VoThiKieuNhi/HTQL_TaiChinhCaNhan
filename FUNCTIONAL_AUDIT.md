# Kiểm kê trước triển khai chức năng

- Auth/JWT, đăng ký/đăng nhập, hồ sơ/đổi mật khẩu: có backend và frontend.
- Danh mục: có CRUD, kiểm tra giao dịch liên kết; chưa có số giao dịch/danh mục. Schema chưa hỗ trợ icon/màu.
- Giao dịch: có CRUD, lấy chi tiết, lọc loại/danh mục/ngày ở backend; frontend thiếu lọc danh mục, khoảng ngày, chi tiết, phân trang.
- Dashboard: có số liệu thật, biểu đồ, giao dịch, ngân sách; mục tiêu là placeholder. Số dư API hiện tính tất cả thời gian, chưa đồng nhất với thẻ thu/chi tháng.
- Thu nhập/Chi tiêu: mới là link lọc giao dịch, chưa có route/page riêng hoặc biểu đồ riêng.
- Ngân sách: có GET/POST và frontend. Import Transaction sai chữ hoa; chưa xác minh category thuộc user và là expense; chưa hiển thị còn lại/cảnh báo gần hạn mức.
- Báo cáo: API monthly/categories có, chưa có route/page. Categories đang cộng lẫn income/expense; monthly mới có 12 tháng gần nhất.
- Lịch sử: dùng transactions, chưa có route/page riêng, nhóm ngày và chi tiết.
- Mục tiêu: chưa có model/API/service/controller/route hoặc CRUD frontend.
- Cài đặt: có ThemeContext nhưng chưa có trang settings. Thông báo server/2FA/cloud backup chưa có.
- Admin: có API và trang tổng quan/quản lý user. Cần dọn dữ liệu goal/budget của user khi admin xóa user.

Triển khai giữ nguyên CSS, bố cục Dashboard và sidebar. Tái sử dụng API cũ; chỉ thêm /api/goals. Kiểm thử với user riêng và chỉ dọn document của user kiểm thử, không thay đổi cấu hình MongoDB/.env.
