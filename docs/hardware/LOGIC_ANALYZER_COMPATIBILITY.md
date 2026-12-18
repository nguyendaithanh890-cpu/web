# Xác nhận tương thích máy phân tích logic USB

## Nhận diện và giới hạn điện

Nhãn 8CH 24MHz, CLK, GND chưa xác định model. Có thiết bị dựa trên Cypress/Infineon EZ-USB FX2(LP), có thiết kế dùng vi điều khiển khác hoặc FPGA kèm bộ điều khiển USB. CY7C68013A chỉ là ứng viên cần đối chiếu ký hiệu chip. Thiết kế đầu vào và giao thức trên dây có thể khác nhau ngay cả khi cùng chip.

Đọc Hardware IDs trong Device Manager, System Information → USB trên macOS, hoặc lsusb trên Linux. Có thể xem VID/PID qua hộp Thiết bị → WebUSB. So sánh VID/PID, bcdDevice, chuỗi sản phẩm và cấu hình USB với danh sách driver và thông tin nhà sản xuất. ID có thể dùng chung hoặc đổi sau khi nạp firmware. Không dùng ID làm bằng chứng tương thích. Driver fx2lafw trong libsigrok kiểm tra chuỗi firmware và có nhánh tải firmware trước khi nhận diện lại. Một số thiết bị RAM mất firmware sau khi ngắt nguồn. XAX không thực hiện bước này.

CLK có thể là ngõ clock ngoài, clock tham chiếu, tín hiệu ra hoặc chân không được firmware hỗ trợ. Phải biết sơ đồ bo, hướng, mức và tần số trước khi dùng. Cần tài liệu đúng phiên bản về GND, cách ly, ngưỡng VIL/VIH, dải hoạt động, giới hạn tuyệt đối, trở kháng và bảo vệ quá áp. Datasheet chip không đủ để chứng nhận đầu dò. Không giả định chịu 5 V, không nối vào điện lưới.

## Đường truyền

WebUSB cần secure context, trình duyệt hỗ trợ, người dùng cấp quyền và interface được phép truy cập. Chọn configuration rồi interface, alternate setting và endpoint theo tài liệu. USB bulk IN chuyển khối theo lịch host, không đảm bảo thời gian thực. Trình duyệt không thể giải phóng mọi driver, thay driver hay chạy libusb tùy ý. Web Serial chỉ phù hợp khi hệ điều hành đã cung cấp cổng serial và firmware dùng giao thức tương ứng. Không dùng làm đường thay thế chung cho USB bulk.

| Nền tảng | Điều cần kiểm tra, chưa thử trên thiết bị thật |
|---|---|
| Windows | Driver hiện tại có cung cấp interface tương thích WinUSB hay cổng COM không. Không tự đổi driver. |
| macOS | Quyền USB, driver hệ thống, ứng dụng khác giữ interface, hỗ trợ API theo trình duyệt. |
| Linux | Quyền thiết bị, quy tắc udev hoặc nhóm cổng serial, kernel driver, quyền của trình duyệt đóng gói. |
| Android | USB host/OTG, nguồn cấp, cấp quyền và API theo trình duyệt. Không dựa vào việc có Web Serial cho USB. |

24 MS/s là 24 triệu thời điểm quan sát mỗi giây, một mẫu mỗi 41,67 ns. Với một byte cho tám kênh cần 24 MB/s hoặc 192 Mbit/s **payload**. Một, năm và mười giây cần 24, 120 và 240 MB (22,89, 114,44 và 228,88 MiB). Chưa tính overhead USB, buffer, worker và GC. Tốc độ tín hiệu là số chu kỳ mỗi giây. Sóng vuông 12 MHz chỉ có hai mẫu mỗi chu kỳ ở 24 MS/s, rất nhạy lệch pha. Xung hẹp có thể bị bỏ qua. Không cam kết thu liên tục 24 MS/s.

## Bridge và dữ liệu cần bổ sung

Ưu tiên chuyển tệp .sr từ PulseView. Khi cần thu trực tiếp và driver gốc chỉ hỗ trợ libsigrok, cân nhắc ứng dụng native dùng libsigrok hoặc sigrok-cli với tham số cố định, phiên ngắn và chọn thiết bị tại máy. WebSocket nhị phân chỉ bind loopback, kiểm tra Origin chính xác và token ngẫu nhiên do người dùng ghép phiên, giới hạn kích thước và backpressure, không truyền lệnh shell hay đường dẫn. Cần kiểm tra chính sách kết nối nội bộ và mixed content từ HTTPS. Chưa triển khai bridge.

Cần ảnh hai mặt bo nếu có sẵn, model và revision, URL sản phẩm, ID USB và descriptor đã bỏ serial cá nhân, OS và trình duyệt, phiên bản PulseView/libsigrok và driver nhận được, dải điện áp được công bố, bản ghi mẫu không nhạy cảm kèm cấu hình và kết quả đối chiếu.

## Tài liệu đối chiếu

Ngày truy cập 17/12/2026 theo đồng hồ môi trường. Dùng mã nguồn công khai để đối chiếu hành vi và định dạng, không chép mã. Phiên bản theo HEAD ghi nhận khi tra cứu.

- [libsigrok session_file.c](https://github.com/sigrokproject/libsigrok/blob/0bc2487/src/session_file.c), [srzip](https://github.com/sigrokproject/libsigrok/blob/0bc2487/src/output/srzip.c), [CSV](https://github.com/sigrokproject/libsigrok/blob/0bc2487/src/output/csv.c), [driver FX2](https://github.com/sigrokproject/libsigrok/blob/0bc2487/src/hardware/fx2lafw/api.c).
- [fx2lafw](https://github.com/sigrokproject/sigrok-firmware-fx2lafw/blob/0f2d324/README), [PulseView](https://github.com/sigrokproject/pulseview/blob/af02198/README), [sigrok-cli](https://github.com/sigrokproject/sigrok-cli/blob/f44dd91/README), [libsigrokdecode](https://github.com/sigrokproject/libsigrokdecode/blob/71f4514/README).
- [WebUSB WICG](https://github.com/WICG/webusb/blob/e219583/index.bs), [Web Serial WICG](https://github.com/WICG/serial/blob/76f68ad/index.bs), [sigrok-dumps](https://github.com/sigrokproject/sigrok-dumps/tree/0ad1347).
- Không truy cập được trực tiếp [trang linh kiện Infineon](https://www.infineon.com/part/CY7C68013A-56LTXC), wiki sigrok và các trang hướng dẫn Chrome do proxy từ chối. Chưa xác minh phiên bản datasheet, thông số chân và driver cụ thể.
