# web — XAX Electronics Lab

Phòng thí nghiệm điện tử M02 chạy trong trình duyệt. React, TypeScript, Vite, Tailwind CSS, Motion, Canvas 2D và IndexedDB. Không cần API hay tài khoản.

## Chạy cục bộ

Dùng Node.js 24 và npm. Từ thư mục gốc của kho, chạy

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite in ra. Ứng dụng mở ở Máy hiện sóng. Chọn Tổng quan hoặc dùng Ctrl/Cmd + K để tìm công cụ. Dùng ↑, ↓ và Enter để chọn kết quả.

## Kiểm tra và chạy bản production

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run preview
```

Build kiểm tra TypeScript trước khi Vite tạo thư mục `dist/`. Để chạy kiểm tra trình duyệt, cài Chromium của Playwright một lần rồi chạy

```sh
npx playwright install chromium
npm run test:browser
```

Nếu đã có Chromium hệ thống, có thể bỏ qua bước tải trình duyệt và chạy như sau trên Linux

```sh
CHROMIUM_PATH=/usr/bin/chromium SCREENSHOTS=playwright-report npm run test:browser
```

Bộ kiểm tra tự build, phục vụ bản dựng dưới `/web/` trên các cổng 4183 và 4187 và tạo ngữ cảnh trình duyệt riêng. Biến tùy chọn `SCREENSHOTS` chọn nơi ghi ảnh PNG. Các bài kiểm tra gồm thao tác đo, tính toán, giải mã, kho, BOM, IndexedDB, tải lại offline và kiểm tra tràn trang ở 6 kích thước cho M01 và 8 kích thước với 2 giao diện cho Logic Analyzer.

Chạy `npm run benchmark` để ghi lại 42 phép đo trong `docs/m02/benchmark.csv`. Xem [cách chạy với dữ liệu sigrok độc lập](docs/m02/TEST_REPORT.md), [kết quả đo hiệu năng](docs/m02/BENCHMARKS.md) và [giới hạn](docs/m02/KNOWN_LIMITATIONS.md).

## Sử dụng

- **Máy tính điện tử** đọc mã màu 4–6 vòng, giải định luật Ohm, chia áp không tải, ghép nhiều điện trở hoặc tụ điện, tính điện trở LED và tần số cắt RC. Chọn đơn vị của giá trị nhập. Các công thức dùng độ lớn dương.
- **Máy hiện sóng** có hai kênh độc lập. Chọn nhãn CH1/CH2 để đặt thông số, công tắc để bật/tắt đường sóng. Nhấn Enter hoặc rời ô để áp dụng giá trị. PWM điều chỉnh được duty cycle. Kéo hai điểm A và B khi bật Con trỏ. Điện áp theo thang kênh đã chọn. Máy ảnh lưu đồ thị PNG.
- **Phân tích logic** hỗ trợ 8 kênh, con trỏ A/B, bám cạnh, trigger phần mềm, phép đo, UART hai chiều, SPI mode 0–3 và I²C 7 bit. Thử tín hiệu mô phỏng hoặc nhập CSV, RAW/BIN, sigrok .sr, VCD, XAX và JSON. Chọn một dòng để phóng tới frame. Dùng Phiên đo để lưu và mở lại. Xem [bắt đầu](docs/user/QUICK_START.md), [cách đo](docs/user/LOGIC_ANALYZER.md), [nhập PulseView](docs/user/IMPORT_PULSEVIEW.md) và [xử lý sự cố](docs/user/TROUBLESHOOTING.md).
- **Kho linh kiện** cảnh báo khi còn tối đa 5 đơn vị. CSV UTF-8 dùng dấu phẩy, dòng đầu là `Mã,Tên,Số lượng,Đơn giá,Vị trí`. Mã phải duy nhất, số lượng là số nguyên không âm và đơn giá dùng đồng Việt Nam. Dòng sai hoặc trùng mã sẽ hủy toàn bộ lần nhập. Có thể xuất mẫu từ kho trống.
- **Dự án & BOM** liên kết các dòng kho với số lượng cần dùng. Chi phí cập nhật theo giá hiện tại. BOM không tự trừ tồn kho. Gỡ dòng khỏi BOM trước khi xóa linh kiện. CSV BOM là báo cáo chi phí, không chứa bản sao toàn bộ dự án.

## Ngoại tuyến và phạm vi dữ liệu

Mở bản production qua HTTPS hoặc localhost khi có mạng lần đầu để service worker lưu ứng dụng. Sau khi tải xong, có thể cài PWA bằng trình duyệt hỗ trợ hoặc mở lại cùng địa chỉ khi mất mạng. Bản dev không đăng ký service worker.

IndexedDB giữ kho, dự án, yêu thích và tùy chọn giao diện trong cùng hồ sơ trình duyệt và cùng origin. Không đồng bộ giữa thiết bị. Dùng một tab khi sửa kho hoặc BOM và xuất CSV trước khi xóa dữ liệu trang. Lưu phiên logic trước khi chuyển trang và xuất .xax để sao lưu. Cấu hình máy hiện sóng chỉ giữ trong lần mở công cụ.

Máy hiện sóng dùng tín hiệu mô phỏng và hiển thị chuyển động chậm. Vpp và Vrms là giá trị lý thuyết trên một chu kỳ đầy đủ, gồm độ lệch DC. Khi chu kỳ hẹp hơn hai điểm ảnh, đồ thị tô dải biên độ. Hãy giảm Time/div để xem chi tiết.

Trong Phân tích logic, **Thiết bị** chỉ yêu cầu quyền khi bạn chọn. [Web Serial](docs/hardware/WEB_SERIAL.md) hỗ trợ terminal và gói [XAX v1](docs/protocols/XAX_SERIAL_CAPTURE_V1.md) từ thiết bị tương thích trên HTTPS hoặc localhost. [WebUSB](docs/hardware/WEBUSB.md) chỉ đọc thông tin nhận diện. Chưa xác minh ESP32 hoặc máy phân tích USB thật. Xem [tương thích phần cứng](docs/hardware/LOGIC_ANALYZER_COMPATIBILITY.md) và [kế hoạch thử thiết bị](docs/hardware/HARDWARE_TEST_PLAN.md).

## GitHub Pages

Workflow `.github/workflows/pages.yml` chỉ chạy thủ công. Khi muốn triển khai, chọn GitHub Actions trong Settings → Pages, sau đó chạy **XAX Lab Pages** trong Actions với nhánh `main`. Workflow chạy lint, test và build trước khi triển khai. Đường dẫn tài nguyên tương đối và điều hướng hash hỗ trợ trang dự án dưới `/web/`.

Xem thêm [kiến trúc](ARCHITECTURE.md) và [lộ trình](ROADMAP.md).
