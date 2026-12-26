# Cấu hình Gmail SMTP cho Ví Của Tôi

1. Đăng nhập tài khoản Gmail dùng để gửi thư. Mở https://myaccount.google.com/security và bật **Xác minh 2 bước**.
2. Mở https://myaccount.google.com/apppasswords, đăng nhập lại nếu được yêu cầu. Đặt tên ứng dụng, chẳng hạn `Vi Cua Toi`, rồi tạo mật khẩu ứng dụng. Tài khoản cơ quan/trường học hoặc tài khoản bật chương trình bảo vệ nâng cao có thể không hỗ trợ; liên hệ quản trị Google Workspace nếu cần.
3. Điền vào `back-end/.env` (không gửi mật khẩu qua chat và không commit file này):

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=dia-chi-gui@gmail.com
SMTP_PASS=mat-khau-ung-dung-16-ky-tu
SMTP_FROM="Vi Cua Toi <dia-chi-gui@gmail.com>"
OTP_PEPPER=chuoi-ngau-nhien-rieng-it-nhat-32-ky-tu
```

`SMTP_PASS` là App Password, không phải mật khẩu đăng nhập Gmail; bỏ các khoảng trắng hiển thị trong mã khi dán. Tạo `OTP_PEPPER` bằng lệnh `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` và lưu giá trị an toàn. Không đổi khóa tùy tiện khi các mã OTP đang có hiệu lực.

4. Khởi động lại backend bằng `npm run dev`. Mở trang Quên mật khẩu, nhập email tài khoản thử nghiệm do bạn kiểm soát và kiểm tra hộp thư, kể cả mục Spam. Mã có hiệu lực 5 phút, có thể gửi lại sau 60 giây.
5. Nếu báo không kết nối được email, kiểm tra App Password, xác minh hai bước, truy cập mạng tới `smtp.gmail.com:587` và chính sách tài khoản. Gmail dùng STARTTLS trên cổng 587; có thể dùng cổng 465 cho TLS trực tiếp. Khởi động lại backend sau mỗi lần sửa `.env`.

Phản hồi yêu cầu khôi phục là chung để không tiết lộ địa chỉ email có tồn tại hay không. Tài khoản chỉ dùng Google nhận hướng dẫn khôi phục Google thay vì mã đặt mật khẩu cục bộ. Mã không được ghi log hay lưu nguyên dạng trong cơ sở dữ liệu.

Tham khảo: https://support.google.com/accounts/answer/185833 và https://support.google.com/mail/answer/7104828.
