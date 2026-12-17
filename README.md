# web — XAX Electronics Lab

Phòng thí nghiệm điện tử M01 chạy trong trình duyệt. React, TypeScript, Vite, Tailwind CSS, Motion, Canvas 2D và IndexedDB. Không cần API hay tài khoản.

## Chạy cục bộ

Dùng Node.js 24 và npm. Từ thư mục gốc của kho, chạy

```sh
npm ci
npm run dev
```

Mở địa chỉ Vite in ra. Ứng dụng mở ở Máy hiện sóng. Chọn Tổng quan hoặc dùng Ctrl/Cmd + K để tìm công cụ. Dùng ↑, ↓ và Enter để chọn kết quả.

## Kiểm tra và chạy bản production

```sh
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

Bộ kiểm tra tự build, phục vụ bản dựng dưới `/web/` trên cổng 4183 và tạo ngữ cảnh trình duyệt riêng. Biến tùy chọn `SCREENSHOTS` chọn nơi ghi ảnh PNG. Các bài kiểm tra gồm thao tác đo, tính toán, giải mã, kho, BOM, IndexedDB, tải lại offline và kiểm tra tràn trang trên 6 độ rộng.

## Sử dụng

- **Máy tính điện tử** đọc mã màu 4–6 vòng, giải định luật Ohm, chia áp không tải, ghép nhiều điện trở hoặc tụ điện, tính điện trở LED và tần số cắt RC. Chọn đơn vị của giá trị nhập. Các công thức dùng độ lớn dương.
- **Máy hiện sóng** có hai kênh độc lập. Chọn nhãn CH1/CH2 để đặt thông số, công tắc để bật/tắt đường sóng. Nhấn Enter hoặc rời ô để áp dụng giá trị. PWM điều chỉnh được duty cycle. Kéo hai điểm A và B khi bật Con trỏ. Điện áp theo thang kênh đã chọn. Máy ảnh lưu đồ thị PNG.
- **Phân tích logic** nhận 1–32 byte HEX cách nhau bằng khoảng trắng. Chọn cạnh và kênh trigger để tới cạnh đầu tiên. Nhấn một byte đã giải mã để phóng to, kéo để dịch trục thời gian. CSV chứa toàn bộ mẫu trên tám kênh. M01 hỗ trợ UART 115200 8N1, SPI 1 MHz mode 0 MOSI MSB trước và I²C 100 kHz địa chỉ 7 bit. Byte đầu I²C gồm địa chỉ và bit R/W. Những kênh còn lại là xung tham chiếu.
- **Kho linh kiện** cảnh báo khi còn tối đa 5 đơn vị. CSV UTF-8 dùng dấu phẩy, dòng đầu là `Mã,Tên,Số lượng,Đơn giá,Vị trí`. Mã phải duy nhất, số lượng là số nguyên không âm và đơn giá dùng đồng Việt Nam. Dòng sai hoặc trùng mã sẽ hủy toàn bộ lần nhập. Có thể xuất mẫu từ kho trống.
- **Dự án & BOM** liên kết các dòng kho với số lượng cần dùng. Chi phí cập nhật theo giá hiện tại. BOM không tự trừ tồn kho. Gỡ dòng khỏi BOM trước khi xóa linh kiện. CSV BOM là báo cáo chi phí, không chứa bản sao toàn bộ dự án.

## Ngoại tuyến và phạm vi dữ liệu

Mở bản production qua HTTPS hoặc localhost khi có mạng lần đầu để service worker lưu ứng dụng. Sau khi tải xong, có thể cài PWA bằng trình duyệt hỗ trợ hoặc mở lại cùng địa chỉ khi mất mạng. Bản dev không đăng ký service worker.

IndexedDB giữ kho, dự án, yêu thích và tùy chọn giao diện trong cùng hồ sơ trình duyệt và cùng origin. Không đồng bộ giữa thiết bị. Dùng một tab khi sửa kho hoặc BOM và xuất CSV trước khi xóa dữ liệu trang. Các thiết lập đo là tạm thời.

Tất cả tín hiệu M01 đều mô phỏng. Máy hiện sóng hiển thị chuyển động chậm. Vpp và Vrms là giá trị lý thuyết trên một chu kỳ đầy đủ, gồm độ lệch DC. Khi chu kỳ hẹp hơn hai điểm ảnh, đồ thị tô dải biên độ. Hãy giảm Time/div để xem chi tiết. Chưa có trình điều khiển Web Serial hay WebUSB.

## GitHub Pages

Workflow `.github/workflows/pages.yml` chỉ chạy thủ công. Khi muốn triển khai, chọn GitHub Actions trong Settings → Pages, sau đó chạy **XAX Lab Pages** trong Actions với nhánh `main`. Workflow chạy lint, test và build trước khi triển khai. Đường dẫn tài nguyên tương đối và điều hướng hash hỗ trợ trang dự án dưới `/web/`.

Xem thêm [kiến trúc](ARCHITECTURE.md) và [lộ trình](ROADMAP.md).
