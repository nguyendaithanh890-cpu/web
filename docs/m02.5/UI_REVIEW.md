# Rà soát giao diện

Các tên bên dưới tương ứng tệp PNG của hai thư mục before và after trong gói ảnh gửi kèm báo cáo. Ảnh dùng dữ liệu test cục bộ. Có 26 ảnh trước và 28 ảnh sau. Không tính ảnh chẩn đoán timeout. M02 thiếu ảnh Logic sáng ở 1366 px trong lần chạy có tải cao. M02.5 thêm ảnh đó và hộp thoại bố cục mới. Không có trang Settings độc lập, settings là cấu hình kênh và layout là cấu hình vùng làm việc.

## Đọc ảnh và hành động

| Ảnh | Nhận xét |
|---|---|
|dashboard, calculator|Số liệu Tổng quan theo đúng kho thử. Không bổ sung số liệu mẫu. Chữ số kỹ thuật tách khỏi nhãn. Điện trở, lựa chọn vòng và kết quả nằm trong vùng đọc, không chạm sidebar.|
|desktop, light|Đồ thị vẫn tách hai kênh, thang dọc và trục thời gian. Đưa RMS AC và DC vào bảng lý thuyết, giữ phần chỉnh sóng cạnh phải. Trục giữa và điểm kích nằm cùng cột.|
|mobile|Bảng đo cũ phải kéo ngang. Chuyển thành hai cột kênh và mỗi đại lượng một hàng ở màn hình hẹp. Các điều khiển tiếp nối phía dưới.|
|stock-mobile, inventory-empty, bom, bom-empty|Nhãn và giá trị kho xếp thành cặp trên điện thoại. BOM có chữ báo thiếu kèm số lượng. Khi chưa có dự án giữ thông báo và nút tạo, không lấp vùng trống bằng nội dung giả.|
|logic, analyzer, measurement|Nhãn kênh thẳng với hàng tín hiệu, con trỏ A/B có chữ. Bảng đo và giải mã ở vùng riêng. Khi bật bảng bên phải diện tích sóng giảm, có thể thu lại hoặc ẩn điều hướng.|
|uart, spi, i2c|Các nhãn nằm trên khoảng truyền, đường đồng hồ và dữ liệu không lẫn hàng. Khi frame quá hẹp, bỏ nhãn ngắn trên Canvas, vẫn có dòng trong bảng. Kiểm tra hình học bổ sung bằng integrity.test.ts.|
|devices, sessions|Hộp thoại ở giữa, lựa chọn cổng cần thao tác xác nhận. Không thấy trạng thái kết nối ghi sẵn. Danh sách phiên có hành động riêng cho từng mục.|
|import, invalid|Xem trước và lỗi cùng nằm trong hộp nhập. Nội dung lỗi có chữ, có thao tác thử lại.|
|settings, layout|Nhãn kênh, màu, đảo mức và kích thước có vùng chỉnh riêng. Hộp bố cục cho phép phục hồi mặc định, chiều rộng chỉ chỉnh khi đủ không gian cho bảng bên cạnh.|
|narrow, logic-390, logic-390-light|Đã phát hiện và sửa icon bố cục bị ẩn bởi CSS cho màn hình nhỏ. Có kiểm tra hiển thị SVG. Nút công cụ xuống dòng và bảng dữ liệu có thể cuộn trong vùng riêng.|
|landscape, logic-768|Chiều cao hạn chế khi xoay ngang, trang cần cuộn dọc để xem bảng giải mã. Thanh công cụ, vùng sóng và tiêu đề không chồng lên nhau.|
|logic-1366, logic-1366-light|Đủ chỗ cho bảng thông số và tám kênh. Tính màu sáng theo từng kênh thay cho bộ lọc trên từng lệnh vẽ.|

## Tương tác và khả năng tiếp cận

- style.css định nghĩa các biến màu, kiểu chữ, khoảng cách, viền, bán kính, lớp nổi và chuyển động. Màu mặc định tám kênh nằm ở capture/model.ts để giữ nguyên màu của từng phiên khi xuất. Một số màu nét vẽ và kích thước đặc thù vẫn ở renderer.
- Inter cho nội dung và JetBrains Mono cho số liệu. Đối chiếu độ chói sRGB theo (L sáng + 0,05) / (L tối + 0,05) trên nền panel. Tỷ lệ của text, muted, cyan, green, danger theo thứ tự là 16,02 / 7,84 / 10,75 / 10,76 / 7,89 ở chế độ tối và 17,04 / 5,69 / 6,06 / 6,23 / 6,62 ở chế độ sáng. Đây là các cặp màu tĩnh mặc định. Chưa đánh giá tất cả tổ hợp kênh do người dùng chọn.
- Dùng Motion với spring cho trang, hiệu ứng nhấn 120 ms, hộp thoại và ngăn điều khiển 210 ms, hỗ trợ reduced motion. Tooltip và select dùng hành vi gốc của trình duyệt. Kéo con trỏ, zoom và pan áp dụng trực tiếp tọa độ tín hiệu.
- Fullscreen trong ứng dụng ẩn điều hướng và thoát bằng Esc. Các nút tiêu đề có tên, dialog dùng nhãn và hành vi focus của trình duyệt, cảnh báo có role. Dạng sóng số hỗ trợ phím mũi tên, +, − và Home. Nhấn giữ mở chỉnh kênh. Chỉ vùng kéo tùy chỉnh chặn thao tác chạm mặc định.
- Đã thử pinching, kéo ngang, nhấn giữ và kiểm tra cuộn trang tại 390 × 844 DPR 2 bằng sự kiện chạm Chromium. Biến CSS dùng dvh và safe-area. Chưa kiểm tra bàn phím mềm, trình đọc màn hình và trackpad thật. Chưa chứng nhận WCAG hoặc xác minh thiết bị vật lý.
