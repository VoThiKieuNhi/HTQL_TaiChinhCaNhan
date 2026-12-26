# Giao diện đăng nhập và đăng ký

Đã đổi `/login` và `/register` sang hai cột sáng pastel: phần giới thiệu, bốn tính năng, minh họa ví/điện thoại/đồng xu/biểu đồ và card form trắng. Mobile ưu tiên form một cột. CSS được giới hạn trong `.auth-page`.

Tin nhắn chỉ kèm bản mô tả, không có hai ảnh reference auth. Giao diện được triển khai theo các nội dung, màu sắc và bố cục trong bản mô tả; chưa đối chiếu trực tiếp với hai ảnh đó.

## File sửa/thêm

| File trong `front-end/` | Nội dung |
| --- | --- |
| `src/layouts/AuthLayout.jsx` | Layout hai cột chỉ áp dụng `/login`, `/register`; giữ layout cũ cho Admin. |
| `src/pages/LoginPage.jsx` | Form sáng, icon, hiện/ẩn mật khẩu, lỗi inline; giữ login, kiểm tra role Admin, logout và redirect hiện tại. |
| `src/pages/RegisterPage.jsx` | Form sáng bốn trường; giữ register payload, mật khẩu tối thiểu 6 ký tự và xác nhận khớp; bổ sung kiểm tra tên toàn khoảng trắng và checkbox điều khoản. |
| `src/components/auth/AuthHero.jsx` | Nội dung giới thiệu, tính năng và minh họa bằng HTML/CSS, không có số liệu tài khoản mẫu. |
| `src/components/auth/AuthCard.jsx` | Card form và tiêu đề chung. |
| `src/components/auth/AuthInput.jsx` | Input có icon, label và nút hiện/ẩn mật khẩu. |
| `src/components/auth/SocialAuthButton.jsx` | Divider, nút Google vô hiệu hóa, thông báo chưa hỗ trợ. |
| `src/styles/auth.css` | Màu sáng, typography, minh họa, responsive và focus bàn phím. |
| `src/routes/PublicRoute.jsx` | Nền loading sáng riêng hai trang auth; không đổi route hoặc logic điều hướng. |
| `scripts/verifyAuthUI.mjs` | Kiểm tra Edge với API contract fixtures trong bộ nhớ. |

Tài liệu này: `AUTH_UI_CHANGES.md` tại thư mục project.

## Giữ nguyên chức năng

- Không sửa backend, API base URL, auth API, AuthContext, lưu token hoặc khai báo route.
- Login vẫn gửi `email`, `password`; tài khoản Admin bị từ chối tại login người dùng như trước.
- Register vẫn gửi `name`, `email`, `password`; checkbox và xác nhận mật khẩu chỉ được kiểm tra phía frontend.
- Không thay Dashboard, sidebar hoặc các trang đã hoàn thành.
- Google, khôi phục mật khẩu và tùy chọn ghi nhớ riêng chưa có backend nên vô hiệu hóa và ghi rõ trạng thái. Cơ chế lưu phiên hiện tại không thay đổi.
- Không tạo điều khoản/chính sách hoặc thông tin liên hệ giả. Trang ghi rõ tài liệu chưa được cung cấp; phần liên hệ chưa hoạt động.

## Kết quả kiểm tra

- `npm.cmd run build`: PASS (cảnh báo kích thước bundle hơn 500 kB, không có lỗi).
- `npm.cmd run lint`: PASS.
- Form login: trường bắt buộc, lỗi API, chặn Admin, hiện/ẩn mật khẩu, payload, token và redirect: PASS.
- Form register: tên không rỗng/toàn khoảng trắng, rule mật khẩu, xác nhận mật khẩu, checkbox bắt buộc, lỗi API, payload và redirect: PASS.
- Responsive/light: cả hai trang tại 1536, 1024, 768, 390 và 320px, không tràn ngang, card trắng khi theme là dark: PASS.
- Trang Admin vẫn dùng layout cũ: PASS.
- Không ghi nhận console error hoặc runtime exception trong lượt kiểm tra cuối.

Các bài trình duyệt intercept API theo hợp đồng hiện có, không gọi đăng ký thật hoặc ghi MongoDB. Kết quả xác nhận luồng frontend, không phải kiểm tra tích hợp với cơ sở dữ liệu đang chạy.

Ảnh: `front-end/test-artifacts/auth/login-1536.png`, `register-1536.png` và các kích thước khác. Kết quả: `front-end/test-artifacts/auth/result.json`.
