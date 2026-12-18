# SPI

SCLK và MOSI bắt buộc. MISO và CS tùy chọn. Các chân phải khác nhau.

| Mode | CPOL | CPHA | Cạnh đọc |
|---|---|---|---|
|0|0|0|Lên|
|1|0|1|Xuống|
|2|1|0|Xuống|
|3|1|1|Lên|

Đọc trực tiếp mức hai chân dữ liệu tại cạnh, chỉ khi CS đang kích hoạt. Mặc định CS thấp. Không CS thì toàn bản ghi thuộc một giao dịch, ranh giới word phụ thuộc điểm bắt đầu thu. Bộ tích lũy dịch theo thứ tự bit và quy về số nguyên không dấu sau mỗi bit. Độ rộng 4–32 bit. Tần số ước lượng theo số khoảng giữa các cạnh trong cùng word chia cho thời gian giữa cạnh đầu và cuối.

CS thay đổi thì chốt word thiếu bit kèm lỗi. Nếu CS đã bật lúc mở bản ghi, vị trí bit đầu không chắc chắn. Cạnh clock trùng mẫu đổi CS bị bỏ qua. Tăng tốc độ lấy mẫu để phân biệt hai cạnh.
