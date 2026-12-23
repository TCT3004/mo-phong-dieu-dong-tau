// Phiên bản thuật toán mô hình độ sâu — tách riêng để giao diện đọc được mà không kéo cả bộ đọc chữ số vào bundle chính.
// 2: mặt nước theo số đo sâu + độ dốc bờ (không nối tam giác qua mép bờ)
// 3: mặt nước chia vùng theo màu nước (dải độ sâu 0–2 / 2–5 / > 5 m…), lưới màu nước `tn` lấy từ ảnh
// 4: đường đẳng sâu dò từ ảnh (`iso`), có giá trị thì góp điểm vào nội suy mặt nước
// 5: đọc độ cao bằng mẫu chữ đứng gom từ hải đồ thật (chấm đỉnh bốn phía, số trong ngoặc có phần lẻ, số sát tên hòn), độ cao nghi sai,
//    đỉnh hòn đặt đúng chấm — tờ cũ đọc lại độ cao (giữ số đo sâu và chỗ người dùng sửa) rồi dựng lại cả tờ
// 6: đọc lại số đo sâu — chữ số lẻ nhỏ gần ngang hàng (trước đọc 3₇ thành 37), số dính nhau, số 1 phông lạ, tờ quét nhạt (ngưỡng mực theo tờ),
//    bỏ đoạn kinh tuyến / đường kẻ mảnh đọc nhầm thành «1»; ký hiệu đá; hòn vách đứng — tờ cũ đọc lại cả tờ, giữ chỗ người dùng sửa / thêm / xóa
// 7: bỏ đất / bãi giả — màu hồng tím của hoa la bàn, đường cáp, phân luồng; điểm ảnh ngả vàng ở viền chữ số; vết ố giấy —
//    tờ có alg 6 dựng lại từ ảnh, giữ nguyên số đo sâu / độ cao đã đọc và đã sửa
// 8: độ cao đảo / hòn hợp lý (đếm bậc bình độ đúng ở hòn hẹp, đỉnh không quá số ghi, số trong ngoặc gắn đúng hòn), đường bộ, kè, bờ đá cho cảnh 3D —
//    tờ có alg 6–7 dựng lại từ ảnh bằng số đã có
export const ALG = 8;
export const WATER_ONLY_FROM = 8; // tờ có alg từ số này tới ALG − 1: chỉ dựng lại mặt nước (không cần ảnh)
export const TINT_FROM = 8;       // tờ có alg từ số này tới WATER_ONLY_FROM − 1: lấy thêm từ ảnh (màu nước, đường đẳng sâu) rồi dựng lại mặt nước
export const LAND_FROM = 6;       // tờ có alg từ số này tới TINT_FROM − 1: dựng lại cả tờ từ ảnh bằng số đã có (không đọc lại số)
// tờ có alg nhỏ hơn LAND_FROM: đọc lại cả tờ từ ảnh (giữ số đo sâu / độ cao người dùng sửa, thêm, xóa) rồi dựng lại cả tờ
