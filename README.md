# Mô phỏng điều động tàu 3D

Phần mềm mô phỏng 3D dành cho **người điều động tàu** (không phải người lái), chạy offline trên Windows.
Bản thử nghiệm v0.5.12 — 0.5.12: **bờ biển giống thực địa hơn** — hòn, đảo đúng độ cao (hết hòn thành cột, đỉnh không vượt số ghi trên hải đồ; số trong ngoặc tự gắn đúng hòn), chân bờ cát / đá, đá ven bờ theo ký hiệu hải đồ, vệt ướt theo triều, bọt sóng vỗ, vách đá, bụi cây; app đọc thêm **đường bộ** và **kè / mép cảng** trên hải đồ để dựng đường ven biển, nhà dọc đường, bãi cảng. 0.5.11: **radar hết hiện hoa la bàn, đường kẻ và chữ in trên hải đồ** (nét in hồng tím, viền chữ số trước bị đọc nhầm là đất, có chỗ còn báo mắc cạn giả giữa biển); **nhiễu radar giảm hẳn**: chỉ còn chút nhiễu sóng sát tàu và lấm tấm khi mưa; tờ đã nạp tự dựng lại chạy nền, tờ gần tàu trước. 0.5.10: **chiếu cảnh 3D sang TV và / hoặc máy tính bảng** (nút «Chiếu 3D»): laptop thành bàn điều khiển với hải đồ, radar to hơn, TV (dây HDMI) và Pad (mở bằng Chrome, quét mã QR) chỉ hiện cảnh 3D, mỗi màn hình chọn góc nhìn riêng từ laptop; Pad tự vẽ nên mượt, không cần Internet; xem mục «Chiếu sang TV / Pad». 0.5.9: **đảo là rào chắn** (va vào đảo thì tàu dừng, phát báo động, bài vẫn chạy; đặt điểm xuất phát trong đảo thì «Mắc bẫy rồi nhé!»); **sóng và lắc** nhanh gấp đôi (chỉnh được ở Cài đặt, giờ bài và tốc độ tàu không đổi), tàu lắc dọc có quán tính, sóng đánh lên boong, trùm mũi, nước tạt kính buồng lái khi sóng to. 0.5.8: số liệu tàu mục tiêu (phương vị, khoảng cách, hướng, tốc độ, CPA, TCPA) nằm ở ô dưới mặt radar, không che hải đồ; bỏ góc nhìn «Nhìn về lái». 0.5.7: **radar giống thật hơn** — mỗi tia chỉ dội lại từ mặt mà sóng chiếu tới: thấy mạn tàu, mép cầu, viền bờ quay về phía mình, sau núi và sau tàu cao thì khuất; tàu nào trong vòng quét cũng hiện ở mọi thang; sửa lỗi tàu và phao ở nửa phía Tây kéo thành dải cung tròn; bớt nhiễu sóng ở thang gần. 0.5.6: **vẽ tàu 3D sát bản vẽ hơn** — nắn vỏ tàu theo nhiều mặt cắt (app tạo sẵn 5 sườn, kéo từng điểm ngay trên vỏ); vẽ thẳng trên 3D: khối tròn xoay, ống / dây theo điểm, lan can theo đường bấm, khối đùn theo đường bao; tên tàu ở mũi, mạn, lái và vạch sơn dọc / chéo bám theo vỏ; ảnh bản vẽ phủ mờ lên mô hình 3D để kéo khối cho khớp nét; kéo mượt cả với tàu hàng trăm chi tiết; chuột phải kéo để dời khung nhìn 3D. 0.5.5: **vẽ tàu 3D nhiều chi tiết hơn** — thư viện thêm 52 chi tiết (radar, vòm, tháp cột, đồ boong, cửa lá chớp, cửa sổ cả dãy, xuồng RIB, giá bè, cần cẩu, ống khói vuông, trực thăng, sàn bay, chân vịt, bánh lái quay theo góc lái, cột buồm, buồm, dây…), có ô tìm và ảnh nhỏ khi rê chuột; tô **màu riêng** từng khối, từng chi tiết; chọn nhiều món (Ctrl + bấm hoặc Shift + kéo khung), **gom cụm** rồi dời, xoay, nhân bản, lật sang mạn kia, xếp dãy cách đều; **«Lưu vào thư viện»** để dùng lại cụm của mình cho tàu khác. 0.5.4: **thủy triều theo bảng** — nhập file thủy triều ở tab 4 (trạm Hòn Dấu và các cảng phụ, nhập thêm tháng sau được), app tự tính mực nước theo ngày giờ bài tập và chỗ tàu đang ở (pha hai cảng gần nhất), tab 4 có đồ thị triều 24 giờ tại vị trí xuất phát, tab 3 ghi mực nước, đang lên / xuống và con nước kế tiếp; độ sâu dưới ky, mắc cạn, bãi lộ, cảnh 3D đều theo triều đó. 0.5.3: **đèn hành trình đúng COLREG 1972** — đèn cột 225°, đèn mạn 112,5°, đèn lái 135°, nhìn từ phía nào thấy đúng đèn đó (cả tàu mình lẫn tàu khác), mọi tàu mẫu đặt đèn đúng vị trí (đèn cột sau cao hơn, đèn mạn không trước đèn cột…), thư viện vẽ tàu có sẵn các đèn hàng hải và app báo ngay khi đặt đèn sai quy tắc; **độ sâu**: đọc được tờ quét nhạt (Bạch Long Vĩ), sửa lỗi đọc số lẻ nhỏ thành số nguyên (3₇ trước đọc thành 37), đọc ký hiệu đá ngầm «+»; hòn nhỏ mà cao dựng vách dốc đứng. 0.5.2: **đọc độ cao đảo / hòn tốt hơn hẳn** (mẫu chữ đứng gom từ hải đồ thật; chấm đỉnh ở bốn phía quanh số; số trong ngoặc có phần lẻ như (3.4); số sát tên hòn vẫn đọc, tên «H.» không còn đọc nhầm thành số; chữ số bị đường bình độ cam cắt ngang được nối lại) — trên các vùng kiểm tra đọc đúng 88 % (bản cũ 18 %), không đọc sai số nào; độ cao nghi sai cũng hiện vòng vàng nhấp nháy, đi lần lượt bằng «‹ Trước · Sau ›», thẻ ghi lý do; hòn không có đường bình độ dựng đỉnh đúng chỗ chấm độ cao; tờ đã đọc tự đọc lại độ cao (giữ số đo sâu và chỗ bạn đã sửa). 0.5.1: **sửa khối trên 3D theo từng góc** (khối hộp đủ 8 góc, lục giác 12 góc…, kéo góc nào cũng được; kéo góc dính vào góc khác thành mặt tam giác; đối xứng hai mạn, Alt để dời một góc; bấm đúp lên cạnh thêm góc, «Làm phẳng mặt», gõ tọa độ góc), kéo mượt (chỉ dựng lại khối đang kéo), **bóng góc khuất** trên mọi tàu, thư viện thêm nhóm **Vũ khí** (Pháo AK-176, AK-630, AK-230, Pháo 25mm, 37mm, Súng 12,7mm, 14,5mm — hình đơn giản theo kích thước tổng thể), vòm VSAT, cửa ra vào, cửa sổ tròn, thang dọc; tàu khác / tàu đậu ở xa dùng bản nhẹ để chạy mượt hơn. Giai đoạn 5: **tàu khác chạy trên luồng** (xà lan tự hành, tàu cá, vài tàu hàng nhỏ) theo chỗ đủ sâu cho mớn từng tàu, đi bên phải luồng và **tự tránh va theo COLREG** (đối hướng cùng sang phải, cắt hướng tàu thấy tàu kia bên phải nhường, tàu vượt nhường, tàu đang đánh cá được nhường, tàu nhỏ không cản tàu lớn trong luồng hẹp), có kéo còi khi đổi hướng, còi sương mù, đèn hàng hải đúng góc chiếu ban đêm, hiện trên radar / hải đồ nhỏ (bấm vào để xem CPA / TCPA), va chạm có báo, xem lại được. Giai đoạn 4: app tự đọc số độ sâu, độ cao núi và đường bình độ trên hải đồ KAP để dựng mặt đáy và núi đúng như hải đồ (viền đảo theo đúng nét bờ). 0.4.1–0.4.2 sửa cách nội suy độ sâu giữa các số đo: hết vùng nông giả giữa các hòn gần nhau; mỗi vùng màu nước (xanh đậm 0–2 m, xanh nhạt 2–5 m, trắng > 5 m) chỉ nội suy từ số đo cùng màu, nên luồng nạo vét tô màu sâu hơn hai bên theo đúng số đo trong luồng. 0.4.3: điểm nghi đọc sai hiện bằng vòng vàng nhấp nháy (thấy cả khi thu nhỏ), nút «‹ Trước · Sau ›» đưa hải đồ tới từng điểm để sửa; tờ bạn bấm đọc độ sâu được làm ngay, các tờ đang chờ ghi rõ thứ tự. 0.4.4: app đọc thêm đường đẳng sâu (5, 10, 20 m…) trên hải đồ, giá trị suy từ số đo hai bên, nên mặt đáy giữa các số đo bám đúng hình đường đẳng sâu; mở file đối tượng có tàu thì kho tàu cập nhật ngay. Giai đoạn 3 đã có: vẽ mô hình tàu từ sơ đồ, cờ trên tàu, dữ liệu cảng nạp từ file, vệt nước sau tàu, cây / nhà trên bờ, kho tàu, tàu đậu ở cảng.

## Các phần chính

| Tab | Nội dung |
|---|---|
| 1 · Thông số tàu | **Kho tàu**: chọn loại → tên tàu là nạp luôn làm tàu điều động (có sẵn 17 tàu mẫu chung chung: tàu hàng 50 m, tàu hàng có cẩu 90 m, tàu container 100 m, tàu dầu 70 m, tàu khách 40 m, tàu lai 30 m, tàu pháo 62 m, tàu tên lửa 50 m, tàu phóng lôi 35 m, tàu tuần tra 45 m, tàu hộ vệ 100 m, tàu đổ bộ 80 m mũi bằng cầu dẫn, tàu đổ bộ 100 m cửa mũi hai cánh, xà lan tự hành 45 m / 60 m, tàu cá vỏ gỗ 18 m, tàu cá vỏ thép lưới kéo 26 m), tàu tự vẽ thì «Lưu vào kho» để dùng lại; kích thước, mớn nước, máy (1–4 máy, chân vịt FPP/CPP, chiều quay từng chân vịt, tỷ số hộp số), bảng nấc máy (app tự hiệu chỉnh cho khớp tốc độ từng nấc và đường kính quay trở, nhắc khi số liệu bất thường), bánh lái, neo, dây buộc, diện tích hứng gió; **vẽ tàu từ sơ đồ** trên bàn vẽ 3 hình chiếu (mạn · mặt boong · nhìn từ mũi / lái cùng tỷ lệ, vạch gióng, thước kiểu CAD: bắt dính, vẽ thẳng, gõ số; ảnh / PDF sơ đồ làm nền, dò viền tự động): app giao 3 hình chiếu thành mô hình 3D, sửa được ngay trên 3D: mỗi góc khối một điểm nắm (A, B, C… tầng dưới A1, B1…; kéo góc dính vào góc khác thành mặt tam giác, đối xứng hai mạn, Alt dời một góc, bấm đúp lên cạnh thêm góc, chuột phải bỏ cạnh, «Làm phẳng mặt», gõ tọa độ), bàn vẽ 2D tự khớp theo; dời khối, xem thẳng từ trên / mạn / mũi, có hoàn tác / làm lại; nét thẳng hoặc cong mềm, bo góc theo bán kính; hình nhìn từ mũi / lái (và hình chiếu còn thiếu) tự sinh, kéo điểm là thành nét thật; thư viện chi tiết theo nhóm, đặt trên 3D (cột dàn lưới, radar quay, vòm radar, vòm VSAT, ăng-ten, bè, neo, tời, cột bích, đèn pha, còi, cầu thang nghiêng, thang dọc, cửa ra vào, cửa sổ tròn — gắn lên vách, ống khói, tháp pháo, Pháo AK-176, AK-630, AK-230, Pháo 25mm, 37mm, Súng 12,7mm, 14,5mm — xoay nòng, góc ngóc, giá phóng, xuồng, cần cẩu hàng, nắp hầm hàng, container, ống phóng lôi, cửa mũi / cầu dẫn, đường ống boong, đệm va, cột đơn, ống thông gió, cần hạ xuồng, ống phóng mồi bẫy, thùng boong, cột cờ mũi / lái, tấm chắn sóng, cầu chằng container); màu vỏ / thượng tầng / boong / dải đường nước, nóc tầng màu boong, số hiệu mạn, cửa kính, lan can nóc tầng, ánh sáng phản chiếu bầu trời, bóng đổ và bóng góc khuất — buồng lái, đèn, hứng gió theo mô hình; cờ trên cột cao nhất (cờ Tổ quốc + cờ Hải quân, chỉ cờ Tổ quốc, hoặc không treo) |
| 2 · Cảng & luồng | Kho hải đồ `.kap` và PDF: các tờ ghép liền mạch theo tọa độ như OpenCPN (tờ tỷ lệ lớn nằm trên, kéo / phóng to thu nhỏ mượt), tìm tờ theo tên / tọa độ, lưới kinh vĩ để kiểm tra, chọn datum và dời tay cho từng tờ; **độ sâu đọc từ hải đồ**: nạp tờ KAP xong app tự đọc (chạy nền, khoảng 1 phút một tờ) các số đo sâu (cả chữ số lẻ, độ cao bãi cạn gạch chân), độ cao núi (chấm cạnh số = đỉnh, số trong ngoặc = độ cao cả hòn) và đường bình độ, rồi dựng mặt đáy, bãi và núi; số nghi đọc sai (lệch hẳn các số xung quanh) tô cam và chưa dùng; công cụ «Độ sâu đọc được» để xem, sửa, thêm, xóa từng điểm (điểm nghi sai: vòng vàng, đi lần lượt bằng «Sau ›») — sửa xong app tự dựng lại; tờ bấm đọc được làm ngay, tờ chờ ghi thứ tự trong hàng; cầu bến, cọc bích, đèn / phao / tiêu (chớp nhóm), tuyến đi, vị trí xuất phát (lưu theo tọa độ WGS-84); **tàu đậu ở cảng**: chọn tàu trong kho, cập mạn trái / phải, cập lái (2 neo mũi), cập mạn tàu khác (nhiều lớp), đậu neo; dây buộc sửa từng cái; neo kéo để dời (xích dài / ngắn theo), xóa, thả lại; kéo để dời; lưu ra / mở từ file đối tượng (kèm tàu đậu và mô hình tàu) để chép sang máy khác; nút «Về tàu» |
| 3 · Điều động | Buồng lái 3 cửa sổ gắn trên tàu (kéo chuột để quay đầu nhìn sang); cảnh 3D có vệt nước sau lái, sóng mũi, nước sủi khi lùi, bụi nước và nước tràn boong mũi khi sóng to, cây / nhà / kho trên bờ (đèn nhà ban đêm), quầng sáng và vệt phản chiếu của đèn phao; tàu đậu nhấp nhô theo sóng (cả trên hải đồ nhỏ, radar; chạm vào là va chạm, đưa dây sang cọc bích tàu đậu được); tàu khác chạy trên luồng và tránh va (hải đồ nhỏ có véc-tơ 6 phút, radar có tiếng dội; bấm vào tàu trên radar / hải đồ nhỏ để xem phương vị, khoảng cách, hướng, tốc độ, CPA / TCPA; đâm vào thì báo «VA CHẠM XÀ LAN / TÀU CÁ / TÀU HÀNG»); radar (tới 24 Hl, EBL/VRM), hải đồ nhỏ, khẩu lệnh lái tiếng Việt, tay chuông máy, vô lăng, neo (mỗi neo chọn tốc độ tời cấp 1 / cấp 2 cho thả và kéo, thả tự do; quả neo 3D rơi theo xích, nằm đáy, kéo lên về đúng chỗ cũ), dây, đèn hành trình, còi theo COLREG, chuông, báo động |
| 4 · Môi trường & kịch bản | Ngày, giờ bắt đầu; **thủy triều**: nhập file thủy triều (bảng trạm chính + cảng phụ) để app tự tính theo ngày giờ và vị trí, đồ thị 24 giờ có nước lớn / nước ròng; tháng chưa có bảng thì dùng triều nhập tay; gió, dòng chảy, sóng (độ cao, hướng, bước sóng), tầm nhìn; hoặc thời tiết «Ngẫu nhiên»: app tự đổi nắng, mây, mưa, giông (có sấm sét), sương mù theo thời gian chạy bài; ánh sáng xem thử (theo giờ / ngày / hoàng hôn / đêm), sương mù dày; vị trí xuất phát có sẵn; **tàu khác trên luồng**: số tàu (tắt / ít 3 / vừa 6 / nhiều 10) và loại tàu (xà lan, tàu cá, tàu hàng nhỏ), đổi là áp dụng ngay |
| 5 · Xem lại | Phát lại bài tập 2D / 3D, đồ thị, xuất video |

Mô hình chuyển động: kiểu MMG 3 bậc tự do (thân tàu, chân vịt, bánh lái), có squat, hiệu ứng bờ, chân vịt kéo lái, gió, dòng chảy, sóng.

Tọa độ: toàn app dùng WGS-84. Hải đồ VN-2000 (ghi trong file KAP, hoặc chọn khi nạp PDF) được chuyển sang WGS-84 theo tham số EPSG:6960. Độ sâu, radar, địa hình 3D ghép từ mọi tờ đã nạp; ngoài vùng hải đồ là biển trống sâu 30 m. Tờ KAP đã đọc số thì độ sâu theo số đo sâu trên hải đồ (nội suy giữa các số đo cùng vùng màu nước, giữ trong dải độ sâu của màu đó — dải app tự suy từ số đo của từng tờ —, sát bờ về 0 m và sát ranh màu về độ sâu ở ranh theo độ dốc suy từ các số đo gần đó), độ cao tính từ số 0 hải đồ; tờ chưa đọc / PDF thì độ sâu theo màu.

Nạp hải đồ PDF: tab 2 → «Thêm hải đồ PDF…», nhập tỷ lệ, chọn datum, phóng sát và bấm vào 2–4 giao điểm lưới kinh vĩ rồi gõ tọa độ in ở mép, bấm các góc khung trong để cắt lề, xem sai số rồi nạp.

Phím tắt ở tab 3: **phím cách** chạy / tạm dừng · **← / →** đánh lái từng nấc · **↑ / ↓** tăng / giảm một nấc máy.

## Chiếu sang TV / Pad

Laptop là trung tâm điều khiển, TV và Pad chỉ hiện cảnh 3D. Dùng một trong hai hoặc cả hai cùng lúc, bấm nút **Chiếu 3D** ở góc trên.

- **TV**: cắm dây HDMI, bấm **Win + P** chọn **Mở rộng**, rồi **Chiếu 3D → Chiếu**.
- **Pad**: cho Pad và laptop vào chung một Wi-Fi (máy nào có mục «Chia sẻ kết nối qua USB» thì cắm dây cũng được), rồi **Chiếu 3D → Bật**, quét mã QR bằng Pad (mở bằng Chrome), chạm một lần để phóng toàn màn hình. Lần đầu Windows hỏi quyền mạng thì tích cả hai ô và bấm **Cho phép**. Pad tự tắt màn hình thì tăng thời gian chờ trong phần cài đặt của Pad.
- Góc nhìn, hướng nhìn, độ nét của từng màn hình chỉnh ở thanh trên cùng tab 3. Đang chiếu thì sang tab khác bài vẫn chạy (trừ tab 5). Rút dây hay tắt chiếu thì cảnh 3D về lại laptop, bài không bị ngắt.
- Mở app bằng trình duyệt (không phải `.exe`) thì chỉ chiếu được TV, bằng cửa sổ phụ kéo sang màn hình kia.
- Pad chỉ xem, không lái được; ai không có mã 6 số trong địa chỉ thì không vào được.

## Cấu trúc thư mục

```
app/        mã nguồn chính (JavaScript, three.js, pdf.js) → đóng thành 1 file HTML
  src/      physics.js (mô hình tàu), world.js (môi trường, neo, dây), view3d.js (3D), radar.js,
            geo/ (phép chiếu, datum, tọa độ), charts/ (đọc KAP / PDF, georef, kho hải đồ),
            render/ (vẽ hải đồ WebGL2), depth/ (độ sâu nhiều tờ), shipdraw/ (vẽ tàu từ sơ đồ),
            chartread/ (đọc số đo sâu, độ cao, đường bình độ trên hải đồ raster → mặt đáy, núi),
            weather.js (thời tiết ngẫu nhiên), wake.js (vệt nước), scenery.js (cây / nhà trên bờ),
            shorescape.js (chân bờ, vách đá, đường bộ, kè trong 3D),
            fleet.js (kho tàu), moored.js / moored3d.js (tàu đậu ở cảng),
            cast.js / cast_client.js / ui_cast.js (chiếu cảnh 3D sang TV, Pad),
            windage.js, ui_*.js (giao diện)
electron/   vỏ Electron để đóng gói thành file .exe chạy luôn (portable); chieu.js: máy chủ nội bộ để chiếu sang TV, Pad
```

## Tự build

Cần Node.js 18 trở lên.

```bash
cd app
npm install
npm run build          # tạo app/dist/MoPhongDieuDongTau.html (mở bằng Chrome / Edge là chạy)
npm test               # chạy unit test

# đóng gói .exe cho Windows
cp dist/MoPhongDieuDongTau.html ../electron/index.html
cd ../electron
npm install
npx electron-builder --win portable --x64   # tạo electron/dist/MoPhongDieuDongTau-0.5.12.exe
```

File `.exe` chưa có chữ ký số: lần đầu mở, nếu Windows chặn thì bấm **More info → Run anyway**.

## Lưu ý

- Kho mã **không kèm hải đồ** (file `.kap`, `.pdf`) vì đó là dữ liệu có bản quyền của đơn vị phát hành hải đồ. Khi chạy, nạp hải đồ của mình ở tab 2.
- Kho mã cũng không kèm sơ đồ hay mô hình tàu thật. Mẫu «tàu pháo» trong app là mẫu chung chung tự dựng; sơ đồ tàu của mình nạp và vẽ ngay trên máy, có thể xuất file `.mohinh.json` để chép sang máy khác.
- Dữ liệu cảng thật (cầu bến, phao, tuyến vào) không đưa vào kho mã; dùng file đối tượng `.json` nạp ở tab 2.
- Bảng thủy triều cũng không đưa vào kho mã; dùng file thủy triều `.json` nhập ở tab 4 (mở nhầm ở «Mở từ file…» tab 2 thì app cũng tự nhận).
- Dữ liệu (tàu, kho hải đồ, bài tập) lưu ngay trong máy, không gửi đi đâu. Dữ liệu của bản 0.1 được chuyển sang tự động ở lần mở đầu tiên.

## Giai đoạn tiếp theo

- Giai đoạn 5 (0.5.x): các tàu khác — tàu lai, tàu trên luồng, tàu đậu sẵn ở bến, tình huống tránh va.
