# Hoàn thiện /settings

## File sửa/thêm

- front-end/src/pages/SettingsPage.jsx
- front-end/src/styles/settings.css
- front-end/src/layouts/MainLayout.jsx: chỉ tiêu đề và subtitle settings.
- front-end/scripts/verifySettingsUI.mjs
- SETTINGS_UI_CHANGES.md

## Chức năng thực tế

- Giao diện sáng, preview và lưu preference bằng cơ chế theme hiện có.
- Số giao dịch mỗi trang 10/20/50, lưu localStorage theo tài khoản và áp dụng khi mở lại danh sách giao dịch.
- Đổi mật khẩu qua PUT /auth/profile hiện có, kiểm tra xác nhận khớp và độ dài tối thiểu, có trạng thái đang lưu/thành công/lỗi. Không lưu mật khẩu vào localStorage.
- Xuất giao dịch qua transaction API và utility Excel hiện có. Xử lý đang tải, lỗi và không có dữ liệu. Không gọi đây là sao lưu toàn bộ tài khoản.
- Hiển thị định dạng VND thực tế, trang đăng nhập mặc định và các giới hạn hiện tại. Không tạo công tắc giả cho đổi định dạng, widget Dashboard, thông báo máy chủ, sao lưu đám mây hoặc xóa tài khoản.

Không sửa backend, MongoDB, sidebar, thiết kế header hoặc các trang đã hoàn thành. CSS giới hạn trong settings.

## Kiểm tra

- Build và lint thành công; Vite vẫn cảnh báo bundle lớn hơn 500 kB.
- Edge headless: lưu chế độ sáng; lưu và tải lại số dòng; mở /history xác nhận 20 dòng; xác nhận mật khẩu sai không gửi PUT; xác nhận đúng gửi API và hiển thị kết quả; tải file Excel thực tế.
- Desktop 1536, tablet 768, mobile 390 px không overflow toàn trang. Đã xem ảnh giao diện desktop/mobile. Không ghi nhận lỗi console/runtime trong kịch bản.
- Kiểm thử dùng API fixtures biệt lập, không đổi mật khẩu tài khoản thật và không ghi MongoDB. Đây không phải kiểm thử API production.
- Script kiểm thử đã được sửa để submit đúng form .settings-password thay vì form tìm kiếm header.
- Ảnh và file kiểm thử tại front-end/test-artifacts/settings/.

Dừng tại /settings để người dùng kiểm tra.
