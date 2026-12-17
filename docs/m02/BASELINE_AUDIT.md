# Kiểm tra trước M02

Kho nguyendaithanh890-cpu/web sạch trên work ở de2e7bc, trùng origin/main, chưa có feature/m02-capture. Không có AGENTS.md. Đã đọc README, ROADMAP, ARCHITECTURE, các module và kiểm thử. TypeScript strict, Vite 7 base tương đối, PWA Workbox autoUpdate và workflow Pages thủ công. Không thay cấu hình triển khai.

Node 24.22.3, npm ci theo lockfile v3 thành công (497 gói, cảnh báo deprecation glob và ESLint 9). tsc --noEmit, lint, 19/19 Vitest, build và Playwright Chromium 156 đều đạt, kể cả offline dưới /web/. JS chính 404,79 kB trước gzip. Không ghi nhận lỗi chặn M01.

- P0 nếu áp dụng cho tín hiệu thật — UART cố định 8 mẫu/bit, SPI một mode, nguồn duy nhất là bộ phát demo.
- P1 — SVG và CSV dùng mảng theo từng mẫu, chưa có nhập capture hay phiên đo. Kho tìm và lọc được nhưng chưa có điều khiển sắp xếp.
- P2 — thiếu điều hướng bản ghi dài và đo thời gian số.
- P3 — so sánh đa phiên và plugin.
