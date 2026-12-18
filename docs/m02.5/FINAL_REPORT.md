# M02.5 · Báo cáo kỹ thuật XAX Electronics Lab

[PR #2](https://github.com/nguyendaithanh890-cpu/web/pull/2) từ feature/m02.5-engineering-overhaul vào feature/m02-capture. PR #1 vẫn mở khi chọn mốc de8a6b6ed302697338dc2fd5e1f98c55cc291988. Commit của mã ứng dụng, kiểm thử và CI đã kiểm định là [018a4962d21f23ae7fa855f6f4cd17de81c9d855](https://github.com/nguyendaithanh890-cpu/web/commit/018a4962d21f23ae7fa855f6f4cd17de81c9d855). Các commit sau đó cập nhật tài liệu và kết quả đo. Không merge, không triển khai production.

Đã kiểm kê 91 tệp gốc và 113 tệp ở lần rà soát cuối bằng git ls-files. Đếm dòng vật lý kể cả dòng trống, kiểm thử và cấu hình mã nguồn. Không tính JSON, Markdown, CSV, tài nguyên, dependency hay dist. [Sổ lỗi](BUG_TRACKER.md) ghi 18 nhóm lỗi đã xác nhận, 18 đã sửa, 0 còn mở trong phạm vi kiểm tra. Trong đó có một lỗi biểu tượng xuất hiện khi làm M02.5. Không dùng con số này làm bảo đảm không còn lỗi khác.

## Đối chiếu

Difference là After trừ Before, cùng đơn vị với đại lượng ở cột đầu. N/A cho trường hợp chưa đo hoặc không có mẫu so sánh tương ứng. Thời gian từng công đoạn là trung vị ba lần chạy. Các số đo độc lập không cộng thành thời gian mở ứng dụng.

| Metric | Before | After | Difference | Evidence |
|---|---:|---:|---:|---|
|Tệp quản lý bằng Git|91|113|+22|git ls-files|
|Dòng mã|9.172|11.242|+2.070|[Kiểm kê](BASELINE.md) và bảng bên dưới|
|Vitest gồm kiểm tra tệp ngoài|81|105|+24|[Kiểm thử](TEST_REPORT.md)|
|Ca có seed trong bộ M02.5|N/A|4.000|N/A|[Decoder](DECODER_ACCURACY.md)|
|Byte UART đúng trong ma trận hợp lệ|N/A|3.040/3.040|N/A|[Ma trận](DECODER_ACCURACY.md)|
|JS entry, kB|398,85|369,79|−29,06|[Build](AUDIT_REPORT.md)|
|JS entry gzip, kB|135,26|125,36|−9,90|[Build](AUDIT_REPORT.md)|
|Gói Logic gzip, kB|22,02|23,16|+1,14|[Build](AUDIT_REPORT.md)|
|Worker phân tích, kB|26,87|8,74|−18,13|[Build](AUDIT_REPORT.md)|
|Precache, KiB|953,27|952,01|−1,26|[Build](AUDIT_REPORT.md)|
|Đọc BIN 24 triệu mẫu, ms|205,5|290,1|+84,6|[Số đo](summary.csv)|
|Chỉ mục cạnh 24 triệu mẫu, ms|111,2|30,3|-80,9|[Số đo](summary.csv)|
|UART 24 triệu mẫu, ms|157,6|99,4|-58,2|[Số đo](summary.csv)|
|Tìm cạnh lên 24 triệu mẫu, ms|276,5|179,6|-96,9|[Số đo](summary.csv)|
|Đo CH0 24 triệu mẫu, ms|89,3|77,9|-11,4|[Số đo](summary.csv)|
|Vẽ toàn cảnh 24 triệu mẫu, ms|41|7,5|-33,5|[Số đo](summary.csv)|
|Vẽ khi zoom 24 triệu mẫu, ms|19,9|3,6|-16,3|[Số đo](summary.csv)|
|Vẽ khi pan 24 triệu mẫu, ms|23,4|5,6|-17,8|[Số đo](summary.csv)|
|Xuất BIN 24 triệu mẫu, ms|263|295,5|+32,5|[Số đo](summary.csv)|
|Sao chép 24 triệu mẫu, ms|26,1|23|-3,1|[Số đo](summary.csv)|
|Chuyển buffer và nhận phản hồi 24 triệu mẫu, ms|10,4|8|-2,4|[Số đo](summary.csv)|
|Heap 24 triệu mẫu, MiB|83,55|83,75|+0,2|[Số đo](summary.csv)|
|Heap 100 triệu mẫu, MiB|207,65|207,88|+0,23|[Số đo](summary.csv)|
|Vẽ 100 triệu mẫu, ms|52,2|9,3|-42,9|[Số đo](summary.csv)|
|Khoảng khung hình trung vị, ms|39,15|17,30|−21,85|[120 khoảng](stability.json)|
|Khoảng khung hình P95, ms|79,7|27|−52,7|[Phiên dài](PERFORMANCE.md)|
|Hai thao tác sáng rồi tối, ms|2.119,5|459,5|−1.660|[Bốn chu kỳ](stability.json)|
|Backing storage sau chu kỳ 4, byte|467.996|1.474.001|+1.006.005|[Bộ nhớ](MEMORY_ANALYSIS.md)|
|Mẫu lớn nhất trong bài profile|100.000.000|100.000.000|0|[54 lượt](profile.csv)|
|Tốc độ USB vật lý|N/A|N/A|N/A|[Chưa có thiết bị](KNOWN_LIMITATIONS.md)|

| Dòng vật lý | TSX | TS | CSS | MJS | JS | HTML | YAML |
|---|---:|---:|---:|---:|---:|---:|---:|
|M02|4051|2685|1680|696|8|14|38|
|M02.5|4344|3453|2051|1303|8|14|69|

## Phạm vi xác nhận

- TypeScript, ESLint, production build và 105 bài Vitest đạt cục bộ. 104 bài nội bộ và một bài kiểm tra ba tệp .sr. Bốn nhóm 1.000 trường hợp ngẫu nhiên nằm trong Vitest. UART kiểm tra 11 baud × 7 tốc độ lấy mẫu × 5 pha. Một ô 1 MHz/921600 baud bị từ chối vì thiếu mẫu. SPI thử cả bốn mode, I²C gồm cả repeated START. Chưa đối chiếu trực tiếp với sigrok-cli.
- Chromium headless đạt 42 tổ hợp M01, 16 bố cục Logic hai chế độ và 22 lượt đổi kích thước trong stress. Thử cập nhật service worker từ M02, khởi động offline dưới /web/, giữ kho, BOM, phiên đo và từ chối ghi từ tab cũ. Có kiểm thử hủy giao dịch và quota. Schema không đổi. Chưa thử mất điện. Bốn lần rời Logic không còn dedicated worker. Giữ bản ghi gần nhất khiến backing storage tăng, cần lưu phiên trước khi tải lại.
- Luồng giao diện import 24 triệu mẫu qua worker và bám xung một mẫu. Bài đo trực tiếp đến 100 triệu mẫu trong Chromium gồm 41.667 bản ghi UART. Ở 24 triệu mẫu, thời gian nhập và xuất BIN đều tăng trong lần đo cuối. Dữ liệu thô, giới hạn và các công đoạn chậm hơn ở [báo cáo hiệu năng](PERFORMANCE.md). Các tác vụ dài vẫn xuất hiện. Không suy diễn FPS trên thiết bị thật.
- Bố cục hai công cụ có thể chỉnh kích thước, thu gọn, khôi phục hoặc ẩn điều hướng. Thêm nhập dấu phẩy, bảng RMS AC và DC, lưu bản nháp theo tab, điều khiển Canvas bằng phím và chạm. [Đánh giá ảnh](UI_REVIEW.md) mô tả gói XAX-M025-screenshots.zip đính kèm báo cáo ngoài Git, gồm 26 ảnh trước và 28 ảnh sau. Chạy với SCREENSHOTS theo [hướng dẫn](TEST_REPORT.md) để tái tạo.
- Chưa xác minh POCO, Leitz Phone, Mac, ESP32, Web Serial, WebUSB và FX2LP vật lý. WebUSB chỉ đọc thông tin nhận diện. Lo ngại chính là dung lượng RAM khi mở dữ liệu lớn, giới hạn quota, phần chưa lưu khi đóng tab và độ tin cậy khi tín hiệu thiếu mẫu. Xem [giới hạn](KNOWN_LIMITATIONS.md) trước khi sử dụng cho đo thực tế.
