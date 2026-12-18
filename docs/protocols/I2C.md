# I²C

Khi SCL giữ cao, cạnh xuống SDA là START hoặc RESTART, cạnh lên SDA là STOP. START mở giao dịch, RESTART đặt lại trạng thái đọc địa chỉ trong cùng giao dịch. Mỗi cạnh lên SCL đọc một bit SDA, MSB trước, cạnh thứ chín đọc ACK thấp hoặc NACK cao. Khoảng cách giữa các cạnh có thể thay đổi khi thiết bị kéo dài mức thấp của SCL.

Byte địa chỉ 0xA2 chứa địa chỉ 7 bit 0x51 và bit ghi 0. 0xA3 là đọc. Không suy ra model từ địa chỉ. Chưa giải mã địa chỉ 10 bit.

Một cạnh lên sau ACK có thể chỉ chuẩn bị STOP/RESTART. Không xem riêng cạnh này là byte thiếu. Bản ghi thiếu đầu, ACK hoặc STOP có cảnh báo. Mức không đổi chỉ mô tả cửa sổ quan sát, không đủ bằng chứng kết luận hỏng bus.
