# Xử lý sự cố

- Khi không có byte UART, kiểm tra sample rate, baud, mức rỗi, TX/RX và số bit. Thử demo 00 FF 55 AA để đối chiếu. Không đủ mẫu/bit thì cần thu lại ở tốc độ cao hơn.
- Nếu SPI sai một bit, đối chiếu mode, thứ tự bit, cạnh kích hoạt CS và xem giao dịch đầu có bị cắt không.
- Khi I²C không thấy START, kiểm tra thứ tự SDA/SCL, lấy thêm đoạn trước địa chỉ và kiểm tra mức rỗi.
- Nếu màn hình trống khi thu, kiểm tra đúng cổng và phân biệt log text với gói XAX v1. Xem [Serial](../hardware/WEB_SERIAL.md). USB không rõ giao thức cần đi qua PulseView.
- Khi gặp lỗi dung lượng, giảm thời lượng hoặc chọn tệp nhỏ hơn. Giới hạn bộ đệm không tính tất cả bản sao. Nếu IndexedDB đầy, xuất phiên quan trọng rồi chỉ xóa phiên đã sao lưu.
- Nếu không thấy công cụ khi ngoại tuyến, tải bản production một lần trên HTTPS hoặc localhost và chờ service worker hoạt động. Dùng đúng địa chỉ, cổng và hồ sơ đã lưu dữ liệu.
