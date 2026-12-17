# Kiến trúc XAX

Ứng dụng tĩnh chạy trên trình duyệt. React quản lý màn hình, điều hướng hash và trạng thái dùng chung. Motion chuyển trang, Tailwind và biến CSS định nghĩa bố cục và hai bảng màu. Không gửi dữ liệu người dùng tới máy chủ.

- calculator tách công thức thuần khỏi biểu mẫu. Quy đổi sang SI trước khi tính.
- scope sinh mẫu theo thời gian, vẽ bằng Canvas theo mật độ điểm ảnh. Số đo lý thuyết tính trên một chu kỳ đầy đủ.
- logic tách bộ phát mẫu khỏi bộ giải mã, dùng dãy mặt nạ 8 bit theo thời gian.
- inventory lưu kho và BOM cùng nhau, tham chiếu theo ID. IndexedDB giữ dữ liệu trong trình duyệt hiện tại.
- Nguồn dữ liệu phần cứng sau này có thể cung cấp khối mẫu qua giao diện ở sources.ts. M01 chỉ mô phỏng.
- Service worker lưu bản dựng và phông chữ để chạy ngoại tuyến sau lần tải đầu tiên trên HTTPS hoặc localhost.

## Luồng dữ liệu và kiểm thử

- `src/main.tsx` tải bản ghi `xax-v1` bằng idb-keyval trước khi hiển thị. Mỗi thay đổi lưu toàn bộ trạng thái Lab. Nếu tải dữ liệu thất bại thì chặn ghi đè và cảnh báo trên màn hình. Trạng thái công cụ đo chỉ tồn tại trong component đang mở.
- `src/inventory/data.ts` kiểm tra toàn bộ CSV trước khi nối các dòng vào kho. BOM lưu số lượng theo ID, tính lại theo giá kho mỗi lần đọc. Không có khóa chỉnh sửa giữa nhiều tab.
- `src/scope/signal.ts` định nghĩa hàm theo thời gian. Canvas lấy mẫu trong cửa sổ 10 × 8 ô, bật dải biên độ khi vượt giới hạn hiển thị. Độ lệch DC đóng góp vào phép tính RMS của cả bốn dạng sóng.
- `src/logic/protocol.ts` truyền và giải mã độc lập. UART lấy mẫu giữa bit, SPI đọc cạnh lên khi CS thấp, I²C nhận START/STOP trên SDA khi SCL cao và đọc ACK ở xung thứ chín. Tốc độ lấy mẫu gấp 8 lần tốc độ bit. Bộ giải mã đọc trực tiếp bit trên kênh.
- `src/sources.ts` mô tả Frame theo giây, Hz, vôn hoặc mặt nạ bit. Nguồn thu tương lai triển khai SampleSource với AsyncIterable và AbortSignal. Khi thêm thiết bị thật cần tách chỉ số đo từ mẫu thu khỏi công thức sóng lý tưởng.
- Vitest kiểm tra logic độc lập với React. Playwright kiểm tra bản dựng production và service worker trên đường dẫn con như GitHub Pages.
