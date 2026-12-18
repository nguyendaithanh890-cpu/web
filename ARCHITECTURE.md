# Kiến trúc XAX

Ứng dụng tĩnh chạy trên trình duyệt. React quản lý màn hình, điều hướng hash và trạng thái dùng chung. Motion chuyển trang, Tailwind và biến CSS định nghĩa bố cục và hai bảng màu. Không gửi dữ liệu người dùng tới máy chủ.

- calculator tách công thức thuần khỏi biểu mẫu. Quy đổi sang SI trước khi tính.
- scope sinh mẫu theo thời gian, vẽ bằng Canvas theo mật độ điểm ảnh. Số đo lý thuyết tính trên một chu kỳ đầy đủ.
- logic tách bộ phát mẫu khỏi bộ giải mã, dùng dãy mặt nạ 8 bit theo thời gian.
- inventory lưu kho và BOM cùng nhau, tham chiếu theo ID. IndexedDB giữ dữ liệu trong trình duyệt hiện tại.
- Service worker lưu bản dựng và phông chữ để chạy ngoại tuyến sau lần tải đầu tiên trên HTTPS hoặc localhost.

## Luồng dữ liệu và kiểm thử

- `src/main.tsx` tải bản ghi `xax-v1` bằng idb-keyval trước khi hiển thị. Mỗi thay đổi qua hàng đợi ghi của `src/inventory/storage.ts`. Trước khi lưu toàn bộ Lab, một transaction readwrite đối chiếu snapshot đã commit gần nhất với bản trong kho. Nếu tải dữ liệu thất bại thì chặn ghi đè và cảnh báo trên màn hình. Phiên logic lưu tách biệt theo yêu cầu người dùng.
- `src/inventory/csv.ts` kiểm tra toàn bộ CSV trước khi nối các dòng vào kho. BOM lưu số lượng theo ID, tính lại theo giá kho mỗi lần đọc. Xung đột sửa giữa nhiều tab được phát hiện khi ghi.
- `src/scope/signal.ts` định nghĩa hàm theo thời gian. Canvas lấy mẫu trong cửa sổ 10 × 8 ô, bật dải biên độ khi vượt giới hạn hiển thị. Độ lệch DC đóng góp vào phép tính RMS của cả bốn dạng sóng.
- Vitest kiểm tra logic độc lập với React. Playwright kiểm tra bản dựng production và service worker trên đường dẫn con như GitHub Pages.

## Luồng thu và phân tích trong M02

`src/logic/Logic.tsx` được tải khi đến `#logic`. Các module dưới đây nằm trong `src/logic`. `src/sources.ts` vẫn mô tả giao diện nguồn chung của M01. M02 dùng kiểu riêng cho bản ghi số và các khối truyền nối tiếp.

1. **Nguồn** — `demo.ts` dùng bộ phát trong `protocol.ts`. `capture/files.worker.ts` phân tích tệp và chuyển quyền sở hữu ArrayBuffer cho trang. Khi hủy hoặc chọn tệp khác, giao diện dừng worker, bỏ bản xem trước và giữ nguyên bản đang mở. `hardware/serial.ts` đọc từng khối, ghép gói XAX, kiểm tra CRC và sequence. `hardware/usb.ts` tách máy trạng thái khỏi transport. Adapter trình duyệt chỉ yêu cầu chọn thiết bị và đọc descriptor.
2. **Mô hình** — `capture/model.ts` dùng một Uint8Array, mỗi byte là một thời điểm với bit thấp nhất là CH0. Chỉ số i ứng với i / rate giây tính từ đầu bản ghi. Khoảng [a,b) dài (b−a) / rate giây. Thứ tự hàng và đảo mức khi phân tích độc lập với dữ liệu gốc. Cờ phát lại đi cùng nhãn nguồn. Kiểu LOCAL_BRIDGE dành cho mở rộng.
3. **Bộ đệm** — `capture/trigger.ts` giữ trạng thái phát hiện cạnh giữa các lần đẩy khối. Với dung lượng N, mẫu thứ i ghi tại i modulo N. Đợi đủ P = round((N−1) × pre / 100) mẫu trước trigger, nhận mẫu khớp và N−P−1 mẫu sau đó. Khi đọc, ghép tối đa hai đoạn theo thứ tự thời gian. Khi tắt trigger, chế độ vòng giữ N mẫu gần nhất tới khi dừng.
4. **Phân tích** — `view/useAnalysis.ts` chuyển một bản sao mẫu sang worker khi đổi dữ liệu. Trang giữ bản gốc để vẽ và xuất. Worker trả chỉ mục bằng transfer, nhận cấu hình ở các lần kế tiếp. Mỗi yêu cầu có số thứ tự để bỏ kết quả cũ. Khi thay nguồn hoặc rời trang, worker bị dừng. `capture/measure.ts` tính trên toàn bộ cửa sổ thu, `capture/trigger.ts` đếm lần khớp và giữ một trang 32 vị trí. Bộ giải mã đọc mẫu theo [UART](docs/protocols/UART.md), [SPI](docs/protocols/SPI.md) hoặc [I²C](docs/protocols/I2C.md).
5. **Hiển thị** — `capture/indexing.ts` tạo mặt nạ các bit đổi mức theo khối 64 mẫu, tính cả cạnh ở biên trái. Mỗi cấp tiếp theo gộp 16 khối, chi phí tạo O(n). Khi thu nhỏ, `view/render.ts` truy vấn hoạt động theo cột pixel để giữ dấu vết xung ngắn. Khi bám cạnh, duyệt khối gần trước, bỏ khối trống và các khối xa hơn cạnh tốt nhất đã thấy. Canvas chỉ vẽ vùng nhìn. Bảng kết quả phân trang 100 dòng.
6. **Lưu phiên** — `capture/session.ts` ghi cặp khóa info và data cùng giao dịch vào store sessions của xax-captures-v1. Danh sách chỉ đọc tóm tắt. Tệp .xax v1 có tiền tố 12 byte gồm ASCII XAX1, chiều dài header và CRC-32 header (hai uint32 big-endian). Tiếp theo là JSON UTF-8 chứa cấu hình, số mẫu, CRC-32 dữ liệu rồi các byte mẫu. Kiểm tra phiên bản, độ dài, CRC và cấu hình khi đọc. CRC phát hiện lỗi truyền, không xác thực nguồn.
7. **Tệp bên ngoài** — `capture/files.ts` kiểm tra cột và lưới thời gian của CSV, ánh xạ bit RAW. `capture/sr.ts` kiểm tra thư mục ZIP, giới hạn kích thước trước và trong giải nén, đối chiếu CRC và đọc metadata trước khi ghép các khối logic. `capture/vcd.ts` lấy các thay đổi scalar trên lưới mẫu. Xem [phạm vi nhập](docs/user/IMPORT_PULSEVIEW.md).

## Các thay đổi M02.5

- `drafts.ts` giữ giá trị cuối theo khóa công cụ cố định ở RAM của tab. Khi đổi route, UI và worker cũ bị hủy. Mở lại tạo worker mới và dùng chính buffer trong tab. Sau khi thay bản ghi, tham chiếu cũ không thuộc cache lịch sử nào. `workspace.tsx` lưu thông số hiển thị nhỏ ở localStorage. Không ghi nội dung capture vào localStorage.
- Worker giữ một kết quả gần nhất cho từng phép tính. Bộ giải mã phụ thuộc cấu hình, rate và inversion. Phép đo phụ thuộc kênh, rate, đảo mức và mức rỗi. Trigger phụ thuộc mẫu trigger, trang và đảo mức. Mọi khóa đều kiểm tra danh tính buffer trước khi dùng lại. useLayoutEffect xóa kết quả cũ trước lần vẽ mới. Thông báo từ worker đã thay thế hoặc sai token bị bỏ.
- Chỉ mục so sánh từng byte trong khối với mẫu đứng ngay trước khối. OR khác biệt với giá trị tham chiếu tương đương OR các cạnh kề nhau vì một bit chỉ khác khi ít nhất một lần chuyển mức xảy ra. Khi zoom xa, Canvas gộp các cột chuyển mức liền nhau thành dải. Khi zoom gần, mỗi cạnh dùng vị trí mẫu gốc. Giao diện sáng quy đổi các thành phần RGB của mỗi kênh sang 65% trước khi vẽ, tránh lọc từng đoạn.
- Đổi tên và xóa phiên đối chiếu metadata ngay trong giao dịch của hai khóa. Không tăng phiên bản hoặc xóa store cũ. Việc nâng cấp service worker độc lập với schema dữ liệu.
- Vite tách Calculator, Inventory, Logic và PapaParse. Các chunk vẫn được Workbox lưu ngoại tuyến. CI kiểm thử không cấp quyền ghi, không điều khiển workflow Pages.
