# Vòng đời bộ nhớ

## Quyền sở hữu và chi phí

| Vị trí | Cách giữ và giải phóng |
|---|---|
|files.worker.ts, Import.tsx|Chuyển buffer kết quả sang UI. Đổi tệp, hủy hoặc đóng hộp thoại dừng worker và bỏ preview cũ. RAW chỉ sao chép khi cần đảo thứ tự bit.|
|useAnalysis.ts, analysis.worker.ts|UI giữ bản gốc để vẽ, lưu và xuất. Mỗi buffer mới sao chép một lần sang worker, transfer bản sao, transfer các mức chỉ mục về. Thay bản ghi hoặc rời trang dừng worker. Đổi cấu hình dùng lại dữ liệu, lọc kết quả theo token.|
|analysis.ts, Results.tsx|Mỗi bước giải mã, đo và trigger giữ một kết quả theo buffer và tham số. 50.000 bản ghi giải mã và một trang 32 điểm trigger. Dữ liệu kết quả qua postMessage vẫn phải clone. Bảng mỗi trang 100 dòng, tạo văn bản terminal khi đang mở tab đó.|
|indexing.ts, render.ts|Một byte trên mỗi khối 64 mẫu, sau đó gộp theo 16. Mặt nạ tạm rộng bằng số pixel CSS. Hoạt động dày gộp theo đoạn. Canvas chính và thu nhỏ có bộ đệm phụ thuộc DPR. Không nhân đôi toàn bộ bitmap trong state.|
|drafts.ts, Waveform.tsx, Plot.tsx|Giữ tham chiếu bản ghi hiện tại khi chuyển route, không giữ lịch sử buffer. Dọn observer, wheel handler, timeout và requestAnimationFrame khi rời công cụ. Thu nhỏ dùng tham số ổn định.|
|session.ts, storage.ts, ui.tsx|Giao dịch sao chép có cấu trúc phiên đo vào IndexedDB. Kho dùng so sánh snapshot và hàng đợi ghi. Cả hai có thể tốn dung lượng tạm. URL tải Blob được thu hồi. Không serialize mẫu lớn thành mảng số JSON.|

## Số đo

Bốn chu kỳ trên mỗi bản. Mỗi chu kỳ nhập BIN 1.000.000 byte, lưu phiên mới, mở lại, tương tác, về Tổng quan. Buộc GC trên trang qua CDP trước khi lấy Runtime.getHeapUsage và Memory.getDOMCounters. Số worker là dedicated worker của trang. Chi tiết ở [stability.json](stability.json).

| Bản | Heap sau mỗi chu kỳ, byte | Backing storage đầu → cuối, byte | Listener | DOM node | Worker khi rời |
|---|---|---:|---:|---:|---:|
|M02|5222248, 5632992, 5757908, 5917140|467971 → 467996|215|559|0|
|M02.5|5363428, 5766284, 5930988, 6103044|1473896 → 1474001|216, 216, 218, 216|561|0|

Heap sau GC tăng 694.892 byte ở bản gốc, tăng 739.616 byte ở M02.5 từ chu kỳ một đến bốn. Backing storage cuối M02.5 cao hơn 1.006.005 byte. Mức tăng này phù hợp với việc giữ bản ghi gần nhất 1 MB khi rời công cụ. Số node và worker ổn định. Số listener tăng tạm thời 2 ở lần thứ ba rồi trở về mức đầu. Phép thử ngắn chưa đủ để loại trừ rò rỉ chậm. Dung lượng đĩa có thể tiếp tục tăng theo số phiên người dùng lưu.

[Profile riêng](PERFORMANCE.md) dùng usedJSHeapSize cuối mỗi lượt, không buộc GC. Trung vị tại 24 triệu mẫu là 83,55 → 83,75 MiB, tại 100 triệu mẫu là 207,65 → 207,88 MiB. Đây là số đo của trang chạy hàm riêng lẻ. RSS, GPU, thời gian GC, đỉnh bộ nhớ toàn bộ tiến trình và quota còn trống trên điện thoại đều N/A. Không dùng mức heap này để đặt giới hạn an toàn cho điện thoại.
