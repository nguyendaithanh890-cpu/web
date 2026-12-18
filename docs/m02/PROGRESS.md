# Tiến độ M02

1. Đã kiểm tra M01 và tạo nhánh riêng. Xem BASELINE_AUDIT.md.
2. Bộ đệm, trigger, đo số và 3 decoder qua 48 test. Đã sửa bộ phát SPI CPHA=1 đổi bit quá sớm.
3. Đã nhập thử ba bản ghi độc lập từ sigrok-dumps (v1 và v2), đối chiếu bộ đếm UART, word SPI và địa chỉ I²C. Có CSV, raw, XAX, lưu phiên độc lập.
4. Đã nối hai worker, Canvas nhiều mức, thu Serial chỉ khi người dùng chọn cổng và WebUSB chỉ đọc descriptor. Chromium qua luồng M01, M02, ngoại tuyến và mở lại IndexedDB. Đã đo 42 tổ hợp kích thước và loại tín hiệu.
5. Bổ sung VCD scalar, cảnh báo nguồn phát lại và ước lượng baud UART có xác nhận. Đã kiểm tra 24 triệu mẫu qua giao diện, đổi service worker, đóng worker khi rời công cụ và giữ kho cùng BOM cũ.
6. Đã chạy kiểm tra cuối với ba tệp .sr bên ngoài kho. Xem [báo cáo](TEST_REPORT.md), [benchmark](BENCHMARKS.md) và [giới hạn](KNOWN_LIMITATIONS.md). Công việc cần thiết bị thật được ghi tại [quy trình kiểm tra](../hardware/HARDWARE_TEST_PLAN.md). Đích tích hợp là PR từ feature/m02-capture vào main, không tự merge hoặc triển khai.
