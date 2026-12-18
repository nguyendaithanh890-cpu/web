# UART

Chọn TX hoặc RX, hoặc cả hai kênh khác nhau. Đảo mức rỗi về HIGH trước khi tìm cạnh xuống. Từ mẫu cạnh i và B = tốc độ mẫu / baud, kiểm tra start tại i + floor(0,5B), bit k tại i + floor((1,5+k)B). Không nhân số bit với một B đã làm tròn. Sai số định vị cạnh ban đầu vẫn có thể gần một mẫu.

Thu LSB trước, 5–9 bit. Parity kiểm tra XOR với even hoặc odd. Kiểm tra stop ở tâm đầu tiên và cả phần sau cho 1,5 hoặc 2 bit. Báo thiếu frame nếu thiếu tâm bit, Framing nếu stop thấp, Break nếu giữ thấp cả khung. Sau frame, dò cạnh xuống kế tiếp ngay sau tâm stop cuối để nhận cả start đến sớm. Với Break, bỏ qua đoạn thấp đã nhận diện. Không tự chọn baud. Dưới 2 mẫu/bit bị từ chối, dưới 8 có cảnh báo. Khi không có đoạn rỗi ban đầu, frame đầu có thể mất đồng bộ.

TX và RX giải mã riêng rồi ghép theo thời gian. Terminal ghép theo thứ tự đó. Với bản tin hai chiều hãy tắt một chiều khi tìm nội dung liên tục. Dấu chấm giữa đại diện ký tự không in được.

## Ước lượng baud

Gợi ý trong bảng Giải mã dùng kênh TX, hoặc RX nếu tắt TX. Bộ phân tích xét tối đa 512 khoảng cạnh trong một triệu mẫu đầu. Với từng tốc độ tiêu chuẩn từ 1200 đến 1000000 có ít nhất 6 mẫu/bit, đếm các độ rộng khớp 1–12 bit với dung sai 1 mẫu cộng 2% độ rộng dự kiến. Cần ít nhất 16 khoảng, 3 khoảng một bit, 2 khoảng dài hơn và 80% khoảng khớp. Điểm lấy tỉ lệ khớp trừ 0,2 lần sai số chuẩn hóa trung bình trên cả tập (chỉ cộng sai số của khoảng khớp). Bỏ gợi ý khi hai ứng viên đầu cách nhau dưới 0,08 điểm.

Nhãn tin cậy cao cần ít nhất 48 khoảng và 95% khớp. Các gợi ý còn lại có mức vừa. Đây là chỉ báo về độ khớp thời gian, không phải xác suất đúng. Mẫu bit lặp, tín hiệu khác UART và khoảng rỗi dài có thể làm sai kết quả. Chỉ áp dụng khi nhấn Dùng, sau đó kiểm tra framing, parity và dữ liệu đã biết.
