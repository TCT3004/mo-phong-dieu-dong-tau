# DOX framework

- DOX is highly performant AGENTS.md hierarchy installed here
- Agent must follow DOX instructions across any edits

## Core Contract

- AGENTS.md files are binding work contracts for their subtrees
- Work products, source materials, instructions, records, assets, and durable docs must stay understandable from the nearest applicable AGENTS.md plus every parent AGENTS.md above it

## Read Before Editing

1. Read the root AGENTS.md
2. Identify every file or folder you expect to touch
3. Walk from the repository root to each target path
4. Read every AGENTS.md found along each route
5. If a parent AGENTS.md lists a child AGENTS.md whose scope contains the path, read that child and continue from there
6. Use the nearest AGENTS.md as the local contract and parent docs for repo-wide rules
7. If docs conflict, the closer doc controls local work details, but no child doc may weaken DOX

Do not rely on memory. Re-read the applicable DOX chain in the current session before editing.

## Update After Editing

Every meaningful change requires a DOX pass before the task is done.

Update the closest owning AGENTS.md when a change affects:

- purpose, scope, ownership, or responsibilities
- durable structure, contracts, workflows, or operating rules
- required inputs, outputs, permissions, constraints, side effects, or artifacts
- user preferences about behavior, communication, process, organization, or quality
- AGENTS.md creation, deletion, move, rename, or index contents

Update parent docs when parent-level structure, ownership, workflow, or child index changes. Update child docs when parent changes alter local rules. Remove stale or contradictory text immediately. Small edits that do not change behavior or contracts may leave docs unchanged, but the DOX pass still must happen.

## Hierarchy

- Root AGENTS.md is the DOX rail: project-wide instructions, global preferences, durable workflow rules, and the top-level Child DOX Index
- Child AGENTS.md files own domain-specific instructions and their own Child DOX Index
- Each parent explains what its direct children cover and what stays owned by the parent
- The closer a doc is to the work, the more specific and practical it must be

## Child Doc Shape

- Create a child AGENTS.md when a folder becomes a durable boundary with its own purpose, rules, responsibilities, workflow, materials, or quality standards
- Work Guidance must reflect the current standards of the project or user instructions; if there are no specific standards or instructions yet, leave it empty
- Verification must reflect an existing check; if no verification framework exists yet, leave it empty and update it when one exists

Default section order:
- Purpose
- Ownership
- Local Contracts
- Work Guidance
- Verification
- Child DOX Index

## Style

- Keep docs concise, current, and operational
- Document stable contracts, not diary entries
- Put broad rules in parent docs and concrete details in child docs
- Prefer direct bullets with explicit names
- Do not duplicate rules across many files unless each scope needs a local version
- Delete stale notes instead of explaining history
- Trim obvious statements, repeated rules, misplaced detail, and warnings for risks that no longer exist

## Closeout

1. Re-check changed paths against the DOX chain
2. Update nearest owning docs and any affected parents or children
3. Refresh every affected Child DOX Index
4. Remove stale or contradictory text
5. Run existing verification when relevant
6. Report any docs intentionally left unchanged and why

> DOX framework © 2026 Agent Zero — MIT License (`LICENSE-DOX`), https://github.com/agent0ai/dox

## Project

- Mô phỏng điều động tàu 3D cho **người điều động** (không phải người lái), offline, Windows
- JavaScript ES modules + three.js + pdf.js, bundle bằng esbuild thành **1 file HTML**; Electron bọc thành `.exe` portable
- Giai đoạn 1 xong (v0.1.0). Giai đoạn 2 xong (v0.2.0): hải đồ liền mạch kiểu OpenCPN (quilting), mét thế giới + gốc trôi, kho hải đồ KAP / PDF, độ sâu ghép nhiều tờ
- Giai đoạn 3 đang làm: 0.3.0 nấc lái theo góc lái tối đa, thời tiết ngẫu nhiên; 0.3.1 vẽ tàu từ sơ đồ (dò viền + chấm tay, chọn chi tiết nhiều nấc, đo kích thước, tự suy hình chiếu thiếu); 0.3.2 cờ trên tàu, ánh sáng / sương mù sang tab 4, nút «Về tàu» tab 2, file đối tượng hải đồ + vị trí xuất phát có sẵn, dữ liệu cảng thật dựng từ hải đồ (giao riêng, không commit); 0.3.3 tỷ số hộp số, câu nhắc số liệu tàu lạ, sửa quay trở ra NaN; 0.3.4 bàn vẽ 3 hình chiếu + thước CAD, 3D giao 3 hình chiếu, chiều quay từng chân vịt; 0.3.5 sửa trên 3D + hoàn tác, đối xứng thông minh, buồng lái 3 ô gắn trên tàu (quay đầu thì cụm ô trượt); 0.3.6 tàu đẹp giống thật: mặt mượt (pháp tuyến theo góc gãy, nét cong mềm, bo góc, chân khối ngập boong), màu + số hiệu mạn + cửa kính, ánh sáng PBR + bóng đổ, thư viện chi tiết đặt trên 3D, điểm nắm hai đầu khối, hình mũi / lái tự sinh; 0.3.7 neo: quả neo 3D rơi theo xích, nằm đáy, thu về đúng chỗ cũ; tời cấp 1 / cấp 2 riêng từng neo; thả tự do; 0.3.8 cảnh: vệt nước sau lái (vệt chân vịt + hai cánh sóng Kelvin), sóng mũi, nước sủi ở lái khi lùi, cây / nhà / kho trên bờ dựng từ đất hải đồ (đèn nhà ban đêm), quầng sáng + vệt phản chiếu của đèn phao ban đêm; 0.3.9 kho tàu (12 mẫu chung chung chạy được + tàu người dùng lưu, chọn loại → tên ở tab 1), tàu đậu ở cảng (tab 2: cập mạn trái / phải, cập lái 2 neo, cập mạn tàu khác nhiều lớp, đậu neo; dây + neo sửa được; khi chạy có 3D nhấp nhô, hải đồ nhỏ, radar, va chạm, đưa dây sang tàu đậu); 0.3.10 sửa theo góp ý: tàu đậu không còn «sàn» dưới tàu, trước cầu bến / dưới tàu đậu là nước, lan can khép kín ở mũi, ô dây buộc gọn và đọc rõ, hướng mũi tàu đậu chỉnh lệch được, mở vẽ tàu theo đúng tàu đang dùng, tàu mẫu thêm nhiều chi tiết (vách nghiêng, sàn đi lại, mái che, ống khói, cột radar, xuồng + cần, tời, thông gió, mồi bẫy…), cảnh báo neo trôi xuống dưới các ô neo; 0.3.11 đáy thân tàu kín, thượng tầng tự chồng tầng (test chống lơ lửng), 2 kiểu tàu đổ bộ (mũi bằng cầu dẫn, cửa mũi hai cánh), kéo / xóa neo tàu đậu, hộp thoại của app thay hộp thoại Windows
- Giai đoạn 4 đang làm: 0.4.0 đọc hải đồ KAP raster — số đo sâu (cả phần lẻ, độ cao bãi cạn), độ cao núi (chấm / ngoặc), đường bình độ → núi; mặt đáy theo số đo sâu, viền đất / bãi / nước đúng từng điểm ảnh; xem / sửa / thêm điểm ở tab 2; địa hình 3D theo độ cao thật, lưới rất mịn quanh tàu; 0.4.1 nội suy mặt nước theo số đo sâu + độ dốc bờ (hết nông giả giữa các hòn gần nhau, tờ đã đọc tự dựng lại mặt nước); 0.4.2 chia vùng theo màu nước (dải độ sâu tự suy từ số đo, luồng nạo vét theo số đo trong luồng, tờ đã đọc tự lấy màu nước và dựng lại mặt nước); 0.4.3 điểm nghi đọc sai hiện rõ (vòng vàng nhấp nháy, thấy cả khi thu nhỏ, nút «‹ Trước · Sau ›», chỉ hiện điểm nghi), hàng chờ đọc độ sâu (tờ người dùng bấm làm ngay, ghi thứ tự chờ, quá 10 phút không tiến triển thì báo lỗi); 0.4.4 đọc đường đẳng sâu trên hải đồ KAP (giá trị suy từ số đo hai bên, góp vào nội suy mặt nước, tờ đã đọc tự lấy từ ảnh), mở file đối tượng thì kho tàu cập nhật ngay
- Giai đoạn 5 đang làm: 0.5.0 tàu khác chạy trên luồng (xà lan tự hành, tàu cá, tàu hàng nhỏ — mẫu chung chung trong kho tàu), đường đi A* theo chỗ đủ sâu cho mớn, đi bên phải luồng; tránh va COLREG (CPA / TCPA, vai trò nhường / được nhường, chọn đổi hướng / giảm tốc không mắc cạn, luồng hẹp thì khoảng qua nhau nhỏ lại); còi khi đổi hướng, còi sương mù; 3D có đèn hàng hải đúng góc chiếu + đèn đánh cá, vệt nước; hải đồ nhỏ, radar, chọn mục tiêu xem CPA / TCPA; va chạm với tàu mình; ghi + xem lại; tab 4 chọn số tàu / loại tàu; 0.5.1 khối thượng tầng sửa trên 3D theo từng góc (app suy góc từ 3 hình chiếu; hộp 8 góc, lục giác 12 góc; kéo góc dính vào góc khác thành mặt tam giác; đối xứng, Alt dời một góc; thêm / bỏ góc, làm phẳng mặt, gõ tọa độ; bàn vẽ 2D khớp theo), kéo mượt (chỉ dựng lại khối đang kéo), bóng góc khuất mọi tàu, thư viện theo nhóm + nhóm «Vũ khí» (Pháo AK-176, AK-630, AK-230, 25mm, 37mm, Súng 12,7mm, 14,5mm), vòm VSAT, cửa ra vào, cửa sổ tròn, thang dọc; tàu khác / tàu đậu gộp lưới + bản xa (LOD); 0.5.2 đọc độ cao đảo / hòn bằng mẫu chữ đứng từ hải đồ thật (chấm đỉnh bốn phía, ngoặc có phần lẻ, số sát tên hòn, nối chữ bị đường bình độ cam cắt), độ cao nghi sai có vòng vàng + «‹ Trước · Sau ›», đỉnh hòn không bình độ đặt đúng chấm, tờ cũ tự đọc lại độ cao; 0.5.3 đèn hành trình đúng góc chiếu COLREG 1972 (tàu mình, tàu khác; mờ ở mép theo Phụ lục I), vị trí đèn mọi tàu mẫu đúng COLREG (kiểm bằng test), đèn hàng hải trong thư viện vẽ tàu + cảnh báo «Đèn (COLREG)» khi đặt sai, thân đèn + tấm chắn trên 3D; tờ quét nhạt đọc được số đo sâu, chữ số lẻ nhỏ gần ngang hàng (trước đọc 3₇ thành 37), số dính nhau, «1» giả trên kinh tuyến; ký hiệu đá «+»; hòn nhỏ cao vách dốc đứng; tờ cũ tự đọc lại giữ chỗ người dùng sửa / thêm / xóa; 0.5.4 thủy triều theo bảng: nhập file thủy triều ở tab 4 (Hòn Dấu + 21 cảng phụ, nhiều tháng, nhập thêm tháng sau), app tự tính triều theo ngày giờ bài và chỗ tàu (pha 2 cảng gần nhất), «Ngày bài tập», đồ thị triều 24 giờ tại vị trí xuất phát, tab 3 ghi mực nước, lên / xuống, con nước kế tiếp; 0.5.5 thư viện vẽ tàu thêm 52 chi tiết (nhóm mới «Buồm, dây», «Máy bay», «Dưới nước»), tìm + ảnh nhỏ, màu riêng từng khối / chi tiết, chọn nhiều món, gom cụm, xếp dãy, «Lưu vào thư viện» («Của tôi»); 0.5.6 vỏ tàu nắn theo nhiều mặt cắt, vẽ thẳng trên 3D (khối tròn xoay, ống / dây, lan can, khối đùn), tên tàu + vạch sơn trên vỏ, bản vẽ phủ mờ trong 3D, kéo mượt với tàu nhiều chi tiết; 0.5.7 radar dò tia: chỉ hiện mặt sóng chiếu tới, sau lưng khuất, tàu nào trong vòng quét cũng thấy ở mọi thang, hết vệt cung tròn, bớt nhiễu sóng ở thang gần; 0.5.8 số liệu mục tiêu xuống ô dưới radar, bỏ góc nhìn «Nhìn về lái»; 0.5.9 đảo / bờ là rào chắn cứng (`shore.js`: chạm là dừng, báo động chung, bài chạy tiếp; công thức vật lý và mắc cạn giữ nguyên), đặt điểm xuất phát trong đảo thì hộp «Mắc bẫy rồi nhé!» + «Chọn lại», tàu đứng im không nhận lệnh; nhịp sóng và lắc ×2 bằng đồng hồ sóng riêng, lắc dọc có quán tính, bụi nước, nước tràn boong mũi, nước tạt kính buồng lái, bọt trắng đỉnh sóng loang tự nhiên (trước là sọc đều); 0.5.10 «Chiếu 3D»: TV (HDMI) và / hoặc Pad (Chrome, quét mã QR) chỉ hiện cảnh 3D, laptop thành bàn điều khiển; laptop chỉ gửi số liệu, mỗi màn hình tự vẽ bằng mã 3D của app (không truyền hình ảnh); 0.5.11 đất giả trên hải đồ (hoa la bàn, đường cáp in hồng tím, viền chữ số, vết ố) không còn hiện trên radar / thành chỗ cạn, giữ hòn tí hon có nét viền; radar rất ít nhiễu; tờ cũ tự dựng lại không đọc lại số, tờ gần tàu trước; 0.5.12 bờ biển giống thực địa: độ cao đảo / hòn hợp lý, số trong ngoặc gắn đúng hòn (tìm theo mm trên giấy, dùng chấm đỉnh), đọc đường bộ / kè / bờ đá từ hải đồ, 3D có chân bờ, vách đá, đá ven bờ, vệt ướt, bọt sóng, đường ven biển nằm thấp, nhà dọc đường
- Lộ trình: số đo sâu chữ đứng (nguồn khác); giai đoạn 5 còn tàu lai (người dùng để sau); bảng triều 2027: người dùng gửi ảnh sau, chép thành một file thủy triều riêng đủ 12 tháng
- Không làm: đọc số độ sâu trên hải đồ PDF vector; đọc ký hiệu đá lúc nổi lúc chìm «✱» (người dùng bỏ)

## Project-wide Rules

- Giao diện, chú thích code, commit message, tài liệu: **tiếng Việt**
- Đơn vị hiển thị: tốc độ hl/h; khoảng cách Hl, dưới 0,3 Hl đổi sang m; góc độ (°); độ sâu m
- Không commit hải đồ (`.kap`, `.pdf` hải đồ), file `.exe`, `node_modules`, `app/dist` — hải đồ có bản quyền của đơn vị phát hành
- Bản build phải chạy được từ `file://` (mở trực tiếp file HTML) và trong Electron: không dùng module worker; worker tạo từ Blob kiểu classic
- Không thêm framework UI; thư viện ngoài chỉ thêm khi nhỏ và bundle được vào file HTML
- Làm xong phần nào commit và push lên `main` (người khác theo dõi và sửa trên GitHub)
- Phiên bản: giai đoạn N phát hành `0.N.0`; mỗi đợt yêu cầu thêm trong giai đoạn tăng số cuối (`0.N.1`, `0.N.2`…); ghi ở `app/package.json` và `electron/package.json` (`version`, `artifactName`)
- Kho GitHub công khai: không đưa sơ đồ hay mô hình tàu quân sự cụ thể lên; mẫu tàu có sẵn trong app phải là mẫu chung chung tự dựng
- Dữ liệu cảng thật (nhất là cảng quân sự: cầu bến, phao, tuyến vào) không commit; dựng thành file đối tượng `.json` gửi riêng cho người dùng nạp ở tab 2
- Bảng thủy triều (chép từ sách thủy triều) không commit; chép thành file thủy triều `.json` gửi riêng cho người dùng nhập ở tab 4; test dùng số liệu tự tạo

## Phase 2 Decisions (đã duyệt)

- D1: "mét thế giới" = Mercator elipxoit WGS‑84 ÷ hệ số phóng tại φ₀ (Mercator cầu bị loại vì lệch tỷ lệ 0,65% ở 21°N), gốc theo bài tập, có gốc trôi; mọi dữ liệu lưu bằng WGS‑84 lat/lon (`app/src/geo/`)
- D2: renderer hải đồ WebGL2 thuần, một context dùng chung tab 2 và tab 3
- D3: được dùng `earcut` và `polygon-clipping`
- D4: cache ô ảnh hải đồ trên đĩa, giới hạn dung lượng chỉnh được
- D5: cầu bến, cọc bích, tuyến đi lưu theo lat/lon toàn cục, có chuyển dữ liệu cũ tự động
- D6: chọn tờ hải đồ: phóng to tối đa ×4, thu nhỏ tối đa ×8 so với tỷ lệ gốc (chỉnh được)
- **Toàn app dùng WGS‑84**: tọa độ hiển thị, nhập và lưu đều là WGS‑84. Hải đồ của người dùng phần lớn là VN‑2000 (KAP hoặc PDF) và được chuyển sang WGS‑84 khi nạp (EPSG:6960, lệch ≈ 224 m ở Vạn Hoa); KAP theo datum ghi ở `GD`, không ghi thì coi như WGS‑84 và báo cho người dùng
- Người dùng nhập hải đồ vào kho của app rồi app đọc
- Bài tập theo tuyến hành trình, trước mắt dưới 100 Hl

## User Preferences

- Người dùng là sĩ quan điều động; khẩu lệnh lái / máy tiếng Việt; tay chuông Tiến max/3/2/1, Dừng, Lùi 1/2
- Khẩu lệnh máy tàu 2 máy: cùng nấc hô «2 máy tiến 1», «2 máy lùi»; tách riêng hô gộp một câu «Trái tiến 1, phải dừng»
- Mục tiêu: một app làm được mọi việc điều động; độ sâu sát thực tế và mô hình tàu giống thật là ưu tiên
- Người khác sẽ tự dùng app cho tàu của họ (tự nạp sơ đồ, tự vẽ): công cụ phải tự giải thích, không cần người làm app hướng dẫn
- Phím tắt tab 3: phím cách chạy / tạm dừng; ← / → đánh lái từng nấc (lái tự động: đổi hướng đặt 1°); ↑ / ↓ tăng / giảm một nấc máy
- Máy đích: Lenovo LOQ (RTX 3050); tab 3 phải vừa một màn hình, không cuộn, cả khi đang chiếu
- Nhiều màn hình: laptop là trung tâm điều khiển (hải đồ, radar, tay chuông, vô lăng, neo, dây); TV Full HD (HDMI) và Xiaomi Pad 7 Ultra chỉ chiếu cảnh 3D, không có nút lái; dùng một, hai hoặc cả ba màn hình. Không chiếu thì giữ nguyên bố cục một màn hình. Người dùng đã thử spacedesk và chê giật: không truyền hình nén sang Pad. Pad nối bằng Wi-Fi (USB không dùng được trên máy này), bản tự vẽ chạy mượt; TV chưa có để thử
- Bước sóng chỉnh theo m ở tab 4, mặc định 225 m (tương đương «×4» cũ); nhịp sóng và lắc mặc định ×2 (Cài đặt): chỉ sóng chạy, tàu lắc nhanh gấp đôi; giờ bài, tốc độ tàu, dòng chảy không đổi, bấm ×2 / ×4 / ×8 thì nhân lên như thường
- Nút lệnh lái: 5 · 10 · 15 · hết lái, hết lái lấy đúng góc lái tối đa ở tab 1 (tàu chiến thường 25°); vạch giữa thanh quay trở phải thẳng hàng với kim góc lái
- Thủy triều: app tự tính theo bảng (trạm Hòn Dấu + cảng phụ) cho ngày giờ bài và chỗ tàu, pha 2 cảng gần nhất theo khoảng cách; tháng chưa có bảng thì báo «Chưa có số liệu triều tháng này» và dùng triều nhập tay; dòng chảy vẫn nhập tay (mạnh nhất giữa hai con nước); không dự báo triều bằng hằng số điều hòa
- Thời tiết «Ngẫu nhiên» ở tab 4: app tự đổi gió, sóng, mưa, giông, sương mù theo thời gian chạy bài; ngày / đêm luôn theo giờ, không đổi đột ngột
- Nút ánh sáng xem thử (Theo giờ / Ngày / Hoàng hôn / Đêm) và Sương mù dày nằm ở tab 4, không ở tab 3
- Cờ: cờ Tổ quốc và cờ Hải quân trên cột cao nhất, cờ Tổ quốc mạn phải, cờ Hải quân mạn trái thấp hơn 20 cm (nhìn từ lái lên mũi)
- Chiều quay chân vịt: người dùng tự chọn cho từng chiếc (1–4 chân vịt), app không đặt sẵn
- Buồng lái giữ 3 ô cửa sổ như cũ (viền đen, hai ô bên nghiêng), gắn trên tàu: mỗi ô nhìn cố định so với tàu; kéo chuột = quay đầu, cả cụm 3 ô trượt trên màn hình; không dựng khung bằng thanh 3D
- Vẽ tàu: bàn vẽ 3 hình chiếu kiểu bản vẽ kỹ thuật với vạch gióng và thước kiểu CAD, sửa được trên 3D như CAD; vẽ đủ hai mạn thì dựng đúng như vẽ (chỗ lõm một bên vẫn giữ)
- Sửa khối trên 3D: mỗi góc một điểm nắm (hộp 8 góc, lục giác ABCDEF → 12 góc A…F / A1…F1), kéo bất kỳ góc nào; app tự suy các góc từ mặt boong + hình mạn + hình mũi người dùng đã vẽ; kéo A dính vào B thì thành mặt tam giác AA1B1; đối xứng hai mạn mặc định, Alt dời riêng một góc / tách góc dính
- Người dùng muốn sửa tàu 3D trong app được đẹp như mô hình dựng bằng code: thư viện nhiều chi tiết, tô màu từng món, gom cụm, tự lưu chi tiết dùng lại
- Tàu phải giống thật hết mức có thể; «mượt» nghĩa là mặt tàu không gấp khúc, không bị chia cắt; tàu mẫu tham khảo là kiểu vỏ trắng xám, boong xanh, nhiều chi tiết nhỏ (người dùng tự lắp từ thư viện, không chép mô hình tàu thật)
- Radar: chỉ hiện phần bề mặt sóng quét tới được (vật tròn → một cung, hộp quay cạnh → một cạnh, quay góc → hai cạnh và góc vuông); tàu nào trong vùng quét cũng phải hiện, bất kể cự ly; không hiện nét in của hải đồ; nhiễu càng ít càng tốt, mưa chỉ lấm tấm một chút
- Tab 3: số liệu tàu mục tiêu chỉ ghi ở ô dưới mặt radar, không ghi trên hải đồ; mặt radar sát mép trên khung; không có góc nhìn «Nhìn về lái»
- Hình nhìn từ mũi / lái phải tự hiện khi khối đã có hình mạn + mặt boong; ô «Nhìn từ lái» luôn hiện
- Đèn hàng hải phải đúng COLREG 1972 (góc chiếu, vị trí đèn) trên mọi tàu mẫu và khi người dùng đặt đèn ở bàn vẽ tàu; sửa đèn phải sửa dứt điểm cho mọi tàu
- Bảng Neo tab 3: cảnh báo «NEO TRÔI» nằm dưới các ô neo; báo va chạm tàu đậu chỉ ghi «VA CHẠM TÀU ĐẬU» (không hiện tốc độ)
- Neo: thả thì quả neo rơi trước, xích ra theo; thu thì quả neo về đúng chỗ cũ trên mạn. Mỗi neo một nút cấp riêng, chữ chỉ ghi «Cấp 1» / «Cấp 2» (1 m/s, 2 m/s — không hiện số), dùng cho thả, thả kéo lê và kéo neo. «Thả tự do» 3 m/s, neo chạm đáy thì xích chạy chậm lại, không tự dừng (người điều động tự hãm)
- Tàu đổ bộ mẫu có cả 2 kiểu: mũi bằng với cầu dẫn làm mặt mũi, và mũi tròn cửa hai cánh
- Neo tàu đậu (cập lái, đậu neo): kéo ký hiệu neo để dời, xích dài / ngắn theo; xóa thì mất quả neo + xích, độ dài về 0; «Thả lại» để thả lại
- Không dùng hộp thoại gốc của trình duyệt / Windows (alert, confirm, prompt): dùng hộp thoại của app (`dialog.js`)
- Thư viện vũ khí: tên ghi kiểu «Pháo AK-176», «Pháo 37mm», «Súng 14,5mm» trong nhóm «Vũ khí»; hình đơn giản theo kích thước tổng thể công khai, chỉ nằm trong thư viện (không gắn sẵn vào tàu mẫu)
- Kho tàu: tab 1 chọn loại → tên tàu là nạp làm tàu điều động; «Lưu vào kho» ở tab 1 và hộp thoại vẽ tàu; loại tàu chuẩn + loại người dùng tự gõ
- Tàu đậu ở cảng do người dùng tự sắp ở tab 2 (tàu nào, chỗ nào, cập kiểu gì, dây, neo); cảng nào có thì app đưa lên khi chạy; tàu đậu phải nhấp nhô theo sóng
- Không làm: soạn bài tập, chấm điểm (chỉ cần xem lại), nhập nhanh thông số tàu
- Độ sâu là ưu tiên số 1, độ cao núi để cảnh đẹp và giống thật; chữ khác trên hải đồ (lưới kinh vĩ, năm, ghi chú) không cần đọc
- Viền đảo / hòn phải vẽ đúng như hải đồ (là mép luồng); độ cao trên hải đồ tính từ số 0 hải đồ; chấm cạnh số độ cao là vị trí đỉnh núi, số trong ngoặc cạnh hoặc dưới tên hòn là độ cao của cả hòn
- Gần bờ phải giống thực địa: hòn không được thẳng đứng như cột; hòn đá vôi giữ dáng vách nhưng đúng độ cao; đường bộ ven biển nằm sát mép nước, phía ngoài là dải bờ. Viền bờ, độ sâu, mắc cạn vẫn đúng theo hải đồ
- Điểm nghi đọc sai phải thấy rõ (vòng to, cả khi thu nhỏ) và sửa được lần lượt từng điểm; bấm đọc độ sâu một tờ thì làm ngay, không bắt chờ các tờ app tự đọc nền
- Tàu khác trên luồng chỉ là xà lan, tàu cá, cùng lắm vài tàu hàng nhỏ — không đưa tàu lớn / tàu công vào luồng nhỏ
- Đảo là rào chắn cứng: va vào thì tàu dừng, báo động, bài chạy tiếp. Đặt điểm xuất phát trong đảo là trò vui, không phải lỗi: báo «Mắc bẫy rồi nhé!», tàu không làm được gì, bảo chọn lại (không tự dời đi chỗ khác). Không sửa các công thức vật lý, mắc cạn
- Sóng to phải đánh lên mặt boong và trùm lên mũi; sóng rất to thì nước tạt lên kính buồng lái rồi chảy hết sau vài giây
- Không làm (người dùng đã bảo): bắn vũ khí (ngoài mục đích điều động, pháo / súng chỉ là chi tiết trên mô hình); cầu bắc qua sông; ghi chỗ chạm (mũi / giữa / lái) trong báo mắc cạn; squat để nguyên như hiện tại; vỏ tàu tấm thép / rỉ, vân boong, vát mép (vỏ như hiện tại là đẹp); tối ưu bàn vẽ 2D ảnh lớn, dựng mô hình bằng worker nền
- Người dùng muốn bàn trước, khi nào bảo «làm» mới làm (trừ khi nói làm luôn)

## Child DOX Index

- `app/AGENTS.md` — ứng dụng web: build 1 file HTML, phụ thuộc, cấu trúc nguồn
- `electron/AGENTS.md` — vỏ Electron và đóng gói `.exe`
- Gốc giữ: `README.md` (giới thiệu cho người dùng), `LICENSE-DOX`, `.gitignore`
