# Quy trình xác minh thiết bị

1. Thu thập thông tin ở [bảng tương thích](LOGIC_ANALYZER_COMPATIBILITY.md). Xác nhận dải điện áp, ngưỡng logic, điểm mass và hướng chân CLK từ đúng tài liệu bo. Không đấu tín hiệu khi chưa xác nhận.
2. Dùng bản ghi PulseView có sẵn của một nguồn logic mức thấp đã biết. Ghi lại tần số mẫu, ánh xạ kênh, baud hoặc mode. Giữ bản gốc và một bản CSV đối chứng.
3. Nhập bản ghi, so sánh số mẫu, thời gian, thứ tự bit, byte đầu/cuối và số lỗi với PulseView. Với cạnh rõ, sai khác vị trí quá một mẫu cần được điều tra. Lặp lại với mẫu dài và khoảng rỗi.
4. Trên cổng Serial của bo thử nghiệm được phép sử dụng, đóng ứng dụng đang giữ cổng. Thử hủy chọn, mở, quan sát log có sẵn, tháo cáp rồi kết nối lại. Không ghi firmware. Chỉ kiểm thử thu nhị phân khi bo đã phát XAX v1. Đối chiếu sequence, CRC, tốc độ thực và cờ chưa đủ mẫu.
5. Với USB, chỉ thử cấp quyền và so khớp descriptor. Dừng nếu model chưa có adapter. Ghi vào biên bản phiên bản OS, trình duyệt, driver, firmware, kết quả và sai khác. Không đánh dấu hardware verified từ test stream.
