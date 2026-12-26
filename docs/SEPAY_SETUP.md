# Thiết lập SePay Test mode

Tính năng này chỉ nhận webhook cấu hình **Test mode**, không kết nối Internet Banking, không đọc số dư và không thực hiện chuyển tiền. HMAC xác thực nguồn gửi có khóa, nhưng payload không có dấu hiệu mật mã chứng minh Test/Live; không sử dụng tài khoản, webhook hoặc secret Live. Việc người dùng khai báo số tài khoản và nhận webhook thử không chứng minh quyền sở hữu tài khoản ngân hàng thật.

## Chuẩn bị backend

1. Trong `back-end/.env`, đặt `SEPAY_TEST_ENABLED=true` và `SEPAY_TEST_MASTER_SECRET` là chuỗi ngẫu nhiên tối thiểu 32 byte. Có thể tạo trên máy bằng `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Không chia sẻ hoặc commit giá trị. Khởi động lại backend.
2. Đăng nhập Ví Của Tôi, chọn **Ngân hàng → Thêm liên kết**. Điền gateway đúng với trường `gateway` của SePay, tên và số tài khoản **thử nghiệm**. Ghi lại webhook path và HMAC Secret khi hiển thị một lần; không gửi qua chat. Nếu mất, ngắt liên kết và tạo cấu hình mới. Thay đổi master secret làm tất cả secret cũ mất hiệu lực: phải ngắt và tạo lại từng liên kết.
3. Ban đầu trạng thái là **Chờ webhook thử**. Chỉ sau khi nhận thành công webhook có chữ ký hợp lệ, gateway và số tài khoản khớp, ứng dụng mới hiển thị **Đã nhận webhook thử**. Đây không phải xác minh tài khoản ngân hàng thật.

## Cấu hình SePay

1. Đăng nhập SePay bằng tài khoản của bạn, bật **Test mode**, tạo tài khoản ngân hàng mô phỏng. Không sao chép tài khoản Live để kiểm thử tính năng này.
2. Vào Test mode → Tích hợp Webhook → Thêm webhook. Chọn nhận qua **SePay CLI**, chọn tài khoản thử tương ứng, loại giao dịch **Tất cả**, định dạng JSON. Trong bước Bảo mật chọn **HMAC-SHA256** và nhập HMAC Secret đã nhận từ ứng dụng. Không chọn Live hoặc phương thức không xác thực.
3. Cài SePay CLI theo [hướng dẫn chính thức](https://developer.sepay.vn/vi/agents/cli), chạy `sepay login` trên máy của bạn và hoàn tất đăng nhập. Không cung cấp thông tin đăng nhập cho ứng dụng Ví Của Tôi hay qua chat.
4. Với backend đang nghe cổng 5000, chạy lệnh sau sau khi thay `<WEBHOOK_PATH>` bằng path ứng dụng hiển thị và `<WEBHOOK_XID>` bằng ID webhook Test trên SePay:

```powershell
sepay.cmd webhook listen --env sandbox --webhook <WEBHOOK_XID> --forward http://127.0.0.1:5001<WEBHOOK_PATH>
```

Ví dụ dùng cổng 5001 để tránh ứng dụng khác cùng chiếm cổng 5000. Trong PowerShell tại thư mục back-end, chạy `$env:PORT='5001'; $env:APP_BIND_HOST='127.0.0.1'; npm.cmd run start`. Đây là cấu hình tạm cho tiến trình, không sửa .env. Kiểm tra `http://127.0.0.1:5001/api/health` phải trả thông điệp Personal Finance Management API. Nếu 5001 đã bận, chọn cổng trống khác. Không chạy đồng thời nhiều tiến trình Ví Của Tôi để xử lý dữ liệu thật. SePay CLI trên Windows có thể cần `sepay.cmd` nếu PowerShell chặn file .ps1. Chọn đúng webhook để tránh chuyển sự kiện của cấu hình khác vào cùng endpoint. CLI và tham số có thể thay đổi theo phiên bản, kiểm tra `sepay webhook listen --help`. [SePay mô tả cơ chế forward và giới hạn CLI](https://developer.sepay.vn/en/agents/cli/webhook-listen).
5. Trong Test mode của SePay, mô phỏng tiền vào và tiền ra. Kiểm tra SePay CLI nhận HTTP 200 và ứng dụng hiển thị sự kiện trong lịch sử. Không sử dụng khoản tiền hay ngân hàng thật. Chưa xác minh việc tích hợp thực tế cho đến khi bước này thành công bằng tài khoản SePay của bạn.
6. Chọn danh mục cùng loại và xác nhận đây không phải chuyển khoản nội bộ trước khi ghi vào sổ. Nếu đó là chuyển tiền giữa các tài khoản của bạn, chọn **Chuyển nội bộ**. Ứng dụng chặn ghi sổ khi nội dung chứa đầy đủ số tài khoản thử nghiệm khác của cùng user, nhưng không tự nhận diện được mọi trường hợp do dữ liệu đối tác có thể không chứa tài khoản đối ứng. Sau khi ngắt liên kết, không thể ghi tiếp sự kiện chờ từ liên kết đó vào sổ. Dữ liệu Test được ghi vào sổ thật của tài khoản Ví Của Tôi sau khi bạn chủ động xác nhận, vì vậy chỉ thử bằng tài khoản Ví Của Tôi riêng.

## Giới hạn và an toàn

- Chữ ký dùng HMAC-SHA256 trên `timestamp.rawBody`, header `X-SePay-Timestamp` và `X-SePay-Signature`; timestamp lệch quá 5 phút bị từ chối. SePay CLI có thể gửi lại cùng timestamp sau hơn 5 phút, các lượt đó sẽ bị từ chối; kiểm tra log và đối soát nếu cần.
- MongoDB dùng unique index theo user/provider/environment/id để chống gửi trùng; việc ghi sổ dùng ID sự kiện cố định để tránh tạo bản ghi thứ hai khi thử lại.
- Webhook được đánh dấu Test theo cấu hình chứ không thể tự phát hiện Live. Chỉ chạy với secret Test riêng và tắt `SEPAY_TEST_ENABLED` khi không kiểm thử. Không dùng làm tích hợp ngân hàng thật.
- CLI có thể bỏ lỡ sự kiện khi mất kết nối. Danh sách trong ứng dụng không đảm bảo đầy đủ; đối chiếu lịch sử Test trên SePay.
- Khóa xử lý đồng thời giữa webhook, ngắt liên kết và xóa tài khoản hiện là khóa trong một tiến trình. Không triển khai nhiều tiến trình/instance cho module này khi chưa bổ sung khóa phân tán hoặc MongoDB transaction phù hợp.
- `npm run test:bank` ở backend dùng user tạm, request do kiểm thử tự ký, và dọn dữ liệu thử. Nó không thay thế kiểm thử SePay thực tế.

## Khắc phục 404 HTML hoặc 401

- Nếu trả HTML 404, kiểm tra `/api/health` tại đúng địa chỉ và cổng. Máy có thể có hai tiến trình cùng cổng; `localhost` và `127.0.0.1` không đảm bảo trỏ tới cùng ứng dụng. Dùng cổng riêng như hướng dẫn trên.
- Nếu trả JSON 401, kiểm tra timestamp, HMAC và secret tương ứng liên kết. Secret HMAC của mỗi liên kết được suy ra từ master secret hiện có và ID liên kết; không tự tạo master mới. Nếu đã mất secret, chủ tài khoản có thể sao chép lại secret hiện có trên máy và cấu hình lại webhook SePay. Không gửi secret qua chat.

Nếu frontend Vite cũng đang trỏ tới cổng 5000 bị xung đột, dừng frontend cũ và chạy tại thư mục front-end: `$env:VITE_DEV_PROXY_TARGET='http://127.0.0.1:5001'; npm.cmd run dev`. Giá trị này chỉ áp dụng cho tiến trình Vite hiện tại và không chỉnh sửa .env; proxy mặc định vẫn là cổng 5000.
