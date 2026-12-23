# app/tests — kiểm thử tự động

## Purpose

- Unit test chạy bằng Node (`node:test`), không cần trình duyệt, không cần hải đồ thật

## Ownership

- `geo.test.mjs`: phép chiếu, WorldFrame, datum VN-2000 (giá trị tham chiếu tính bằng PROJ 9, tham số EPSG:6960), Vincenty (mẫu Flinders Peak → Buninyong), loxodrom, đa giác
- `charts.test.mjs`: đọc BSB, georef (tờ thẳng, tờ xoay 6°, méo bậc 2, tờ VN-2000 ghép với WGS-84), quilting, `georefRecord` (dời tay, datum người dùng chọn, khung PDF), phân lớp màu PDF
- `fixtures/makeKap.mjs`: sinh hải đồ KAP tổng hợp (bộ `SET`: 2 tờ liền kề 1:50k, 1:200k, 1:12,5k PLY lõm, VN-2000, tờ xoay) — nét lưới vẽ đúng vị trí WGS-84
- `shipdraw.test.mjs`: dò viền (đũa thần, vượt nét màu, gộp vùng, khung), tỷ lệ theo mốc + số đo (co méo, số đo vênh, các hướng hình), cây chi tiết, dựng mẫu tàu pháo (đèn, mắt, hứng gió), thiếu hình chiếu, mặt boong nhiều mảnh, hướng mặt tam giác sau khi đổi sang three.js
- `shipdraw3.test.mjs`: giao 3 hình chiếu — nối mặt cắt nhiều cạnh đúng thể tích và hướng mặt, hình mũi hình thang ra 3D hình thang, ghép theo vị trí khi chọn loại khác nấc, chỗ khuyết ở hình mạn, chi tiết chỉ có ở hình mũi thì báo, đối xứng thông minh (vẽ đủ hai mạn giữ chỗ lõm một bên), mặt boong thân tàu mỗi mạn theo nét của mạn đó, vùng tam giác của từng chi tiết
- `shipdraw4.test.mjs`: tàu đẹp — nét cong qua mọi điểm, góc sắc, bo góc đúng bán kính, chân khối giữ góc khi bo; mọi loại chi tiết thư viện kín, hướng ra ngoài, đúng cỡ (cần cẩu: cần vươn cao hơn h), xoay / lấy đối xứng; radar quay riêng, cột dàn mang cờ + đèn cột; hình mũi / lái và mặt boong tự sinh; hình mũi ∩ hình lái; nét có `grp` chỉ ghép đúng khối; chân khối hạ ngập boong; cửa kính, nóc màu boong (màu tuyến tính), số hiệu mạn đúng chiều hai bên
- `shipdraw5.test.mjs`: khối theo góc 3D — suy góc từ hình chiếu (hộp 8 góc, hình mũi hình thang, mặt boong lục giác 12 góc, hình mạn vát / bậc thang, nửa mặt boong lấy đối xứng), dựng theo `c3` (đúng thể tích, mặt hướng ra ngoài, co giãn theo kích thước tàu), kéo A dính vào B ra mặt tam giác AA1B1, thêm / bỏ cột và tầng góc, làm phẳng mặt, góc đối xứng, đường bao hình chiếu, làm mượt cùng số điểm; bóng góc khuất (mặt phẳng trống ≈ 1, chân vách tối, gầm mái tối, bên trong khối kín không loang ra); gộp lưới cùng kiểu sơn (đủ tam giác, radar / quả neo giữ riêng), bản xa nhẹ hơn, LOD 2 bản
- `cluster.test.mjs`: 52 chi tiết thêm (đủ hình, ô nhập có mặc định, khối con nào cũng quay mặt ra ngoài), phần quay / bánh lái, màu riêng, ẩn chi tiết, cụm (dời, xoay, trả trạng thái, nhân bản khối không lấy nét khối cũ, xếp dãy, sang mạn kia, gom / bỏ), «Của tôi» (đóng gói, co giãn, xoay, lật, kèm `model.lib`), chi tiết theo điểm
- `shipdraw6.test.mjs`: vỏ nhiều mặt cắt (PCHIP không vượt đỉnh, 5 mặt cắt lấy từ vỏ thì vỏ gần như không đổi, nắn một mặt cắt thì vỏ qua đúng điểm, mặt cắt trùng chỗ), khối tròn xoay, ống / dây / lan can nhiều điểm, khối đùn, chữ và vạch sơn bám vỏ
- `shore.test.mjs`: đảo chặn thân tàu — đâm thẳng, dạt theo dòng, lùi ra khi dòng đang ép, hòn nhỏ sát mạn, đặt trong đảo (`buried`), lấn sẵn một phần thì chỉ đi ra được
- `motion.test.mjs`: nhịp sóng, mặt phẳng khớp mặt sóng, lắc dọc vượt độ dốc sóng và nhanh gần gấp đôi ở ×2, ổn định khi khung hình thưa / tua lại; nước tràn boong (`deckflow.js`): ùa vào mũi, chảy về lái, đổ ra mạn, vòng qua thượng tầng, khô dần
- `coast.test.mjs`: đọc đường bộ uốn mọi hướng / kè / bờ đá trên hải đồ tổng hợp (bỏ kinh vĩ, bình độ, chữ), hòn hẹp không thành cột và đúng số tại chấm, số trong ngoặc theo chấm đỉnh, đường ven biển nằm thấp + ta-luy
- `cast.test.mjs`: chiếu cảnh 3D — đóng / mở gói số liệu, tàu, địa hình, cầu bến; nội suy khi mạng trồi sụt (không giật lùi, trễ < 0,2 s), mất kết nối thì đứng lại, bài mới / dời gốc
- `chieu.test.mjs`: máy chủ chiếu `electron/chieu.js` chạy thật trên 127.0.0.1 — mã 6 số, chặn gõ sai, yêu cầu hỏng không làm sập, đẩy số liệu, gói nặng, tối đa 6 màn hình, cổng bận, lọc địa chỉ mạng
- `radar.test.mjs`: hộp quay cạnh / quay góc / vật tròn chỉ hiện mặt quay về radar; tàu, tàu đậu, phao gọn đúng phương vị ở cả vòng 360°; tàu nào cũng thấy ở mọi thang; núi che phía sau; bãi ngập triều; đổi thang quét nhanh; trời quang không có chấm lạ, mưa to < 1,5 % và mờ
- `anchor.test.mjs`: neo — thả / kéo theo cấp riêng từng neo (1 m/s, 2 m/s), thả tự do 3 m/s rồi chậm dần còn 1 m/s khi chạm đáy và không tự dừng, hãm thì xích đứng, kéo hết thì về lỗ; quả neo trong mô hình là khối riêng có gốc ở chỗ nối xích, miệng lỗ neo ở lại trên vỏ
- `fleet.test.mjs`: kho tàu — 17 mẫu đủ loại; mỗi mẫu dựng được mô hình (đỉnh hữu hạn, có buồng lái, mắt, đèn, chỗ treo cờ, dài đúng LOA; chân mỗi khối thượng tầng nằm trên boong hoặc nóc khối dưới; cột, radar vòm, xuồng cần, tời, thông gió… đứng trên một mặt đỡ, không lơ lửng), mớn nước đúng, chiều quay chân vịt để trống, quay trở khớp số nhập ±8 %, không câu nhắc số liệu lạ, quay trở hết lái 120 s không NaN
- `traffic.test.mjs`: tàu khác trên luồng — đường đi A* trong luồng hẹp (đủ sâu suốt đường, lệch về mạn phải, đích trên cạn thì không có đường), đối hướng nơi nước rộng (cả hai sang phải, không va), cắt hướng (tàu nhường vòng sang phải, tàu được nhường giữ hướng), đối hướng với tàu mình, gặp nhau trong luồng hẹp (không mắc cạn, không va, qua được nhau), sinh đủ số tàu không sát tàu mình, chỉ loại được chọn
- `moored.test.mjs`: tàu đậu — cập mạn trái / phải áp sát mép cầu + 4 dây vào cọc bích, cập mạn tàu khác nhiều lớp (lớp ngoài theo tàu trong khi dời), cập lái 2 neo trước mũi, đậu neo 1 neo, lưu file lat/lon mở lại đúng chỗ, theo gốc trôi, tàu mình đâm vào thì có lực đẩy + báo va tàu
- `scenery.test.mjs`: cảnh trên bờ — cây chỉ mọc trên đất cách mép nước, dựng lại quanh chỗ khác thì cây trong vùng chung vẫn đúng chỗ
- `weather.test.mjs`: thời tiết ngẫu nhiên — lặp lại theo hạt giống, giá trị trong khoảng hợp lý, đổi dần, giông hay về chiều / sương mù sáng sớm, sóng gió có độ trễ
- `physics.test.mjs`: tàu mẫu giữ nguyên kết quả quay trở, tàu nhỏ có hộp số khớp đường kính quay trở với sức cản hợp lý, số liệu lạ không ra NaN và có câu nhắc, chiều quay từng chân vịt (2 chiếc ngược chiều thì triệt tiêu), nhắc khi chưa chọn chiều quay
- `places.test.mjs`: file đối tượng hải đồ (đếm cả tàu đậu) — gộp, nhập lại không nhân đôi, trùng tên thì thay, vị trí xuất phát có sẵn theo gốc trôi
- `kap.test.mjs`: georef KAP quy REF theo VN-2000 về WGS-84; KAP ghi WGS-84 hoặc không ghi datum giữ nguyên
- `navlights.test.mjs`: đèn hàng hải COLREG — góc chiếu (thẳng mũi thấy đèn cột + hai đèn mạn, thẳng lái chỉ đèn lái, đèn mạn không thấy từ mạn kia), mép 50 % / tắt, đèn cột và đèn lái nối nhau không hở; mọi mẫu trong kho và tàu pháo mẫu đặt đèn đúng (`checkLights` không lỗi, ≥ 50 m có đèn cột sau); bắt lỗi đèn mạn trước đèn cột / thiếu đèn cột sau / hai đèn cột gần / đèn mạn quá cao; `colregPlan`; thư viện đủ đèn, nhân bản đổi màu đèn mạn, đèn thư viện thay đèn cây chi tiết
- `tide.test.mjs`: thủy triều theo bảng (số liệu tự tạo) — kiểm tra / gộp file (tháng trùng thì thay), trạm chính qua đúng số từng giờ và đỉnh / đáy đúng giờ nước lớn / ròng, liền qua tháng, ngoài số liệu = null; cảng phụ dời giờ và đổi độ cao đúng; pha 2 cảng không nhảy khi đổi cặp cảng; lên / xuống, sức dòng mạnh nhất giữa hai con nước
- `heights.test.mjs`: đọc độ cao — nối chữ số bị nét cam cắt ngang (không nối chữ vào nét bờ dài), khối trống không ra số, hòn nhỏ cao có sườn dốc đứng, cờ nghi khi dựng núi (xa đất, cao vô lý; số người dùng sửa không bị nghi), đỉnh hòn không có đường bình độ đặt đúng chấm và cao đúng số
- `chartread.test.mjs`: đất giả (hoa la bàn hồng, viền chữ số, vết ố) bị bỏ, hòn tí hon có nét viền còn; đọc hải đồ raster trên hải đồ tổng hợp (chữ số dựng lại từ mẫu, đảo tròn có đường bình độ) — nền xử lý ảnh, số đo sâu (phần lẻ, gạch chân, vị trí), lọc nghi / bãi, núi theo đường bình độ (khoảng cao đều, đỉnh, mép bờ), mặt đáy (mặt phẳng, kẹp theo lớp màu), mặt nước giữa hai hòn gần nhau (theo số đo + độ dốc bờ, không nông giả, đúng số đo, sát bờ về gần 0), luồng nạo vét tô màu sâu hơn hai bên (giữa luồng theo số đo trong luồng, mép luồng ≈ ranh màu, ngoài luồng không quá dải, bãi ngầm lẻ chỉ cục bộ), màu nước từng ô (thứ tự nông → sâu, viền răng cưa quanh chữ không tính), dải độ sâu từng màu, đường đẳng sâu (dò nét cong, bỏ lưới kinh vĩ thẳng, giá trị 10 m theo số đo hai bên, mặt nước đi qua đúng mức, không tách được thì bỏ), dựng cả tờ

## Local Contracts

- Tên tệp `*.test.mjs`; chỉ import module thuần (không DOM; `localStorage` giả lập trong test được)
- Không đưa hải đồ thật vào thư mục này; dữ liệu mẫu phải tự sinh hoặc là phạm vi công cộng

## Work Guidance

## Verification

- `cd app && npm test` — tất cả phải `pass`

## Child DOX Index

- Không có
