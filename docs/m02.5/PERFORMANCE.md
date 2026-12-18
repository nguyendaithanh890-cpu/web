# Hiệu năng trên Chromium

Toàn bộ [54 lượt](profile.csv) và [min, trung vị, max](summary.csv) do [profile.mjs](../../tests/profile.mjs) đo trên de8a6b6 và 018a496. Cùng môi trường Linux Debian 13, giới hạn 4 CPU và 32 GiB, Node 24.22.3, Playwright 1.66, Chromium 156.0.8078.79 headless. Không cố định xung CPU, tải máy chủ hay thời điểm GC. Mỗi kích thước có ba lượt sau một lượt làm nóng 10.000 mẫu cho cả chuỗi. P95 từng công đoạn là N/A do ít lượt. Số 0 ms là dưới độ phân giải đồng hồ.

Dùng bản trích xuất Git của M02 và cùng lockfile. Chép tests/profile.mjs từ M02.5 vào thư mục tests của bản đối chứng, vì M02 chưa có script này. Sau npm ci, đặt CHROMIUM_PATH nếu dùng Chromium hệ thống và chạy `PROFILE=/tmp/xax-profile.json node tests/profile.mjs` ở mỗi bản. Kiểm tra dung lượng trống của máy và cgroup trước mỗi lượt, yêu cầu còn 12 × N byte cộng 1 GiB. Chạy riêng khỏi bài stress. Vite cung cấp cùng các module nguồn cho cả hai phiên bản. Phần này đo từng hàm trên trang, không đo thời gian mở UI.

## Trung vị từng bước

Thời gian tính bằng ms. Một mẫu là một byte. Lặp khối 2.400 mẫu ở tốc độ danh định 24 MHz, CH0 truyền 0x55 ở 115200 baud, CH1–6 đếm, CH7 có một xung ngắn. Import là parseFile từ File BIN, gồm đọc tệp trong bộ nhớ. Chỉ mục, UART, trigger cạnh lên và đo CH0 chạy trực tiếp, không dùng cache của worker. Đối chiếu số cạnh với phép đo, số bản ghi và giá trị byte đầy đủ. MB_s dùng MB thập phân chia cho thời gian import. words_s đếm bản ghi giải mã mỗi giây kể cả bản ghi bị cắt cuối. Tính thông lượng từng lượt rồi lấy trung vị.

| Mẫu | Bản | import | MB_s | index | decode | words_s | trigger | measure |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
|10000|before|2.3|4.35|0.4|0.1|50000.0|0.2|0.4|
|10000|after|0.7|14.29|0.1|0.2|25000.0|0|0.2|
|100000|before|15.8|6.33|0.4|3|14000.0|1|5.8|
|100000|after|10.1|9.9|1.7|0.3|140000.0|0.3|2.7|
|1000000|before|14.9|67.11|5.6|8.9|46853.93|13.7|4|
|1000000|after|24.7|40.49|0.8|4.3|96976.74|3.8|3.8|
|5000000|before|38.4|130.21|22.1|33.4|62395.21|54.7|18.8|
|5000000|after|76.9|65.02|6.8|21|99238.1|15|15.4|
|10000000|before|64.5|155.04|43.9|74.6|55857.91|113.6|38.1|
|10000000|after|115.1|86.88|22.5|75|55560.0|49.1|54.4|
|24000000|before|205.5|116.79|111.2|157.6|63451.78|276.5|89.3|
|24000000|after|290.1|82.73|30.3|99.4|100603.62|179.6|77.9|
|32000000|before|336.3|95.15|158.7|211.8|62955.62|375.2|123.3|
|32000000|after|221.5|144.47|41.3|160.7|82974.49|120|129.4|
|50000000|before|291.1|171.76|190.1|277|75213.0|511.3|272.4|
|50000000|after|425.8|117.43|65|188.3|110642.59|163.3|256|
|100000000|before|462|216.45|453.2|593.4|70217.39|1011.4|411|
|100000000|after|683.1|146.39|134.6|369.8|112674.42|332|319.5|

Canvas 2D 1100 × 431, DPR 1, tám kênh, đọc lại một pixel sau mỗi lần vẽ. draw cho toàn bản ghi, zoom tới 10% độ dài ở giữa rồi pan sang phải 10% tổng chiều dài. export tạo Blob BIN và đọc lại vào RAM. copy đo slice riêng. transfer chuyển quyền sở hữu bản sao sang worker đã khởi động và chờ phản hồi độ dài. Không bao gồm chương trình phân tích hay clone bảng kết quả của worker thật. heap là MiB ở cuối lượt theo performance.memory, xem [phân tích bộ nhớ](MEMORY_ANALYSIS.md).

| Mẫu | Bản | draw | zoom | pan | export | copy | transfer | heap |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
|10000|before|75.5|44.6|44.4|23.2|0|2.3|16.34|
|10000|after|23.4|34.1|31.4|17.6|0|0.2|15.91|
|100000|before|97.3|25.1|28.3|29|0.1|0.8|15.35|
|100000|after|8.6|6.8|3.7|18.5|0.2|0.4|15.9|
|1000000|before|48.8|21.6|18.1|29.9|1|0.7|20.95|
|1000000|after|16.7|5.1|4.4|34.6|2.7|0.6|21.15|
|5000000|before|29.1|25.9|20.2|51.8|8.3|9.5|38.25|
|5000000|after|7.2|3.8|4.9|118|5.7|10.5|27.57|
|10000000|before|31.7|28.3|22.6|137.9|51.9|14.7|61.87|
|10000000|after|11.8|6.4|5.9|283|36.5|16.3|42.18|
|24000000|before|41|19.9|23.4|263|26.1|10.4|83.55|
|24000000|after|7.5|3.6|5.6|295.5|23|8|83.75|
|32000000|before|37.7|24|21.9|252.1|52|9.4|105.7|
|32000000|after|15.3|2.3|4.9|436.5|30|9.1|107.17|
|50000000|before|26.5|19.2|16.7|430.8|59.2|10.2|158.12|
|50000000|after|7|2.4|2.4|406.4|55.8|17.2|159.78|
|100000000|before|52.2|23.6|22.5|1588.4|553.5|29.5|207.65|
|100000000|after|9.3|3.3|3.8|1158.4|95.6|12.4|207.88|

## Kết luận có thể kiểm tra

- 24 triệu mẫu có 10.000 bản ghi UART. Chỉ mục giảm 111,2 → 30,3 ms khi so sánh từng khối với mức trước khối. Đường tìm cạnh chuyên biệt giảm 276,5 → 179,6 ms. Kiểm tra chéo với bộ phát hiện theo luồng trong integrity.test.ts.
- Gom các pixel hoạt động liên tục thành dải, vẽ đoạn phẳng một lần và giữ overview tách biệt với con trỏ. Vẽ toàn cảnh giảm 41 → 7,5 ms ở 24 triệu mẫu. Có kiểm tra vị trí xung đơn và không sinh cạnh giả. Giữ Canvas 2D, chỉ mục nhiều độ phân giải và worker. OffscreenCanvas cần quản lý đồng bộ thêm giữa biểu đồ và nhãn DOM. WebGL2 cần quản lý buffer GPU và đường dự phòng. Chưa đo hai phương án này, không có căn cứ để chuyển renderer.
- Ở 24 triệu mẫu, đọc BIN tăng 205,5 → 290,1 ms và xuất tăng 263 → 295,5 ms. Đọc BIN cũng tăng tại 50 triệu (291,1 → 425,8 ms) và 100 triệu (462 → 683,1 ms). Thời gian đọc ở 24 triệu dao động từ 98,6 đến 336,3 ms trên M02 và 100,5 đến 330,2 ms trên M02.5. Khoảng đo chồng lấn, ba lượt chưa đủ để kết luận nguyên nhân. Đường BIN mặc định không đảo bit và các phép tạo Blob chủ yếu phụ thuộc trình duyệt. Dữ liệu đầu vào khác mật độ sẽ có chi phí khác.
- 100 triệu mẫu đã chạy ba lần mỗi bản, 41.667 bản ghi UART mỗi lần. Luồng giao diện có worker được kiểm tra ở 24 triệu. Không lấy kết quả đọc RAM làm thông lượng USB hay tốc độ lấy mẫu thực.

## Tương tác trong bản production

[stability.mjs](../../tests/stability.mjs) lấy 30 khoảng requestAnimationFrame sau hai khung làm nóng mỗi chu kỳ, sự kiện wheel tổng hợp trên biểu đồ. PerformanceObserver ghi các tác vụ dài từ 50 ms trên luồng chính trong suốt phiên gồm cả hộp thoại và resize. P95 theo hạng ceil(0,95 × N). [Mẫu gốc](stability.json) tính bằng ms.

| Bản | Chuỗi | N | Min | Trung vị | P95 | Max | Tổng thời lượng tác vụ dài |
|---|---|---:|---:|---:|---:|---:|---:|
|before|frames|120|10.4|39.15|79.7|125.6|N/A|
|before|longTasks|68|50|66.50|1555|1885|11877|
|before|themes|4|1982|2119.50|N/A|2250|N/A|
|after|frames|120|10.9|17.30|27|79.4|N/A|
|after|longTasks|33|51|68.00|223|322|2822|
|after|themes|4|426|459.50|N/A|502|N/A|

themes đo thời gian cho hai thao tác Playwright liên tiếp chuyển sáng rồi tối, gồm thời gian chờ nút khả dụng và chi phí tự động hóa. Ở lượt điều tra giữa kỳ, bộ lọc brightness trong draw tạo chi phí lặp theo từng đoạn khi nền sáng. Tính RGB một lần cho từng kênh giúp tránh bộ lọc này. Ở lượt đo lại hai bản, trung vị cặp thao tác là 2.119,5 → 459,5 ms. Tác vụ dài nhất toàn phiên là 1.885 → 322 ms. Còn 33 tác vụ từ 50 ms trên bản M02.5.

Đã chạy hai phiên cuối tuần tự, tải nền máy chủ không kiểm soát được. Không dùng chênh lệch này để suy ra tỷ lệ tăng FPS. Thời gian giữa các khung còn gồm lịch hệ thống và React. Không xác nhận ngân sách 16,67 / 11,11 / 8,33 ms cho màn hình vật lý 60 / 90 / 120 Hz.
