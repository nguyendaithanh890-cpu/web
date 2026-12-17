# Tiến độ M02

1. Đã kiểm tra M01 và tạo nhánh riêng. Xem BASELINE_AUDIT.md.
2. Bộ đệm, trigger, đo số và 3 decoder qua 48 test. Đã sửa bộ phát SPI CPHA=1 đổi bit quá sớm.
3. Đã nhập thử ba bản ghi độc lập từ sigrok-dumps (v1 và v2), đối chiếu bộ đếm UART, word SPI và địa chỉ I²C. Có CSV, raw, XAX, lưu phiên độc lập.
4. Đã nối hai worker, Canvas nhiều mức, thu Serial chỉ khi người dùng chọn cổng và WebUSB chỉ đọc descriptor. Chromium qua luồng M01, M02, ngoại tuyến và mở lại IndexedDB. Đã đo 42 tổ hợp kích thước và loại tín hiệu.
