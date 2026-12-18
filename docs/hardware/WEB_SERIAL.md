# Cổng Serial

Dùng Chromium có navigator.serial trên HTTPS hoặc localhost. Mở Phân tích logic → Thiết bị. Đặt baud, số bit, parity, stop và flow control, sau đó chọn cổng. Kiểm tra quyền hệ điều hành nếu cổng bận hoặc bị từ chối. Không mở cổng song song với Serial Monitor.

Terminal chỉ gửi khi nhấn Gửi. Chọn kết thúc dòng theo thiết bị. Text dùng bộ giải mã UTF-8 liên tục. HEX đổi cách hiển thị dữ liệu nhận tiếp theo. Mỗi dòng log có thời gian trình duyệt nhận khối, không phải timestamp từng byte. Giữ 500 khối gần nhất, giới hạn hiển thị mỗi khối 4096 byte hoặc ký tự. Tạm dừng chỉ dừng cập nhật giao diện. Xuất log theo bộ lọc hiện tại.

Thu XAX v1 dùng luồng riêng trong cùng cổng, tạm ngừng terminal. Đặt số mẫu, giây hoặc vòng, chỉ cấp phát sau khi đọc được tốc độ từ gói đầu tiên. Dừng thủ công hoặc mở kết quả khi đủ mẫu. Không tự gửi lệnh yêu cầu thu. Không gọi setSignals để đổi DTR/RTS. Driver hoặc mạch tự nạp trên một số bo vẫn có thể gây reset khi mở/đóng cổng.

Bài test transport và trình duyệt dùng stream tổng hợp, chưa thử cổng thật. Xem [cấu trúc gói](../protocols/XAX_SERIAL_CAPTURE_V1.md).
