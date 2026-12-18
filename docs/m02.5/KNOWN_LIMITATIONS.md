# Giới hạn và rủi ro còn lại

## Thiết bị và tín hiệu

- Chưa kiểm chứng Web Serial, ESP32, WebUSB, FX2LP hay USB 8CH 24 MHz trên phần cứng. WebUSB chỉ nhận diện. Chưa có đo tốc độ thu, jitter, mất gói thực, độ chính xác điện áp hay khả năng tương thích driver. Cần xác minh mức điện, giao thức, firmware và quyền với chủ thiết bị trước khi kết nối. [Bảng tương thích](AUDIT_REPORT.md).
- Đối chiếu ba .sr độc lập, chưa chạy sigrok-cli hay PulseView trực tiếp. Các tệp thử không đại diện mọi thiết bị. Không bảo đảm khôi phục frame đã mất start, bị cắt hoặc thiếu mẫu. UART dưới 2 mẫu/bit bị từ chối, dưới 8 có cảnh báo. Bộ giải mã hiển thị tối đa 50.000 mục. I²C hỗ trợ địa chỉ 7 bit.
- Máy hiện sóng là mô phỏng lý tưởng, số đo RMS tính toán theo chu kỳ. Dải tô khi zoom xa chỉ báo có hoạt động. Không suy ra số cạnh hoặc độ rộng xung bằng cách đếm pixel.

## Hiệu năng và dữ liệu

- 100 triệu mẫu mới thử trong bài đo riêng, còn 24 triệu mẫu qua luồng UI. Giới hạn mặc định trong hộp nhập là 64 MiB, tối đa 256 MiB tùy chọn. CSV tối đa 64 MiB, VCD 16 MiB, JSON 100.000 mẫu, kho CSV 8 MiB. Dung lượng tệp nhỏ hơn ngưỡng không bảo đảm đủ bộ nhớ để phân tích, vẽ và sao lưu.
- Đổi route giữ tham chiếu đến bản ghi cuối trong RAM và khởi động worker mới khi mở lại. Nhiều thay đổi cấu hình vẫn có thể xếp hàng trong worker. Mở kho lớn cần kiểm tra và so sánh snapshot. Chưa đo đỉnh RAM, GC hay phiên liên tục nhiều giờ.
- Bản nháp trong tab không tồn tại qua tải lại. Thay file, đóng đột ngột hay xóa dữ liệu trình duyệt có thể làm mất phần chưa lưu. Không phải mọi trường tạm như bộ lọc, dữ liệu đang nhập trong dialog hay thao tác đọc tệp dở đều được phục hồi. Nếu có xung đột giữa hai tab, lưu bản sao cần giữ trước khi tải lại. Không hợp nhất tự động.
- Dữ liệu trong trình duyệt không được mã hóa bởi ứng dụng. Thử nghiệm thay phiên bản giữ nguyên schema cũ. Không có bước chuyển đổi schema để mô phỏng ngắt giữa chừng. Đã thử abort giao dịch, chưa thử mất điện hoặc hệ điều hành kết thúc tiến trình. Kho và BOM có thể cần bản sao riêng ngoài trình duyệt. CSV BOM chỉ là báo cáo.

## Trải nghiệm

Chromium headless không thay thế thử nghiệm trên POCO X8 Pro Max, Leitz Phone 1, macOS, Safari hoặc Firefox. Đã kiểm tra kích thước, bàn phím và sự kiện chạm mô phỏng. Bàn phím ảo, bàn di chuột, notch, trình đọc màn hình, màn hình 60/90/120 Hz và toàn bộ nút ở mọi trạng thái vẫn cần kiểm tra thực tế. Không cam kết tốc độ hiển thị theo tần số quét. Chưa xác nhận tỷ lệ CSS không dùng cho mọi tổ hợp màn hình.
