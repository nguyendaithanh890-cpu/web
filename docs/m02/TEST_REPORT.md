# Báo cáo kiểm thử M02

Ngày 18/12/2026 theo đồng hồ môi trường, Node 24.22.3, Debian 13, Playwright 1.66 và Chromium 156.0.8078.79 headless. Đã chạy từ nhánh feature/m02-capture với SIGROK_FIXTURES trỏ tới ba tệp bên dưới, trong hồ sơ trình duyệt riêng.

| Kiểm tra | Kết quả |
|---|---|
| npm run typecheck và npm run lint | Đạt, TypeScript strict và ESLint trên src |
| npm test | 10 tệp, 81 đạt, 0 lỗi, 0 bỏ qua. Gồm 80 bài nội bộ và 1 bài tích hợp đọc ba tệp độc lập |
| npm run build | Đạt. JS chính 398,85 kB (135,26 kB gzip), Logic tải riêng 59,59 kB (22,02 kB gzip), worker phân tích 26,87 kB, worker nhập 32,35 kB |
| npm run test:browser | 2/2 script đạt trên bản production dưới /web/. Workbox lưu 31 mục, 953,27 KiB. Không ghi nhận lỗi console trong kiểm tra |
| npm run benchmark | Đủ 42 tổ hợp, xem [kết quả](BENCHMARKS.md) |

## Tái hiện đối chiếu độc lập

Sau [cài đặt](../../README.md), có thể chạy cục bộ không có tệp bên ngoài. Khi đó Vitest bỏ qua một bài và Playwright bỏ qua bước nhập SPI .sr. Để chạy đầy đủ, lấy ba tệp từ [sigrok-dumps](https://github.com/sigrokproject/sigrok-dumps/tree/0ad13477abc959d37fc9a5acbd23901c371c9c76) bên ngoài kho dự án.

```sh
export SIGROK_FIXTURES="$(mktemp -d)"
base=https://raw.githubusercontent.com/sigrokproject/sigrok-dumps/0ad13477abc959d37fc9a5acbd23901c371c9c76
curl -fLsS "$base/uart/counter/uart_count_19200_8n1.sr" -o "$SIGROK_FIXTURES/uart.sr"
curl -fLsS "$base/spi/allmodes/spi_0x35_cpol0_cpha0_trigger_clk_falling_ok.sr" -o "$SIGROK_FIXTURES/spi.sr"
curl -fLsS "$base/i2c/a2_dummy_write/a2_dummy_write.sr" -o "$SIGROK_FIXTURES/i2c.sr"
sha256sum "$SIGROK_FIXTURES"/*.sr
npm run typecheck
npm run lint
npm test
SCREENSHOTS=playwright-report npm run test:browser
```

| Tệp | SHA-256 | Đối chiếu |
|---|---|---|
| uart.sr | eed35af5db85e1667818423d42c7bbac9bdd606166cb348eb926ba496c56d9e3 | v2, 500 kHz, unitsize 2. Chọn probe 1,2,3. TX 19200 8N1 đếm từ 128 và quay vòng, đủ 256 giá trị, không lỗi frame |
| spi.sr | f1e084cd952cbd24c15bfb00e3298cda258396d4e247df33eed4a491af5061de | v2, 16 MHz, MOSI/MISO/CLK/CS ở CH2/3/4/5. Cảnh báo CS ở đoạn đầu, word đầy đủ kế tiếp là 0x35 |
| i2c.sr | 78b6d13fa6e7a80f6b2ea11c0276c8e94768076ef3014703dcb40ea030864c2d | v1, 1 MHz, SCL CH0, SDA CH1. START, 0xA2 tương ứng địa chỉ 0x51 ghi có ACK, tiếp đến 0x55 và 0x66 |

## Phạm vi

- Vitest kiểm tra công thức và sóng M01, UART phân số, đảo mức, lỗi và ước lượng baud, SPI 4 mode, I²C, trigger và vòng đệm qua ranh giới khối, phép đo, chỉ mục cạnh, nhập sai định dạng, CRC và lưu phiên. Kiểm tra transport dùng đối tượng thử, có ngắt luồng, lặp kết nối và gói hỏng.
- tests/browser.mjs kiểm tra máy hiện sóng, thang đo, con trỏ, PNG, calculator, dữ liệu không hợp lệ, điều hướng, phím tắt, yêu thích, trigger và CSV, kho, BOM, tham chiếu và lưu cục bộ. Kiểm tra 42 cặp màn hình và kích thước.
- tests/m02.mjs kiểm tra chọn baud và kênh, giải mã 3 giao thức, phóng tới frame, dịch trục, A/B, phép đo, tìm kiếm, tệp hỏng, hủy, đổi tệp, CSV, BIN, .sr, lưu, nhân bản, xóa và mở lại phiên. Tệp RAW 24 triệu mẫu có xung một mẫu tại vị trí 6.000.000, con trỏ từ 100 bám đúng cạnh. WebUSB bị vô hiệu hóa để thử cảnh báo. Web Serial dùng stream tổng hợp, không tự ghi, đọc gói phân mảnh và đóng cổng.
- Service worker production nhận bản có thay đổi chú thích trong máy chủ kiểm thử. Đã thấy controller thay đổi và dữ liệu xax-v1 cũ giữ nguyên. Đây là thử vòng đời cập nhật cùng bộ tài nguyên, chưa thử di trú giữa hai bản phát hành thực tế. Đã ngắt mạng, tải lại, nhập tệp, chạy phân tích và kiểm tra không còn dedicated worker sau khi rời màn hình.
- Đã kiểm tra tràn ngang với giao diện tối và sáng ở 360×800, 390×844, 430×932, 768×1024, 1366×768, 1440×900, 1920×1080 và 844×390. Đã mở bảng đo ở 390 px. Ảnh chụp là dữ liệu thử trong Chromium, chưa có kiểm tra trên điện thoại thật, trình duyệt khác, thử tải dài hạn hay thiết bị điện tử vật lý.
