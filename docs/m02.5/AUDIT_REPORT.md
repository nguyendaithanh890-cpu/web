# Phạm vi kiểm định

Đối chiếu [mốc gốc](BASELINE.md) với nhánh M02.5. Đã xem danh mục mọi tệp bằng git ls-files, cấu hình build, lockfile, PWA, tài liệu, mã và bài kiểm tra liên quan. Tệp nhị phân được kiểm kê theo đường dẫn, không diễn giải từng byte. Không có phép quét máy chủ bên ngoài.

## Dòng tín hiệu

- Phân tích tệp trong worker, chỉ chuyển ArrayBuffer của kết quả sau kiểm tra. CSV xác nhận timestamp và kênh, CSV sự kiện cần bật rõ ràng. ZIP .sr giới hạn tổng kích thước khai báo và số byte giải nén, từ chối tệp lạ và kiểm tra CRC. Không giải nén ra hệ thống tệp.
- Chỉ mục, decoder và phép đo đọc mảng gốc. Tên, vị trí và đảo mức kênh là metadata. Xuất nhị phân dùng thứ tự bit của bản ghi sau ánh xạ đầu vào. Test xung một mẫu ở biên khối, thứ tự kênh, nhãn CSV, buffer qua nhiều khối, xác nhận stop bit, giữ kết quả theo buffer và xuất lại.
- Tồn tại giới hạn 50.000 bản ghi giải mã. Trang trigger giữ 32 vị trí. Decode lại khi thay cấu hình có thể xếp hàng. Không tìm thấy kết quả đo phần cứng ghi sẵn trong đường hiển thị. Dữ liệu ví dụ thuộc demo.ts, số liệu kho tính từ Lab.
- Tách importParts và exportParts giúp loại PapaParse khỏi đường vào và worker phân tích. Hệ thống dùng cùng idb-keyval cho các store. Không thêm dependency. src/sources.ts là kiểu tương thích từ M01, không tạo adapter lúc chạy. Không thay diện rộng các parser phức tạp đã có kiểm tra. Chưa xác minh mọi selector CSS có được dùng trên tất cả trạng thái.

## Toàn vẹn và quyền riêng tư

Các chuỗi tên tệp, nội dung terminal và ghi chú được render dưới dạng text. Bảng giải mã và kho xuất CSV với escapeFormulae. Tên cột mẫu có tiền tố kênh. Nhập kho có giới hạn 8 MiB. IndexedDB không phải kho mã hóa. Không gửi log hay thông tin nhận diện thiết bị qua mạng. Không thay đổi chính sách bảo mật hoặc triển khai telemetry. Các bài thử lỗi storage dùng browser context tạm.

## Phần cứng

| Đường dữ liệu | Bằng chứng | Đã xác minh thiết bị |
|---|---|---|
|Web Serial / ESP32|Kiểm tra API khi mở hộp thoại, cấp quyền sau thao tác chọn, unit và stream Playwright. Không tự ghi. Gói nhị phân cần 8 data bit.|Chưa|
|WebUSB|Trạng thái adapter, transport giả, không cho connect khi capabilities rỗng. Bản trình duyệt chỉ yêu cầu chọn và đọc descriptor.|Chưa|
|USB 8CH 24MHz và FX2LP|Chưa có giao thức thu. Model, driver, firmware và mức điện áp chưa xác định.|Chưa|
|PulseView CSV và RAW|Dữ liệu tổng hợp, kiểm tra khứ hồi và dòng lỗi.|Chưa|
|sigrok .sr, UART, SPI, I²C|Ba bản ghi có SHA-256 độc lập, kiểm tra nội dung ở tầng tệp và giải mã.|Chưa|

Dùng [quy trình M02](../hardware/HARDWARE_TEST_PLAN.md) nếu có thiết bị. Không nạp firmware, không cài driver, không kết nối cổng thật. Các rủi ro ngoài phạm vi ở [giới hạn](KNOWN_LIMITATIONS.md).

## Chi phí tải ứng dụng

Số đo từ npm run build với cùng lockfile và phiên bản Node. Dung lượng kB thập phân, ngoại trừ dòng Workbox. Gzip do Vite báo. N/A khi chưa tách chunk hoặc khi Vite không in gzip.

| Thành phần | M02 kB | M02 gzip | M02.5 kB | M02.5 gzip |
|---|---:|---:|---:|---:|
|JS entry|398,85|135,26|369,79|125,36|
|JS Logic|59,59|22,02|62,51|23,16|
|JS Calculator|N/A|N/A|4,85|2,21|
|JS Inventory|N/A|N/A|11,95|4,45|
|JS PapaParse|N/A|N/A|19,91|7,47|
|analysis.worker|26,87|N/A|8,74|N/A|
|files.worker|32,35|N/A|32,86|N/A|
|CSS chính|32,33|9,93|37,86|11,18|
|CSS Logic|7,80|2,21|7,96|2,26|
|Workbox, KiB|953,27|N/A|952,01|N/A|

Tách logic đọc CSV kho khỏi tạo ID giúp worker phân tích bỏ phụ thuộc parser. Calculator, Inventory và Logic nạp theo route. File CSS chính tăng khi có thêm trạng thái layout và quy tắc di động. Phông chữ tự lưu trữ, các tập ký tự vẫn đi vào precache. Precache tăng từ 31 lên 34 mục nên giảm JS entry không đồng nghĩa số byte tải về lần đầu giảm cùng lượng. Chưa đo thời gian mạng thực. Không thay đổi workflow Pages.

## Việc bảo trì sau kiểm định

| ID | Mức | Vị trí và cách kiểm tra | Nguyên nhân, xử lý và bằng chứng |
|---|---|---|---|
|A1|Thấp|src/sources.ts, truy ngược import|Kiểu nguồn M01 không còn bên gọi. Giữ hợp đồng kiểu cho nhánh M01, không sinh JS chạy trong bundle. Xem lại khi hợp nhất adapter.|
|A2|Vừa|logic/capture/files.ts · csv và sr.ts · sr, đối chiếu độ phức tạp ở baseline|Nhiều nhánh kiểm tra định dạng và kích thước. Giữ ranh giới parser, có đối chiếu .sr và CSV sau sửa. Còn chi phí bảo trì, nên tách từng giai đoạn khi mở rộng định dạng.|
|A3|Vừa|Inventory, Panels, Devices, Scope, kiểm tra các nhánh UI theo route|Nhiều luồng thao tác trong cùng component. Tách phần kho CSV, xác thực và bố cục dùng chung, giữ các phần điều khiển riêng. Đã thử các luồng chính bằng browser.mjs và m02.mjs.|
|A4|Thấp|src/style.css và logic/logic.css, so sánh CSS production|CSS có selector phụ thuộc viewport và trạng thái hộp thoại. Đã thu hẹp quy tắc ẩn icon và kiểm tra SVG ở màn hình hẹp. Chưa có bản đồ coverage đầy đủ để xóa an toàn CSS còn lại.|
