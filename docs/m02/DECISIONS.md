# Quyết định

- Mỗi mẫu là một byte. Dùng khoảng nửa mở [start, end), mép đầu tiên là mẫu 0. Giữ dữ liệu gốc cho xuất nhị phân. Đảo kênh áp dụng khi phân tích và vẽ.
- Giới hạn bộ đệm theo MiB, kiểm tra trước cấp phát. Bộ nhớ đỉnh còn gồm nguồn nhập, chỉ mục, bản sao worker và đầu ra.
- Phiên lưu riêng khỏi xax-v1 để không phải ghi lại kho và BOM. Phiên mở lại phải giữ nguồn ban đầu.
- Chỉ nhận giao thức phần cứng có mô tả xác thực. Máy phân tích USB chưa rõ model nên chỉ đọc thông tin do trình duyệt cho phép. Không suy diễn trạng thái kết nối từ tên thiết bị.
