# Đo hiệu năng Logic Analyzer

Ngày 18/12/2026 theo đồng hồ môi trường. Debian 13 Linux, hạn mức 4 CPU và 32 GiB RAM, Node.js 24.22.3, Playwright 1.66, Chromium headless 156.0.8078.79. Từ thư mục gốc sau npm ci, chạy lệnh sau với Chromium hệ thống hoặc bỏ biến môi trường nếu đã cài Chromium bằng Playwright.

```sh
CHROMIUM_PATH=/usr/bin/chromium npm run benchmark
```

Script dùng Vite cục bộ cổng 4195 và các hàm của ứng dụng. Sau một lượt làm nóng UART 10.000 mẫu, mỗi cặp kích thước và loại tín hiệu chạy ba lần. [CSV chi tiết](benchmark.csv) lưu trung vị riêng của từng cột đo bằng performance.now(). Số 0 có thể do độ phân giải đồng hồ. Bảng dưới là khoảng nhỏ nhất đến lớn nhất của sáu trung vị, theo ms trừ hai cột kích thước. Một mẫu bằng một byte.

| Mẫu | MiB thô | Tạo | Nhập BIN | Chỉ mục | 100 lần tìm cạnh | Giải mã | Vẽ | Zoom | Pan | Xuất BIN | Heap MiB |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 10.000 | 0,010 | 0–0,6 | 0,5–0,6 | 0–0,1 | 0–0,2 | 0–0,8 | 8,5–19,4 | 0,8–10,9 | 0,5–11 | 3,5–6,6 | 14,63–17,072 |
| 100.000 | 0,095 | 0,1–0,6 | 0,8–2,1 | 0,2–0,3 | 0–0,2 | 0–1,5 | 2,2–19,3 | 0,4–10,3 | 0,4–9,4 | 4,3–6,9 | 15,959–20,327 |
| 1.000.000 | 0,954 | 0,2–1,9 | 2,2–4,4 | 1,9–2 | 0,2–1,1 | 0,1–8,6 | 5,1–11,9 | 1–10 | 1–9,9 | 6,4–8 | 19,227–27,244 |
| 5.000.000 | 4,768 | 1,1–9,5 | 6,6–28,2 | 9,4–9,7 | 0,4–1,5 | 0,6–34,1 | 9,4–13,4 | 2,5–10,5 | 2,5–10,4 | 9,4–34,5 | 31,462–48,945 |
| 10.000.000 | 9,537 | 2,3–16,1 | 13,1–22,2 | 18,6–19,2 | 0,5–3,9 | 1,2–68,6 | 7,4–16,3 | 4,1–10,3 | 3,9–10,1 | 14,8–22,8 | 42,191–82,648 |
| 24.000.000 | 22,888 | 4,7–35,1 | 26,7–46,1 | 44,8–46,5 | 1,5–2,7 | 3,4–157,5 | 7,4–14,4 | 4–9,5 | 3,9–9 | 30,7–67,9 | 60,018–139,131 |
| 32.000.000 | 30,518 | 8,3–46,9 | 36,2–52,7 | 59,9–61,6 | 1,8–3,1 | 6,3–217,2 | 8,1–14,7 | 4,2–11,5 | 4–13,1 | 37–58,1 | 75,646–109,288 |

## Phương pháp và giới hạn

- Tín hiệu thưa có xung một mẫu cách nhau 997 mẫu. Tín hiệu dày là bộ đếm 8 bit. Ba dạng tiếp theo là 0/255 xen kẽ, dữ liệu ngẫu nhiên với seed 1 và UART lặp byte 0x55. SPI truyền liên tiếp không dùng CS. Cả sáu dùng tốc độ mẫu danh nghĩa 24 MS/s. UART đặt 3 Mbaud cho mẫu 0x55, 115200 cho bốn dạng phi giao thức.
- Nhập và xuất nhị phân đo thao tác Blob và arrayBuffer trong bộ nhớ. Nhập gồm kiểm tra RAW. Không tính ổ đĩa, hộp chọn, tải xuống, truyền USB, worker hoặc lưu IndexedDB. Thử nghiệm trình duyệt riêng mở tệp 24 triệu mẫu qua worker.
- Đo vẽ Canvas 1100 × 431 với 8 kênh và đọc lại một pixel sau mỗi lượt. Toàn cảnh dùng cả bản ghi. Zoom vẽ 10% từ giữa bản ghi, pan dịch sang mốc 65%. Đây là thời gian vẽ lại, chưa bao gồm xử lý sự kiện, React hay trình bày khung hình lên màn hình.
- Heap là usedJSHeapSize ở cuối lượt chạy với --enable-precise-memory-info. GC và dữ liệu lượt trước ảnh hưởng kết quả. Số này không đại diện bộ nhớ đỉnh, toàn bộ ArrayBuffer, worker, GPU hay RSS.
- Ở 24 triệu mẫu, xung thưa cần 157,5 ms khi thử giải mã UART. Với UART và SPI liên tục, bộ giải mã chạm trần 50.000 mục. Cột records cho biết số trả về. Các số đo đó chỉ bao gồm phần được xử lý tới giới hạn. Chưa tính phép đo toàn bản ghi, tìm trigger hay ước lượng baud. Các lần quét này và sao chép mẫu khi mở vẫn có thể gây chờ trên thiết bị yếu.
- Mốc 32 triệu mẫu đã chạy đủ 6 dạng. Dữ liệu được tạo trong bộ nhớ. Không suy ra tốc độ thu phần cứng, FPS hoặc thời gian chịu tải liên tục từ thử nghiệm này.
