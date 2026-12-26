# Thay đổi tài khoản và xác thực

## Mã nguồn tạo mới

- Backend models: `src/models/AuthSession.js`, `AuthRateLimit.js`, `EmailChallenge.js`.
- Backend services: `src/services/sessionService.js`, `emailChallengeService.js`, `mailService.js`, `profileService.js`.
- Backend: `src/controllers/accountAuthController.js`, `src/utils/avatarPng.js`, `scripts/verifyAccountChanges.mjs`.
- Frontend: `src/pages/ForgotPasswordPage.jsx`.
- Tài liệu: `docs/SMTP_SETUP.md`, `docs/ACCOUNT_CHANGES.md`.

## Mã nguồn chỉnh sửa

- Backend: `.env.example`, `package.json`, `src/app.js`, `src/routes/authRoutes.js`, `src/models/User.js`, `src/utils/jwt.js`, `src/middleware/authMiddleware.js`, `src/controllers/authController.js`.
- Backend services: `src/services/authService.js`, `googleAuthService.js`, `adminService.js`, `accountService.js`.
- Backend validators: `src/validators/authValidator.js`, `adminValidator.js`.
- Frontend: `src/pages/ProfilePage.jsx` dùng các component hồ sơ hiện có; thay đổi nằm tại `src/components/management/ProfileForm.jsx`, `ProfileSummary.jsx`, `src/pages/LoginPage.jsx`, `src/pages/SettingsPage.jsx`, `src/pages/admin/UserManagementPage.jsx`.
- Frontend bố cục và điều hướng: `src/components/dashboard/DashboardHeader.jsx`, `src/components/Navbar.jsx`, `src/components/auth/SocialAuthButton.jsx`, `src/layouts/AuthLayout.jsx`, `src/layouts/AdminLayout.jsx`, `src/routes/AppRoutes.jsx`.
- Frontend xác thực: `src/context/AuthContext.jsx`, `src/utils/storage.js`, `src/api/axios.js`, `src/api/authApi.js`.
- Tài liệu/kiểm thử: `back-end/src/docs/openapi.js`, `back-end/scripts/verifyRestApi.mjs`, `verifySettings.mjs`, `verifyGoogleAuth.mjs`, `verifySwaggerUI.mjs`, `front-end/scripts/verifyAuthUI.mjs`, `verifyAdminUI.mjs`. Các tệp `docs/openapi.json`, `docs/API_INVENTORY.md`, Postman collection và báo cáo kiểm thử REST được tạo lại.

## API và dữ liệu

- Tận dụng `GET/PUT /api/auth/profile`. PUT hỗ trợ ngày sinh, điện thoại, địa chỉ, nghề nghiệp, thu nhập ước tính và avatar. Email mới không có hiệu lực ngay; cần OTP tại cả email hiện tại và email mới.
- `POST /api/auth/password-resets`, `/password-resets/verify`, `/password-resets/complete`: yêu cầu, xác minh và đặt lại mật khẩu.
- `POST /api/auth/email-changes`, `/email-changes/verify`: yêu cầu và xác nhận thay đổi email.
- `POST /api/auth/refresh`, `/auth/logout`: xoay refresh token và thu hồi phiên; token đặt trong cookie HttpOnly. Access token chỉ tồn tại trong bộ nhớ trình duyệt.
- User có thêm `birthday`, `phone`, `address`, `occupation`, `estimatedIncome`, `emailVerified`, `pendingEmail`, `emailChangeId`, `tokenVersion`. Dữ liệu cũ dùng giá trị mặc định, không cần di chuyển cơ sở dữ liệu.
- OTP được băm HMAC, hiệu lực 5 phút, tối đa 5 lần nhập sai; gửi lại tối thiểu sau 60 giây và có giới hạn theo email/IP. Reset token có hạn 5 phút và chỉ dùng một lần. Reset mật khẩu thu hồi các phiên bằng version của tài khoản.
- Ảnh JPEG/PNG/WebP qua giao diện được chuyển về PNG tối đa 256×256; backend kiểm tra PNG, giới hạn giải nén và loại metadata trước khi lưu vào MongoDB. Thu nhập ước tính không tạo giao dịch.
- Cookie được cấu hình `HttpOnly`, `SameSite=Lax`, `Secure` khi `NODE_ENV=production`; bật ghi nhớ tối đa 30 ngày, không bật dùng cookie phiên với hạn phía server 8 giờ. Cấu hình frontend/backend cùng site và HTTPS khi triển khai production.

## Kiểm thử và giới hạn

- `npm run test:account` (backend): dùng tài khoản MongoDB riêng, kiểm tra hồ sơ/ảnh, phân quyền Admin, email xác minh bằng mã thử, OTP sai/hết hạn/dùng lại/nhập sai nhiều lần, reset, cookie/refresh/logout và thu hồi phiên. Các mã thử được tạo trực tiếp dưới dạng băm trong MongoDB; đây không phải kiểm thử SMTP.
- `npm run test:settings`, `npm run test:api`, `node scripts/verifyGoogleAuth.mjs` (backend): kiểm thử hồi quy với tài khoản thử, xác thực Google dùng khóa ký thử nghiệm.
- `npm run lint`, `npm run build` (frontend): PASS. Vite có cảnh báo bundle lớn hơn 500 kB.
- `node scripts/verifyAuthUI.mjs`, `node scripts/verifyAdminUI.mjs` (frontend): Edge headless với API giả lập kiểm tra hồ sơ, xem trước ảnh, bố cục, đăng nhập/khôi phục, hộp thoại Admin và console. Đây không phải kiểm thử email thật.
- Nodemailer đã được cài và luồng OTP đã được kiểm thử với SMTP cục bộ. Việc gửi tới hộp thư Gmail thật vẫn cần cấu hình và kiểm thử SMTP; xem `SMTP_SETUP.md`.
- MongoDB standalone được dùng trong kiểm thử. Cơ chế khóa tài khoản hiện tại có phạm vi một tiến trình; nếu chạy nhiều instance backend, cần bổ sung cơ chế đồng bộ phân tán để bảo vệ các thao tác đồng thời.
