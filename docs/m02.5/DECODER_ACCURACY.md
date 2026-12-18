# Đối chiếu tín hiệu số

Nguồn kiểm chứng là [integrity.test.ts](../../src/logic/integrity.test.ts), [decode.test.ts](../../src/logic/decode/decode.test.ts) và [external.test.ts](../../src/logic/external.test.ts). Các mẫu quyết định kết quả của ma trận được xây từ định nghĩa bit, dùng thời điểm chuyển mức và lượng tử hóa bằng ceil. Không gọi bộ phát demo hoặc bộ giải mã để tạo đáp án.

## UART

Mỗi ô hợp lệ gồm 5 pha đầu 0, 0,16, 0,5, 0,76 và 0,99 chu kỳ mẫu. Mỗi pha truyền liền 8 byte 00 FF 55 AA C3 01 80 21 theo 8N1. Bài test đối chiếu cả số lượng, thứ tự, giá trị và cờ lỗi. Các số là số byte đúng trên 40.

| Baud | 1 MHz | 2 MHz | 4 MHz | 8 MHz | 12 MHz | 16 MHz | 24 MHz |
|---:|---:|---:|---:|---:|---:|---:|---:|
| 1200 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 2400 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 4800 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 9600 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 19200 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 38400 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 57600 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 115200 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 230400 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 460800 | 40 | 40 | 40 | 40 | 40 | 40 | 40 |
| 921600 | N/A | 40 | 40 | 40 | 40 | 40 | 40 |

3.040/3.040 byte đúng trong ma trận hợp lệ, tương ứng 100% trên tập kiểm tra. N/A là 1,085 mẫu/bit, decoder từ chối. Dưới 8 mẫu/bit giao diện cảnh báo. Kết quả không dự đoán xác suất đúng trên tín hiệu có nhiễu.

Seed 633405422 gây mất đồng bộ ở 8 MHz, 1200 baud, chu kỳ bit ngắn hơn 0,97%, không có khoảng rỗi bổ sung. Trước đây chỉ lùi hai mẫu từ biên kết thúc dự đoán nên bỏ qua cạnh đầu của byte kế. Nay tìm lại cạnh ngay sau tâm stop cuối cùng, giới hạn cuối frame theo start kế nếu đến sớm. Có test riêng cho seed gốc, mất đầu, sai baud và tái đồng bộ sau đoạn rỗi. BREAK, parity, framing, stop 1,5 và 2, dữ liệu 5–9 bit có kiểm tra riêng.

## Thử ngẫu nhiên tái hiện

Seed gốc 0x25c0ffee cộng chỉ số từ 0 đến 999, trộn bằng imul và xorshift32. Khi thất bại hàm check in nhóm và seed. Bốn nhóm độc lập, tổng 4.000 trường hợp, các bất biến trên cùng một đầu vào chỉ tính một lần.

- UART chọn baud và tốc độ mẫu, pha, khoảng rỗi, đảo mức, sai lệch chu kỳ tối đa ±1% rồi cắt đầu và đuôi. Khi dưới 8 mẫu/bit kiểm tra cảnh báo thay vì yêu cầu khôi phục.
- SPI chọn độ dài 4–32 bit, hai hướng độc lập, thứ tự bit, CPOL, CPHA, CS và độ rộng xung khác nhau. Kiểm tra cả thiếu clock, CS đổi giữa word và dừng phân tích ở trần kết quả. Không gán lỗi thiếu nhả CS khi worker chủ động cắt tại giới hạn.
- I²C tạo địa chỉ 7 bit, đọc hoặc ghi, ACK và NACK, khoảng SCL thấp biến thiên, kiểm tra byte đầu bị cắt. Bài có RESTART, thiếu STOP và bus rỗi nằm trong decode.test.ts.
- Chuỗi 8 kênh kiểm tra vòng đệm chia khối, cạnh ở biên 64 mẫu, tín hiệu thưa, dày, hằng, xung đơn, thời gian, mapping, đảo mức, duty và khứ hồi CSV, XAX. Test Canvas kiểm tra trực tiếp lệnh vẽ xung ở mẫu 65.535, cửa sổ phẳng và vị trí cạnh khi zoom.

Ba tệp .sr v1/v2 được kiểm tra bằng dữ liệu độc lập gồm bộ đếm UART, MOSI 0x35 và giao dịch I²C ghi tại địa chỉ 0x51. Nguồn, SHA-256 và cách tải nằm trong [báo cáo M02](../m02/TEST_REPORT.md). Máy không có sigrok-cli nên chưa chạy đối chiếu trực tiếp với libsigrokdecode. Không cài driver hoặc thay đổi hệ điều hành.
