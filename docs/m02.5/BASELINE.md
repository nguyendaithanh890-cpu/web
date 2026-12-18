# M02.5 · Mốc đối chiếu trước thay đổi

Ngày 18/12/2026. PR #1 đang mở. origin/main ở de2e7bc, nhánh feature/m02-capture và HEAD của PR cùng ở de8a6b6. Tạo feature/m02.5-engineering-overhaul từ de8a6b6, lưu bản đối chứng bằng git archive, dùng chung lockfile. Không có thay đổi cục bộ hoặc AGENTS.md.

## Kiểm kê

91 tệp do Git quản lý, đã kiểm kê đường dẫn, loại và độ dài. Tính dòng vật lý kể cả dòng trống, test và cấu hình, không tính tài liệu, JSON, khóa gói, dữ liệu, ảnh hay dist.

| TSX | TS | CSS | MJS | JS | HTML | YAML | Tổng |
|---:|---:|---:|---:|---:|---:|---:|---:|
|4051|2685|1680|696|8|14|38|9172|

- Đọc [kiến trúc](../../ARCHITECTURE.md), [lộ trình](../../ROADMAP.md), [số đo](../m02/BENCHMARKS.md), [test](../m02/TEST_REPORT.md), [giới hạn](../m02/KNOWN_LIMITATIONS.md) M02. Không có trang Settings riêng, cấu hình nằm ở từng công cụ. Không có sigrok-cli trên PATH. Đối chiếu bằng tệp sigrok đã lưu riêng.
- Quét đồ thị import tĩnh, import() với tên hằng và đếm theo hậu tố trên git ls-files. Không phát hiện vòng nội bộ. Tất cả 9 dependency runtime có tham chiếu. Entry main và hai worker có điểm nạp riêng. src/sources.ts chỉ khai báo kiểu không được dùng. Không có unused import theo tsc strict. PapaParse được kéo vào đường tải đầu qua inventory/data và newId. Không có dấu hiệu cần thêm thư viện.
- Inventory 499 dòng, Panels 473, Devices 417, Scope 378. ESLint với complexity > 22 báo 12 hàm, cao nhất csv 45, sr 39, draw 35. Logic và Scope lặp các thao tác panel, màu kênh và kiểm tra kích thước. Ưu tiên sửa rủi ro dữ liệu trước khi tách UI.
- Typecheck, lint, Vitest 81/81 với SIGROK_FIXTURES và build đạt. M01 Playwright lần đầu timeout chờ số thiếu trong BOM. Chạy lại bản đối chứng có chờ dialog đóng hẳn trước khi nhập, giữ nguyên assertion. JS chính 398,85 kB, gzip 135,26 kB. Logic 59,59 kB, gzip 22,02 kB. Worker 26,87 và 32,35 kB. PWA 31 mục, 953,27 KiB.

## Giả thuyết cần kiểm định

Lưu xax-v1 theo toàn bộ snapshot có thể ghi đè tab khác. Cấu hình phiên chưa kiểm tra kiểu bộ đệm và miền giá trị. Route đổi key làm mất state công cụ. Decoder SPI có thể nhầm chạm giới hạn với CS chưa nhả. Nhập CSV tự đổi tiêu đề khi xuất lại. Decoder và trigger quét lại khi đổi kênh đo. Canvas thu nhỏ vẽ lại khi chỉ đổi con trỏ. Phép nghịch đảo cực nhỏ, chia áp cực lớn và RMS PWM gần biên cần oracle độc lập. Nhật ký lỗi xác nhận và bằng chứng sửa nằm ở BUG_TRACKER.md.
