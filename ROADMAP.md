# XAX Electronics Lab

## M01
1. Khởi tạo Vite, React, TypeScript và Tailwind. Xây dựng bộ công thức và kiểm thử trước khi nối giao diện máy tính.
2. Tạo nguồn sóng mô phỏng, khung Canvas hai kênh, phép đo và con trỏ. Dùng máy hiện sóng làm màn hình mở đầu để thao tác ngay.
3. Tích hợp phân tích logic và bộ giải mã, kho linh kiện, BOM dự án, tổng quan và tìm kiếm.
4. Kiểm tra lưu cục bộ, chế độ ngoại tuyến, build, lint, test, trình duyệt nhiều độ rộng. Chuẩn bị GitHub Pages chỉ chạy thủ công.

## Trạng thái kiểm chứng M01

Các bước 1–4 đã triển khai. Đã chạy TypeScript, Vite, ESLint, Vitest và Chromium với dữ liệu thử trong ngữ cảnh riêng. Kiểm tra thiết bị di động dùng kích thước viewport mô phỏng. Workflow Pages đã chuẩn bị, chưa triển khai lên GitHub.

## M02 · Thu và phân tích tín hiệu số

- Đã bổ sung bộ đệm vòng, trigger, đo độ rộng, chỉ mục chuyển mức, Canvas, bộ giải mã cấu hình được và ước lượng baud có xác nhận.
- Đã thêm nhập tệp, sao lưu phiên, Web Serial, nhận diện WebUSB và tài liệu phần cứng. Đã thử bằng mô phỏng và ba bản ghi độc lập. Chưa xác minh trên thiết bị vật lý.
- Theo dõi [tiến độ](docs/m02/PROGRESS.md), [kiểm thử](docs/m02/TEST_REPORT.md) và [giới hạn](docs/m02/KNOWN_LIMITATIONS.md).

## Đề xuất M03

1. Đối chiếu ESP32 và một máy phân tích đã xác định model với PulseView. Ghi nhận mất gói, sai số thời gian và thông lượng bền vững theo từng hệ điều hành.
2. Đánh giá adapter WebUSB hoặc cầu nối cục bộ dùng libsigrok sau khi xác minh giao thức, quyền truy cập và yêu cầu firmware.
3. Giảm việc quét lại bản ghi lớn, phân đoạn giải mã và xuất tệp. Đo bộ nhớ đỉnh và độ trễ trên máy cấu hình thấp trước khi tăng giới hạn.
4. Xem xét địa chỉ I²C 10 bit, liên kết BOM với phiên đo và so sánh nhiều phiên.
