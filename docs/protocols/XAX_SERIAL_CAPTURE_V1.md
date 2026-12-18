# XAX Serial Capture v1

Đặc tả đề xuất cho luồng nhị phân từ thiết bị. Chưa xác minh bằng firmware ESP32. Số nhiều byte dùng little-endian.

| Offset | Byte | Nội dung |
|---|---:|---|
|0|2|Magic 58 41 hệ hex|
|2|1|Phiên bản 1|
|3|1|Loại 1, dữ liệu logic|
|4|4|Sequence uint32 tăng 1 mỗi gói, quay vòng sau 0xffffffff|
|8|2|N từ 1 đến 4096|
|10|4|Tốc độ lấy mẫu Hz, 1 đến 1.000.000.000|
|14|1|8 kênh|
|15|4|CRC-32 của byte 0–14|
|19|N|Mỗi mẫu một byte, bit 0 là CH0|
|19 + N|4|CRC-32 payload|

CRC-32/ISO-HDLC phản chiếu, đa thức đảo 0xEDB88320, khởi tạo và XOR cuối 0xffffffff. Vector ASCII 123456789 cho 0xCBF43926. Parser giữ đuôi chưa đủ, tìm magic kế tiếp sau CRC lỗi và kiểm tra sequence. Gói đầu xác định mốc, không phát hiện được mất gói trước đó. UI dừng khi lỗi hoặc đổi tốc độ để tránh ghép sai thời gian. Tốc độ là tốc độ thu tại thiết bị, không phải tốc độ truyền đến trình duyệt.

Thông lượng lý tưởng theo mẫu/giây bằng baud / (1 + data bits + parity bits + stop bits) × N / (N + 23), với UART truyền được đầy đủ byte 8 bit. 115200 8N1 và N=1024 chỉ đạt khoảng 11267 mẫu/s trước các khoảng chờ. Phải lưu đệm tại thiết bị hoặc giảm tốc độ khi tốc độ thu cao hơn. Không truyền trực tiếp 24 MS/s bằng liên kết này. Dùng 8 bit dữ liệu cho các gói, chế độ 7 bit dành cho terminal.
