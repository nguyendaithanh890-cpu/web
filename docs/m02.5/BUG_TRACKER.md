# Lỗi đã xác nhận trong M02.5

Đếm theo nhóm nguyên nhân có thể tái hiện. 18 nhóm đã sửa và có kiểm tra hồi quy. Nhóm 16 phát sinh trong khi làm M02.5. Các biến thể giá trị biên cùng nguyên nhân tính một lần. Cột vị trí tính từ src/. Các kiểm thử trình duyệt ở tests/. Danh sách này không bao gồm giả thuyết, giới hạn tính năng, sai lệch hiệu năng chưa phân lập được hay lỗi chờ của chương trình kiểm thử.

| ID | Ảnh hưởng | Vị trí | Tái hiện và nguyên nhân | Thay đổi và bằng chứng |
|---|---|---|---|---|
|01|Cao|logic/decode/uart.ts · uart|Seed 633405422, 1200 baud ở 8 MHz, chu kỳ bit ngắn hơn 0,97%. Bắt đầu dò lại quá muộn làm mất start kế tiếp.|Dò sau tâm stop cuối, điều chỉnh biên frame trước. integrity.test.ts khôi phục chuỗi byte.|
|02|Vừa|logic/decode/spi.ts · spi|Đạt 50.000 word khi CS còn được chọn. Bộ giải mã coi dừng do trần là lỗi nhả CS.|Phân biệt cắt kết quả và hết mẫu. integrity.test.ts kiểm tra lỗi cuối.|
|03|Cao|logic/capture/files.ts · raw|Đảo bit khi đọc 01 02 làm đổi mảng thuộc bên gọi.|Sao chép khi cần đảo. integrity.test.ts giữ đầu vào 01 02 và nhận 80 40 theo hệ 16.|
|04|Vừa|logic/capture/files.ts · csv|Nhập lại CSV do ứng dụng xuất. Tiền tố D0 trở thành một phần nhãn rồi lặp lại.|Bỏ đúng tiền tố cột gốc cho định dạng nội bộ. integrity.test.ts so sánh tên kênh.|
|05|Cao|logic/capture/session.ts · validate|Thay buffer bằng mảng thường hoặc đặt độ dài SPI là 40. Kiểm tra kiểu sơ bộ vẫn cho mở.|Kiểm tra Uint8Array, miền cấu hình, kênh và vị trí. integrity.test.ts từ chối cả hai.|
|06|Cao|logic/view/useAnalysis.ts · useAnalysis|Đổi bản ghi nhanh, bám cạnh lúc giao diện từng báo sẵn sàng với chỉ mục cũ. Từng nhận 100 thay vì 6.000.000.|Xóa kết quả trước paint, đối chiếu worker, token và buffer. m02.mjs kiểm tra cạnh 24 triệu mẫu, integrity.test.ts đổi buffer cùng độ dài.|
|07|Vừa|calculator/Calculator.tsx và math.ts · quantity|Ô number có thể xóa dấu phẩy trước khi parser nhận chuỗi 1,5e1.|Nhận text và chuẩn hóa số kèm đơn vị. reliability.mjs cho 750 Ω và math.test.ts loại chuỗi sai.|
|08|Cao|calculator/math.ts · parallel, divider, rc|Nghịch đảo 1e-310, tổng hai điện trở 1e308, tích R×C vượt MAX_VALUE hoặc tỷ lệ cực nhỏ bị mất trước phép tính cuối.|Chuẩn hóa và thay thứ tự phép tính theo độ lớn. math.test.ts kiểm tra cả kết quả dưới ngưỡng số chuẩn.|
|09|Vừa|scope/Scope.tsx, Plot.tsx, signal.ts · metrics|Ô biên độ chặn 0 V. Dải dày cao bằng 0 bị mất nét. PWM hằng ở hai biên vẫn có Vpp trong hàm tính.|Cho nhập 0, vẽ đường DC, Vpp của PWM hằng bằng 0. signal.test.ts đối chiếu RMS, DC, biên PWM và reliability.mjs nhập 0 V.|
|10|Cao|main.tsx, drafts.ts · useDraft|Chuyển route tháo component làm mất bản ghi, ghi chú và số đang nhập.|Giữ tham chiếu cuối trong tab, xác nhận thay bản ghi có ghi chú. reliability.mjs chuyển qua lại Logic và Ohm.|
|11|Cao|inventory/storage.ts · labWriter|Hai tab ghi liên tiếp từ cùng snapshot. Ghi nguyên kho có thể khôi phục dữ liệu cũ.|So sánh trong transaction, chỉ tiến mốc sau commit. reliability.mjs kiểm tra cảnh báo và dữ liệu thực trong IndexedDB.|
|12|Cao|logic/capture/session.ts · commitSession|Tab thứ nhất đổi tên phiên, tab thứ hai xóa từ danh sách cũ.|Đối chiếu thông tin phiên và cập nhật cả hai khóa trong cùng transaction. reliability.mjs từ chối xóa và mở lại tên mới.|
|13|Cao|inventory/storage.ts · readLab|BOM chứa items null hoặc khóa linh kiện không tồn tại. Đọc dữ liệu tin cậy quá sớm có thể gây lỗi hiển thị hoặc ghi đè.|Kiểm tra bản ghi rồi khóa ghi khi sai. data.test.ts và reliability.mjs so sánh bản gốc sau lần thử ghi.|
|14|Cao|main.tsx · khởi động|indexedDB.open ném lỗi đồng bộ trước khi có Promise nên trang không khởi động.|Đưa thao tác mở vào chuỗi Promise có xử lý lỗi. reliability.mjs mở được Tổng quan, hiện cảnh báo và không ghi.|
|15|Cao|logic/hardware/serial.ts · SerialLink.connect|Gọi connect hai lần trước khi open hoàn tất khiến lần sau qua được kiểm tra.|Khóa khi đang mở và chờ mở xong khi đóng. hardware.test.ts đếm đúng một lần mở và đóng trên mock.|
|16|Vừa|logic/logic.css và style.css · layout-actions|Quy tắc ẩn icon ở màn hình hẹp che cả biểu tượng nút bố cục mới.|Giới hạn selector. m02.mjs kiểm tra SVG hiện ở màn hình hẹp và ảnh logic-390.|
|17|Cao|inventory/Inventory.tsx · Stock|Vừa đọc CSV vừa chuyển trang và sửa số lượng. Callback cũ có thể thay kho bằng danh sách trước lúc đọc.|Áp dụng CSV vào phiên bản hiện tại. reliability.mjs cố ý trì hoãn đọc, giữ R1 số lượng 11, thêm R2, giữ BOM.|
|18|Cao|logic/view/render.ts · draw|Đổi giao diện sáng khi nhiều đoạn sóng ngắn. Bộ lọc brightness của Canvas lặp theo lệnh vẽ, gây tác vụ dài hàng giây trên Chromium headless.|Quy đổi RGB một lần mỗi kênh. integrity.test.ts kiểm tra màu và cấm filter trên đường vẽ dày. So sánh thời gian đổi giao diện trong PERFORMANCE.md.|

Không còn nhóm mở trong sổ này. Các phạm vi chưa xác minh và rủi ro vận hành có danh sách [riêng](KNOWN_LIMITATIONS.md).
