# Quét hóa đơn và nghiên cứu liên kết ngân hàng

## Quét hóa đơn

Trong Giao dịch, chọn **Quét hóa đơn**, tải ảnh (hoặc dùng camera nếu trình duyệt hỗ trợ), bấm **Nhận diện ảnh**, rồi kiểm tra và chỉnh sửa loại, số tiền, ngày giờ, danh mục và nội dung trước khi lưu. Có thể nhập thủ công nếu OCR không chính xác. Ảnh tối đa 10 MB được giữ trong bộ nhớ trình duyệt, không gửi hoặc lưu trên máy chủ; lần đầu Tesseract.js cần kết nối để tải worker và dữ liệu ngôn ngữ Việt/Anh. Nếu không tải được dữ liệu, nhập thủ công.

Khi có mã giao dịch, hệ thống ưu tiên tìm mã khớp chính xác trong phần ghi chú các giao dịch của tài khoản, không giới hạn theo ngày. Nếu không có mã khớp, hệ thống cảnh báo khi cùng loại, ngày và số tiền. Mã mới được lưu trong ghi chú dưới dạng `Mã: …`; các giao dịch cũ không có mã ở định dạng này có thể không được phát hiện. Cảnh báo chỉ là gợi ý và cho phép người dùng xác nhận lưu tiếp; đây không phải ràng buộc chống trùng nguyên tử. OCR có thể nhầm số dư, phí hoặc ngày; luôn kiểm tra thông tin và giữ ảnh riêng tư.

Kiểm thử phân tích văn bản: `cd front-end` rồi `node --test scripts/testReceiptParser.mjs`. Chạy `npm run lint` và `npm run build`.

## Liên kết ngân hàng — Test mode

Đã bổ sung luồng chờ duyệt SePay Test mode; xem [SEPAY_SETUP.md](SEPAY_SETUP.md). Chưa kiểm thử tích hợp SePay thực tế và không hỗ trợ Live.
