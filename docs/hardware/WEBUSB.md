# WebUSB

Đã triển khai kiểm tra API, bộ chọn theo thao tác người dùng, VID, PID, tên sản phẩm và số cấu hình. Chọn thiết bị chỉ cho phép xem descriptor mà trình duyệt cung cấp. Không có danh sách tốc độ xác nhận, không claim interface, không gửi control transfer, không ghi firmware.

UsbAdapter kiểm tra trạng thái trước từng thao tác. UNSUPPORTED khi thiếu API. Từ DISCONNECTED, yêu cầu quyền tạm chuyển REQUESTING_PERMISSION rồi trở về DISCONNECTED với thông tin đã chọn. CONNECTING chỉ có thể đi tới CONNECTED khi có adapter hỗ trợ và mở thành công. CONFIGURING kiểm tra tốc độ hoặc bắt đầu thu. CAPTURING không cho thu lần hai, STOPPING trả về CONNECTED hoặc DISCONNECTED. Lỗi chuyển ERROR. Phải giải phóng rồi thử lại.

Đã kiểm thử state machine bằng FakeTransport trong Vitest và kiểm tra thiếu API bằng Playwright. Chưa hỗ trợ thu WebUSB thực. Để bổ sung cần bằng chứng về cấu hình, interface, alternate setting, endpoint bulk IN, gói cấu hình, cơ chế bắt đầu/dừng, thứ tự bit và giới hạn tốc độ. Xem [đối chiếu phần cứng](LOGIC_ANALYZER_COMPATIBILITY.md).
