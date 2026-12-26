# Hoàn thiện /reports

Chỉ cập nhật trang Báo cáo thống kê theo giao diện sáng/pastel. Không sửa backend, MongoDB, route, sidebar, Dashboard hoặc các trang đã hoàn thành. MainLayout chỉ bổ sung subtitle của reports; thiết kế header giữ nguyên.

## Nội dung

- Bộ lọc tháng/năm, cả năm và nút Tháng này.
- Tổng thu nhập, tổng chi tiêu, số dư trong kỳ và tỷ lệ tiết kiệm.
- Biểu đồ thu/chi, donut chi tiêu có tên/số tiền/phần trăm, xu hướng số dư và Top 5 danh mục chi.
- So sánh kỳ trước, xử lý chuyển năm, thiếu dữ liệu, thu nhập bằng 0, loading và lỗi có thử lại.
- Dùng API statistics/monthly và statistics/categories hiện có. Danh mục luôn truyền type=expense; không đưa dữ liệu mẫu vào ứng dụng.
- Số dư và xu hướng là thu trừ chi trong kỳ/tháng, không phải số dư tài khoản tích lũy. So sánh kỳ đang diễn ra có chú thích về kỳ trước đầy đủ.

## File sửa/thêm

1. front-end/src/pages/ReportsPage.jsx
2. front-end/src/components/reports/ReportCharts.jsx
3. front-end/src/components/reports/ReportComparison.jsx
4. front-end/src/styles/reports.css
5. front-end/src/layouts/MainLayout.jsx (chỉ subtitle reports)
6. front-end/scripts/verifyRealReportData.mjs
7. front-end/scripts/verifyReportsUI.mjs
8. REPORTS_UI_CHANGES.md

## Kiểm tra

- npm run build: PASS. Vite còn cảnh báo bundle lớn hơn 500 kB.
- npm run lint: PASS.
- Edge trên bản production: PASS ở 1536, 1280, 768 và 390 px, không overflow ngang, không lỗi console/runtime trong kịch bản kiểm thử.
- Kiểm thử trình duyệt dùng API fixtures riêng trong script: tổng tiền, tỷ lệ tiết kiệm, lọc thời gian, so sánh qua năm, năm nhỏ nhất, expense-only, empty, zero-income và error/retry đều PASS.
- Kiểm tra dữ liệu thật riêng bằng các statistics service hiện có và truy vấn chỉ đọc: 2 giao dịch đã lưu khớp tổng thu, chi, số dư và thống kê danh mục chỉ có expense. Không ghi MongoDB. Đây không phải kiểm thử đăng nhập end-to-end với HTTP API thật.
- Kết quả JSON và ảnh chụp nằm tại front-end/test-artifacts/reports/.

Dừng sau /reports để người dùng kiểm tra.
