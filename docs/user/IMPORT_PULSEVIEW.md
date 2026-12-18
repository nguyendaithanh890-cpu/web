# Chuyển dữ liệu từ PulseView

Ưu tiên lưu session .sr với một thiết bị logic. Ghi lại tên kênh và tốc độ. Kéo vào ô Nhập bản ghi hoặc chọn bằng hộp tệp. Kiểm tra trước khi mở.

- .sr v1 hoặc v2, metadata dạng INI, capturefile logic-1. Hỗ trợ một khối hoặc chuỗi logic-1-1, logic-1-2… liên tiếp, unitsize 1 hoặc 2. Với 16 probe chọn tối đa 8, chẳng hạn 3,4,1 sẽ đưa probe 3 lên CH0, probe 4 lên CH1 và probe 1 lên CH2. ZIP chuẩn stored/deflate, tối đa 512 mục. Từ chối mục ngoài danh sách, bản ghi analog, ZIP64, mã hóa hoặc tệp có chú thích.
- CSV dùng UTF-8, mỗi kênh một cột chỉ có 0 hoặc 1. Chọn dấu phẩy, chấm phẩy hoặc tab. Trường CH0 → CH7 là thứ tự cột tính từ 1, bao gồm cả cột thời gian khi đếm. Để trống để dùng mọi cột tín hiệu. Nếu không có thời gian, đặt tốc độ mẫu hoặc giữ metadata Samplerate của sigrok. Tiêu đề time_s dùng giây. Chọn đúng đơn vị nếu tiêu đề chỉ ghi Time. Không có tiêu đề thì chọn Cột đầu nếu cần.
- Chế độ thường lấy khoảng thời gian từ hai hàng đầu và kiểm tra toàn bộ các mốc. CSV đã khử dòng lặp phải chọn chế độ sự kiện và nhập tốc độ đúng. Mức trước được giữ đến sự kiện tiếp theo. Tệp kết thúc ở mẫu cuối, không suy ra phần đuôi. Sai lệch từ 0,01 mẫu trở lên bị từ chối. Nếu thời gian xuất đã làm tròn, dùng .sr.
- BIN hoặc RAW chứa một byte mỗi mẫu. Chọn tốc độ và thứ tự bit CH0. Không có metadata để tự xác định hai giá trị này.
- VCD chỉ hỗ trợ 1–8 scalar 0/1 có giá trị đầu ở t=0, timescale và thời điểm khớp lưới đã chọn. Không hỗ trợ vector hoặc X/Z.
- JSON và .xax dùng schema phiên XAX v1. Phiên nhập là dữ liệu phát lại. Nhãn nguồn lưu trong tệp chỉ là metadata, không chứng nhận xuất xứ thiết bị.

Ví dụ CSV ở 1 MHz

```csv
time_s,SDA,SCL
0,1,1
0.000001,0,1
0.000002,0,0
```
