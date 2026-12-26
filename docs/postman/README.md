# Import và sử dụng Postman

1. Mở Postman → Import → chọn `ViCuaToi_REST_API.postman_collection.json`.
2. Chọn collection → Variables: baseUrl = `http://localhost:5000/api` (không thêm dấu / cuối).
3. Điền `demoEmail`, `demoPassword` bằng thông tin demo riêng trước khi Register/Create user. Điền `loginEmail`, `loginPassword` trước Login. Các biến mật khẩu/token trong file xuất đều để trống.
4. Chạy Health. Chạy Register hoặc Login; test script lưu JWT User vào `token`, JWT Admin vào `adminToken`. Các request Admin chỉ dùng `adminToken`.
5. Tạo category → tự lưu categoryId. Tạo transaction → tự lưu transactionId. GET/PUT/DELETE dùng ID này. Các query có sẵn nhưng mặc định disabled; bật cả month/year khi lọc tháng.
6. Tạo goal → lưu goalId. Add funds → lưu fundingId cuối. Undo dùng fundingId. Trước undo lần khác phải đọc lại lịch sử hoặc Add funds để cập nhật fundingId.
7. Admin Create user → lưu userId. Chỉ khóa/mở/xóa ID của tài khoản demo vừa tạo. UserId không lấy tự động từ đăng nhập để tránh xóa nhầm tài khoản đang thao tác.
8. Request PUT/PATCH/DELETE có mô tả tác động. Nhấn Send từng request sau khi kiểm tra biến; không chạy toàn bộ collection trên dữ liệu thật.
9. Khi đổi user demo, đăng nhập lại và tạo ID tài nguyên thuộc user đó. Không dùng categoryId/goalId cũ thuộc tài khoản khác trừ lúc chủ động demo lỗi 404.
10. Nếu dùng Environment, biến cùng tên ở Environment sẽ ưu tiên hơn Collection và có thể làm token/ID cũ che biến mới. Nên dùng một nguồn biến nhất quán.

Tests của mỗi request kỳ vọng HTTP thành công cụ thể và JSON success=true. Demo lỗi 401/403/404 sẽ cố ý làm test thành công thất bại; xem Status/Body và đối chiếu kịch bản. Collection này không phải runner tự dọn toàn bộ; bộ test tự dọn riêng là `npm run test:api` ở backend.

Google: `googleCredential` phải là ID token thật từ GIS, ngắn hạn; không dùng JWT ứng dụng thay thế. Không lưu token hay mật khẩu vào bản collection chia sẻ. Sau demo xóa giá trị token/adminToken/googleCredential/demoPassword/loginPassword trước khi export hoặc nộp bài.
