# app/src/chartread — đọc hải đồ raster

## Purpose

- Đọc số đo sâu, độ cao, đường bình độ trên ảnh chỉ số màu của tờ KAP rồi dựng «mô hình độ sâu»: lưới z (độ cao so với số 0 hải đồ) cho mặt đáy, bãi, đất / núi

## Ownership

| File | Trách nhiệm |
|---|---|
| `img.js` | nền xử lý ảnh: `paletteInfo` (lớp nền 1 nước / 2 bãi / 3 đất, mực lõi / mềm, cam, trắng, kèm bảng màu `pal`), `waterTintIds` (màu nước chính → số hiệu 1…n theo độ sáng tăng = nông → sâu, màu phụ gộp vào màu gần nhất), `pureWater` (điểm ảnh nước cách nét vẽ ≥ 3 điểm ảnh — bỏ viền răng cưa quanh chữ, màu lượng tử của viền trùng màu dải khác), `label` (thành phần liên thông + khung + diện tích), `dilate` / `erode` / `open` / `close`, `edt` (khoảng cách Euclid, có chỉ số điểm gần nhất, giới hạn khung), `thin` (Zhang–Suen), `halfOr`, `fillNearest`, `maskedBlur`; `inkLevel` (ngưỡng mực lõi theo tờ: tờ quét nhạt không có điểm ảnh tối hơn 80 thì nâng theo phân bố nét xám, ≤ 130), `paletteInfo(pal, coreL)` |
| `digit_tpl.js` | mẫu chữ số sinh tự động (không sửa tay): `ITALIC` 384 tâm cụm chữ đo sâu (lớp 0–9 + «x» không phải chữ số), `UPRIGHT` 543 tâm cụm chữ đứng của độ cao gom từ hải đồ thật 1:25 000 và 1:100 000 (lớp 0–9, «(», «)», «x» chữ cái / ký hiệu / chữ nghiêng), `SLANT` độ nghiêng chữ đo sâu |
| `digits.js` | `loadTemplates` (giải nén mẫu), `deshear` (nắn chữ nghiêng), `feature` (24×24 mờ chuẩn hóa + tỷ lệ), `classifyItalic` (kNN 5 tâm cụm), `classifyItalicDigit` (chỉ chọn trong chữ số), `classifyUpright` (kNN 5 tâm cụm, trả lớp 0–9 / «(» / «)» / «x»), `templateImage` (cho kiểm thử) |
| `read.js` | `readBlock`: gom nét → chữ số → cụm số, đọc số đo sâu (phần nguyên + chữ số lẻ thấp hơn — hoặc chữ cuối nhỏ ≤ 0,82 chiều cao, đỉnh thấp hơn ≥ ¼ (phông chữ lẻ gần ngang hàng), hai số nghiêng dính nhau tách khi cụm lệch mẫu xa + nghiêng thật + hai nửa đều là chữ số rõ, số 1 phông lạ nhận khi thân thẳng và cụm ≥ 2 chữ, «1» đứng một mình nét mảnh / nằm trên kinh tuyến thì bỏ, gạch chân / nằm trong vùng bãi = độ cao bãi cạn, bỏ nét gạch đường đứt, bỏ chữ địa danh) gọi `readHeights` (`heights.js`) cho độ cao và `readRocks` (`rocks.js`) cho ký hiệu đá; `postFilter` (bỏ số lẻ mồ côi, đánh dấu nghi khi lệch hẳn 8 số lân cận); `dedupeHeights` |
| `heights.js` | đọc độ cao (chữ đứng): `bridgeLines` (nối chữ số bị nét cam đường bình độ cắt ngang, chỉ khi hai mảnh gộp lại vẫn cỡ một chữ), `readHeights` (mảnh mực → chữ, chấm đỉnh, chấm thập phân; gom từ; tách chữ dính ngoặc; số 1 bị nét đè: thân dọc + mỏ trên bên trái, vạch đứt / khung không mỏ thì chỉ ngắt số; số sát chữ cái là tên / ghi chú; «Fl.R(2)» không phải độ cao; chấm gần nhất bốn phía, chấm phải trên đất, không thuộc đường chấm; ô vuông đặc (nhà) không phải chấm; cờ nghi «mờ» khi chữ lệch mẫu, «giống số năm» 1900–2099), `glyphImg` |
| `rocks.js` | ký hiệu đá «+» (đá ngầm nguy hiểm): `readRocks` (mảnh mực nhỏ vuông, nét ngang + dọc qua tâm ≥ 90 % mực, trong nước / bãi; bỏ vạch chia kinh / vĩ tuyến — nét nối dài sát mép khung hai phía, kể cả nét xám nhạt — và dấu «+» giữa chữ số trong ghi chú; «+» trên bãi coi như đá lúc nổi lúc chìm `*`), `applyRocks` (sau khi dựng mặt đáy nâng ô chứa đá lên: «+» sâu 0,5 m, «*» nhô 0,5 m; ô < 12 m thì cả 8 ô quanh lên nửa chừng) |
| `terrain.js` | nửa độ phân giải: `halfMasks` (lớp đa số 2×2, màu nước đa số `tint2` chỉ tính điểm `pureWater`, nét cam, chữ gọn = vật chắn, nét dài / mảnh = cho đi qua), `landElevation` (suối / đường trong đảo tính là đất, đường bình độ nối qua nét mảnh + nối đầu mút, chia vùng giữa các đường, đếm bậc từ bờ lên, khoảng cao đều 5–100 m suy từ chấm độ cao, nội suy giữa hai đường, hiệu chỉnh tỷ lệ theo chấm độ cao, đảo không có đường bình độ: đỉnh đặt đúng chấm độ cao (nhiều chấm nhiều đỉnh; hòn cao so với bề ngang thì sườn dốc đứng từ mép nước — vách đá vôi), số trong ngoặc ở chỗ xa bờ nhất, không có số thì vòm thấp theo cỡ hòn; cờ nghi «xa đất», «thấp hơn bình độ» (chỉ khi khoảng cao đều khớp ≥ 60 %), «quá cao so với hòn», «cao bất thường» (> 3 lần mức 90 % cả tờ và > 300 m) — tính lại mỗi lần dựng, độ cao nghi không dùng; làm mượt giữ mép bờ) |
| `surface.js` | `edgeSamples` (mép nước / bãi = 0, mép bãi / đất = mép bờ), `rasterTin` (Delaunay `delaunator`, tô ô, Int16), `rasterTinF` (như trên ra số thực, ô ngoài lưới tam giác lấy theo ô gần nhất), `cellTints` (màu nước từng ô, ô thiếu lấy theo ô bên cạnh), `tintBands` (dải [L, U] từng màu: ranh giữa hai màu kề = mức chuẩn 2 / 5 / 10 / 20… tách hai nhóm số đo tốt nhất, cần đúng ≥ 85 %, mỗi màu ≥ 10 số đo; màu sâu nhất không có U; không tách được → null), `waterDepths` (có ≥ 2 màu khớp dải: mỗi vùng màu nội suy riêng từ số đo cùng màu, d = min(max(min(S, L + KS·dS), U − KU·dU), KC·dC) giữ trong [min(L, KC·dC), U]; điểm dọc đường đẳng sâu đã có giá trị góp vào nội suy như số đo (vùng màu: khi giá trị trong dải) — dS / dU / dC = khoảng cách tới vùng màu nông hơn / sâu hơn / bờ-bãi, độ dốc K suy từ từng số đo; vùng L > 0 sát bờ từ 0 lên L trong ≤ 3 ô; số đo nông hơn dải > 0,5 m = hố nông cục bộ dốc 1:10, sâu hơn dải > 0,5 m bị bỏ; không có màu / không khớp: một vùng, L = 0 ở bờ), `composeGrid` (ô đất lấy độ cao đất; ô bãi theo tam giác qua số đo + điểm mép, 0 … mép bờ, bãi xa đất không cao quá bãi cao nhất; ô nước theo `waterDepths`, ≥ 0,1 m; ô nước không nối tới số đo nào giữ cách tam giác) |
| `isobath.js` | đường đẳng sâu: `isoLines` (cần ảnh: nét mực dài trong nước — bỏ thành phần gọn ≤ 60 điểm ảnh = chữ / ký hiệu / nét đứt, bỏ nét cách đất / bãi < 1 ô, làm mảnh ở nửa độ phân giải, bỏ đoạn thẳng dài bằng Hough (đoạn liền ≥ 150 điểm ảnh nửa phân giải hoặc tổng ≥ 300: lưới kinh vĩ, đường dẫn tàu, cáp), cắt gai, tách chỗ giao, nối mảnh đứt ở chỗ in số / ký hiệu (hở ≤ 30, thẳng hướng) → từng đường theo ô lưới + hướng tiếp tuyến), `isoValues` (giá trị mỗi đường = mức 2 / 5 / 10 / 20 / 30 / 50 / 100 / 200 (15 / 25 / 40 chỉ khi khớp hẳn hơn) tách số đo hai bên trong 1 cm trên giấy: ≥ 4 số, mỗi bên có số đúng, sai ≤ 15 %, chỉ một mức khớp nhất, khớp dải màu nước chỗ đường đi qua ≥ 70 %; không chắc thì bỏ đường đó) |
| `model.js` | `buildDepthModel` (cả quy trình, có tiến độ), `readAll` (khối 2048² chồng lề), `coastHeight`, `rebuildWater` (sau khi sửa số đo sâu hoặc nâng thuật toán mặt nước, không cần ảnh; ghi `alg` mới), `addImageLayers` (tờ cũ: lấy từ ảnh màu nước từng ô — nếu chưa có — và đường đẳng sâu rồi `rebuildWater`, không đọc lại số, không dựng lại núi), `CELL` |
| `version.js` | `ALG` phiên bản thuật toán (6), `WATER_ONLY_FROM` (tờ có `alg` từ số này tới `ALG − 1` chỉ dựng lại mặt nước), `TINT_FROM` (tờ có `alg` từ số này tới `WATER_ONLY_FROM − 1` lấy thêm từ ảnh — màu nước, đường đẳng sâu — rồi dựng lại mặt nước); tách riêng để giao diện đọc mà không kéo bộ đọc chữ số vào bundle chính |

## Local Contracts

- Thuần JS, không DOM: chạy trong worker (`charts/reader.worker.js`) và trong Node
- Mọi tọa độ theo điểm ảnh tờ (không phụ thuộc georef, như ô ảnh); đổi datum / dời tay không phải đọc lại
- Mô hình: `{ alg, made, W, H, cell (4), gw, gh, hc, mpp, k (dpi / 250), nTint, isoAll / isoOk (số đường đẳng sâu dò được / có giá trị), interval, levels, fit, nSpots, snd: [{ x, y, v, dry, sus?, user?, del? (người dùng xóa), rock? ('+' | '*', không nối mặt đáy) }], hts: [{ x, y, v, kind: 0 chấm | 1 ngoặc, sus?, why? (lý do nghi), user? }], z: Int16 (dm, dương = cao hơn số 0 hải đồ), cl: Uint8 lớp ô, tn: Uint8 màu nước từng ô (1…n nông → sâu, 0 = không phải nước / không rõ), edges: Float32 [x, y, z], iso: { off: Int32 (số đường + 1), c: Int32 ô lưới dọc đường, a: Uint8 hướng tiếp tuyến 0–255 ↔ 0–2π } }`
- Màu nước trên hải đồ Việt Nam (kiểm trên 6 tờ): xanh đậm 0–2 m, xanh nhạt 2–5 m, trắng > 5 m; app không ghi cứng mà suy dải từ số đo của từng tờ
- Số đo sâu `v` luôn dương; `dry` = độ cao bãi cạn (z = +v); điểm `sus` (nghi) không dùng dựng mặt đáy cho tới khi người dùng xác nhận
- Độ cao tính từ số 0 hải đồ; mép bờ (mép đất vàng) cao `hc` (theo bãi cao nhất đọc được, 2,5–4,5 m, mặc định 3 m); viền đất / bãi / nước lấy đúng màu từng điểm ảnh của tờ
- Chấm cạnh số độ cao (trái / phải / trên / dưới / chéo) = vị trí đỉnh; số trong ngoặc cạnh / dưới tên hòn (có thể có phần lẻ «(3.4)») = độ cao cả hòn, đặt ở chỗ cao nhất của hòn gần nhất (≤ 400 m)
- Độ cao `sus` (nghi) không dùng dựng núi cho tới khi người dùng xác nhận; độ cao `user` không bao giờ bị nghi
- Tờ đọc bằng `alg` < 6 đọc lại cả tờ (`opts.userSnd`: số đo sâu người dùng sửa / thêm / xóa thay số app đọc trong 30 điểm ảnh; `opts.userHts`: độ cao người dùng sửa / thêm, trong 40 điểm ảnh)
- Đá là điểm nguy hiểm: không đưa vào nối tam giác / dải màu / đẳng sâu, chỉ nâng ô lưới chứa đá
- Thông số theo chữ cao 20 điểm ảnh ở 250 dpi; tờ khác dpi thì nhân theo `du / 250`

## Work Guidance

- Đổi thuật toán làm thay kết quả thì tăng `ALG` (`version.js`); chỉ đổi mặt nước thì giữ `WATER_ONLY_FROM` để tờ cũ dựng lại mặt nước; cần thêm dữ liệu từ ảnh thì làm đường nâng cấp riêng như `addImageLayers` (không đọc lại số, không dựng lại núi); đổi phần đọc số / đất thì để tờ cũ đọc lại (giữ chỗ người dùng sửa)
- Ô nước không nối tam giác qua điểm mép bờ: hai mép bờ gần nhau sẽ làm nông giả cả vùng nước ở giữa
- Mẫu chữ số dựng ngoài repo từ hải đồ thử (không đưa hải đồ vào repo); chỉ thay `digit_tpl.js` khi có bộ mẫu kiểm chứng tốt hơn; đổi bộ đọc độ cao thì đo lại trên các vùng có danh sách đúng (bản 0.5.2: đúng 70/80, sai 0; bản cũ 14/80); đổi bộ đọc số đo sâu thì so trước / sau trên các tờ thử (số thêm / mất / đổi giá trị, xem ảnh từng chỗ)

## Verification

- `cd app && npm test` (`tests/heights.test.mjs`: nối chữ bị nét cam cắt, không nối vào nét bờ, cờ nghi, đỉnh hòn ở chấm, hòn nhỏ cao sườn dốc đứng; `tests/chartread.test.mjs`: hải đồ tổng hợp dựng chữ số từ mẫu, đảo có đường bình độ, đường đẳng sâu cong + lưới kinh vĩ thẳng)

## Child DOX Index

- Không có
