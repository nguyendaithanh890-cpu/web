# Kết quả kiểm thử M02.5

Đối chứng là de8a6b6. Mã ứng dụng và bộ thử cuối ở 018a496. Chạy trên Debian 13, Node 24.22.3, Playwright 1.66.0 và Chromium 156.0.8078.79 headless. Hồ sơ và cơ sở dữ liệu tạo riêng cho kiểm thử. Không có thiết bị vật lý.

## Kiểm tra tự động

| Phép kiểm tra | Kết quả cục bộ | Bằng chứng tái hiện |
|---|---|---|
|TypeScript strict, ESLint src|Đạt cả hai bản|npm run typecheck và npm run lint|
|Vitest|M02 đạt 81/81. M02.5 đạt 105/105 trong 11 tệp, gồm 104 bài nội bộ và một bài đọc ba tệp .sr|npm test kèm SIGROK_FIXTURES|
|Ma trận và ngẫu nhiên|3.040 byte UART khớp, một cấu hình dưới ngưỡng được từ chối, 4.000 trường hợp có seed|[Chi tiết decoder](DECODER_ACCURACY.md)|
|Production và precache|Vite build thành công, 34 mục trong cache M02.5|npm run build, [kiểm kê](AUDIT_REPORT.md)|
|Thao tác M01|Đạt 42 tổ hợp route và kích thước, kiểm tra nút, phím tắt, PNG và CSV|[browser.mjs](../../tests/browser.mjs)|
|Logic M02|Đạt 16 bố cục theo 8 kích thước và 2 chế độ, 24 triệu mẫu qua worker, offline, Serial giả lập|[m02.mjs](../../tests/m02.mjs)|
|Trạng thái, lỗi và nâng cấp|Đạt thử hai bản production riêng và hai tab cùng origin, lỗi quota, abort, lưu trữ bị chặn, ký pháp dấu phẩy, chạm|[reliability.mjs](../../tests/reliability.mjs)|
|Độ ổn định|4 chu kỳ mỗi bản, không lỗi console/pageerror trong phiên M02.5 và 0 dedicated worker sau mỗi lần rời Logic|[stability.mjs](../../tests/stability.mjs) và [mẫu](stability.json)|

Ở lần chạy đối chứng, một lần nhập số lượng BOM bị timeout khi dialog chưa đóng và một lần chụp ảnh 1366 sáng hết thời gian dưới tải. Đã chờ dialog thực sự đóng và tăng thời gian chờ thao tác Playwright M02 từ 6 lên 15 giây. Giữ các điều kiện kiểm tra số lượng và kết quả. Đã sửa riêng việc giao diện báo sẵn sàng quá sớm khi nạp bản ghi. Các lỗi tái hiện và test liên quan nằm trong [sổ lỗi](BUG_TRACKER.md).

## Các mốc đối chiếu độc lập

- [Máy tính](../../src/calculator/math.test.ts) kiểm tra vòng màu, các biến của V = IR, 12 V qua 2 kΩ và 1 kΩ cho 4 V, điện trở và tụ theo hai cách ghép, LED 5 V, 2 V, 20 mA cần 150 Ω, RC 1 kΩ và 1 µF cho khoảng 159,155 Hz. Kiểm tra hệ số SI từ pF đến F, µA đến A, mV đến kV, Ω đến MΩ, Hz đến MHz, mW và W. Có giá trị biên, chuỗi rỗng, số mũ, dấu phẩy, mẫu số 0 và trường hợp vật lý không hợp lệ.
- [Máy hiện sóng](../../src/scope/signal.test.ts) lấy 10.000 mẫu giữa khoảng cho mỗi dạng sóng, so sánh RMS và Vpp lý thuyết. Kiểm tra các pha ¼ chu kỳ, cả thời gian âm, biên độ 0, 1 Hz và 10 kHz. Với PWM mức −4 và −10 V, tính độc lập bình phương trung bình theo xác suất từng mức ở tám duty từ 0 đến 100%. Thanh chỉnh của ứng dụng giới hạn 1–99%. Chưa đo pha hay RMS từ phần cứng.
- Thử import lỗi, hủy và chọn lại khi worker đang chạy. RAW 24 triệu mẫu có xung đơn tại mẫu 6.000.000. Kiểm tra bám cạnh từ vị trí 100. Đọc lại phiên, so sánh kho và BOM sau khi thay service worker. Kiểm tra dấu hiệu thiết bị không được hỗ trợ và stream Serial mô phỏng gửi gói bị chia nhỏ, không phát lệnh tự động.
- Đặt 11 kích thước 320×568, 360×800, 390×844, 412×915, 430×932, 768×1024, 1024×768, 1366×768, 1440×900, 1920×1080 và 2560×1440 rồi hoán đổi hai chiều, tổng 22 lượt ở Logic. Có cặp kích thước lặp. Đo tràn trang và xem [ảnh sau kiểm tra](UI_REVIEW.md). Bảng dữ liệu được phép cuộn trong vùng riêng.

## Chạy lại

Dùng Node 24 và npm ci, sau đó npx playwright install chromium nếu chưa có trình duyệt. Để chạy đủ như bản kiểm định, đặt SIGROK_FIXTURES theo [nguồn và SHA-256 đã đối chiếu](../m02/TEST_REPORT.md). Không có thư mục này thì một bài Vitest và bước mở SPI .sr trong trình duyệt được bỏ qua. Các tệp .sr không được đưa vào Git.

```sh
npm run typecheck
npm run lint
npm test
npm run test:browser
npm run test:stability
```

Lệnh test:browser build trước khi phục vụ dưới /web/. SCREENSHOTS chỉ thư mục PNG. CHROMIUM_PATH chỉ đường dẫn Chromium hệ thống nếu dùng. Đặt OLD_DIST thành đường dẫn tuyệt đối tới dist của de8a6b6 để chạy cả nâng cấp thật. Nếu bỏ trống chỉ kiểm tra một bản và vòng đời service worker qua nội dung thay đổi trong m02.mjs.

```sh
reference=$(mktemp -d)
git archive de8a6b6 | tar -x -C "$reference"
(cd "$reference" && npm ci && npm run build)
OLD_DIST="$reference/dist" SCREENSHOTS=playwright-report npm run test:browser
```

Workflow [XAX quality](../../.github/workflows/quality.yml) dùng npm ci, typecheck, lint, Vitest, cài Chromium và test:browser gồm build. Chạy trên PR vào main hoặc feature/m02-capture và có thể gọi thủ công. Không cần secret. Không chạy profile, bài độ ổn định dài hay tải dữ liệu bên ngoài trong CI. Kết quả cục bộ độc lập với trạng thái của GitHub Actions.
