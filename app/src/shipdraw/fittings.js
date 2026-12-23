// Thư viện chi tiết đặt sẵn (thuần JS): cột dàn lưới, radar quay, ăng-ten, bè, neo, tời, cột bích, đèn pha, còi, cầu thang,
// ống khói, tháp pháo, giá phóng, xuồng, cần cẩu hàng, nắp hầm hàng, container, ống phóng lôi, cửa mũi, đường ống boong, đệm va,
// cột đơn, ống thông gió, cần xuồng, ống phóng mồi bẫy, thùng boong, cột cờ mũi / lái, tấm chắn sóng, cầu chằng container, vòm VSAT,
// cửa ra vào, cửa sổ tròn, thang dọc; nhóm «Vũ khí» (pháo, súng: hình đơn giản theo kích thước tổng thể công khai, xoay = hướng nòng, el = góc ngóc nòng).
// Hình CHUNG CHUNG theo kích thước người dùng nhập — không theo mẫu tàu thật nào.
// Chi tiết f = { id, kind, x, y, z (điểm đặt: giữa đáy), rot (độ, từ hướng mũi sang mạn phải), l (dài theo hướng của nó), w (rộng), h (cao), … }.
// Hệ riêng khi dựng: u về trước, v sang phải, w lên từ điểm đặt.
// 52 chi tiết thêm ở `fittings2.js`; chi tiết người dùng tự ghép («Lưu vào thư viện», kind = `my:<id>`) đăng ký bằng `registerLib`.
import { Acc, TAcc, xform, newBB, box, cyl, tubeV, ellipsoid, loftRings } from './prims.js';
import { KINDS2, B2, KINDS3, B3 } from './fittings2.js';
import { buildCornerSolid } from './corners.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// scale: cỡ mặc định co giãn theo chiều dài tàu; mir: chi tiết đối xứng qua trục u (lấy đối xứng sang mạn kia: rot → −rot)
// hay qua mặt v–w (neo: rot → 180 − rot); side: đặt lên mạn tàu (không lên boong); wall: gắn lên vách (u hướng ra ngoài vách); g: nhóm trong thư viện
export const FIT_KINDS = {
  latmast: { g: 'Cột, radar, ăng-ten', name: 'Cột dàn lưới', l: 1.6, w: 1.6, h: 8, scale: true, tip: 'Cột dàn thép 4 chân, có sàn đỉnh, xà treo cờ, cột ngọn' },
  radar: { g: 'Cột, radar, ăng-ten', name: 'Radar quay', l: 3.2, w: 0.5, h: 1.2, scale: true, tip: 'Bệ + dàn anten, quay khi chạy bài' },
  dome: { g: 'Cột, radar, ăng-ten', name: 'Vòm radar / quang điện', l: 1.4, w: 1.4, h: 2.1, scale: true },
  whip: { g: 'Cột, radar, ăng-ten', name: 'Ăng-ten roi', l: 0.15, w: 0.15, h: 6 },
  raft: { g: 'Cứu sinh', name: 'Bè cứu sinh', l: 1.5, w: 0.7, h: 0.85 },
  anchor: { g: 'Boong, neo, buộc', name: 'Neo mũi', l: 1.4, w: 0.5, h: 1.6, scale: true, mir: 'v', side: true, tip: 'Bấm lên mạn mũi tàu, chỗ lỗ neo' },
  windlass: { g: 'Boong, neo, buộc', name: 'Tời neo', l: 1.4, w: 1.6, h: 0.9, scale: true },
  bollard: { g: 'Boong, neo, buộc', name: 'Cột bích', l: 0.9, w: 0.4, h: 0.55 },
  searchlight: { g: 'Đèn, còi', name: 'Đèn pha', l: 0.6, w: 0.5, h: 1.1 },
  horn: { g: 'Đèn, còi', name: 'Còi', l: 0.8, w: 0.35, h: 0.5 },
  // đèn hàng hải (COLREG): góc chiếu cố định theo hướng mũi tàu (không xoay theo chi tiết); `nav` = loại đèn, tâm kính `lz` (phần chiều cao)
  navmast: { g: 'Đèn, còi', name: 'Đèn cột (trắng 225°)', l: 0.3, w: 0.3, h: 0.5, nav: 'mast', lz: 0.55, tip: 'Trắng, chiếu 225° về phía trước (tới 22,5° sau chính ngang mỗi bên). Đặt trên trục dọc, đỉnh cột. Đèn trước nhất là đèn cột trước; tàu ≥ 50 m cần thêm đèn cột sau, cao hơn ≥ 4,5 m, cách ≥ nửa chiều dài tàu. Đèn mạn không đặt trước đèn cột trước' },
  navport: { g: 'Đèn, còi', name: 'Đèn mạn trái (đỏ 112,5°)', l: 0.32, w: 0.24, h: 0.42, nav: 'sideP', mk: 'navstbd', lz: 0.5, tip: 'Đỏ, chiếu 112,5° từ thẳng mũi tới 22,5° sau chính ngang mạn trái; tấm chắn đen phía trong để mạn phải không thấy. Đặt ở mạn trái (cánh gà / vách buồng lái), không cao quá ¾ đèn cột trước' },
  navstbd: { g: 'Đèn, còi', name: 'Đèn mạn phải (xanh 112,5°)', l: 0.32, w: 0.24, h: 0.42, nav: 'sideS', mk: 'navport', lz: 0.5, tip: 'Xanh, chiếu 112,5° từ thẳng mũi tới 22,5° sau chính ngang mạn phải; tấm chắn đen phía trong để mạn trái không thấy. Đặt ở mạn phải (cánh gà / vách buồng lái), không cao quá ¾ đèn cột trước' },
  navstern: { g: 'Đèn, còi', name: 'Đèn lái (trắng 135°)', l: 0.28, w: 0.3, h: 0.45, nav: 'stern', lz: 0.55, tip: 'Trắng, chiếu 135° về phía lái (67,5° mỗi bên tính từ thẳng lái). Đặt sát lái, trên trục dọc' },
  navanchor: { g: 'Đèn, còi', name: 'Đèn neo (trắng 360°)', l: 0.3, w: 0.3, h: 0.5, nav: 'anchor', lz: 0.55, tip: 'Trắng chiếu khắp vòng. Đèn trước nhất là đèn neo trước (phía mũi), đèn kia là đèn neo sau (phía lái); tàu ≥ 50 m cần cả hai, đèn trước cao hơn ≥ 4,5 m' },
  navnuc: { g: 'Đèn, còi', name: '2 đèn đỏ mất chủ động (360°)', l: 0.3, w: 0.3, h: 2.4, nav: 'nuc', tip: 'Hai đèn đỏ chiếu khắp vòng trên một đường thẳng đứng; h = khoảng cách hai đèn + 0,4 m (tàu ≥ 20 m: hai đèn cách ≥ 2 m, đèn dưới cao ≥ 4 m trên thân tàu)' },
  ladder: { g: 'Cửa, thang', name: 'Cầu thang nghiêng', l: 2.4, w: 0.7, h: 2.5, tip: 'Chân thang ở điểm bấm, leo lên về phía trước (xoay để đổi hướng)' },
  funnel: { g: 'Ống khói, hàng hóa', name: 'Ống khói', l: 3.4, w: 2.0, h: 3.2, scale: true },
  turret: { g: 'Vũ khí', name: 'Tháp pháo', l: 3.2, w: 2.8, h: 1.8, scale: true, n: 1, bl: 4, tip: 'Nòng quay theo hướng xoay của chi tiết' },
  launcher: { g: 'Vũ khí', name: 'Giá phóng', l: 2.6, w: 1.6, h: 1.6, scale: true, rows: 2, cols: 4, el: 15 },
  boat: { g: 'Cứu sinh', name: 'Xuồng', l: 5.5, w: 2.0, h: 1.4, scale: true },
  crane: { g: 'Ống khói, hàng hóa', name: 'Cần cẩu hàng', l: 14, w: 2.4, h: 6, scale: true, el: 35, tip: 'h = chiều cao trụ + ca bin; l = chiều dài cần, el = góc ngóc cần; xoay để quay cần' },
  hatch: { g: 'Ống khói, hàng hóa', name: 'Nắp hầm hàng', l: 12, w: 8, h: 1.4, scale: true, tip: 'Thành miệng hầm + các tấm nắp' },
  containers: { g: 'Ống khói, hàng hóa', name: 'Container xếp chồng', l: 12.2, w: 9.8, h: 5.2, tip: 'Tự chia container 20 ft (6,1 × 2,44 × 2,6 m) theo kích thước khối, màu ngẫu nhiên' },
  torpedo: { g: 'Vũ khí', name: 'Ống phóng lôi', l: 7, w: 1.4, h: 1.3, scale: true, n: 2, tip: 'n ống đặt cạnh nhau, miệng ống hướng theo chiều xoay' },
  ramp: { g: 'Ống khói, hàng hóa', name: 'Cửa mũi / cầu dẫn', l: 0.45, w: 5, h: 6, scale: true, el: 12, tip: 'Tấm cầu dẫn dựng ở mũi, bản lề ở điểm đặt: h = chiều dài tấm, w = rộng, l = dày; el = góc ngả về phía mũi so với phương đứng; n = 1: có cáp nâng + tời' },
  pipes: { g: 'Boong, neo, buộc', name: 'Đường ống boong', l: 30, w: 2.4, h: 1.6, tip: 'Bó ống chạy dọc boong + lối đi trên cao (tàu dầu)' },
  fender: { g: 'Boong, neo, buộc', name: 'Đệm va', l: 6, w: 0.7, h: 0.7, tip: 'Ống cao su đen nằm ngang (tàu lai: đặt quanh mũi / lái)' },
  mast: { g: 'Cột, radar, ăng-ten', name: 'Cột đơn (có sàn, xà)', l: 3, w: 0.4, h: 7, scale: true, tip: 'Cột thép tròn thon dần, sàn radar ở 70% chiều cao, xà treo cờ; l = độ vươn của xà, w = đường kính chân cột' },
  vent: { g: 'Boong, neo, buộc', name: 'Ống thông gió', l: 0.7, w: 0.7, h: 1.4, n: 1, tip: 'n = 1: kiểu nấm; n = 2: kiểu cổ ngỗng (miệng quay theo chiều xoay)' },
  davit: { g: 'Cứu sinh', name: 'Cần hạ xuồng', l: 5, w: 1.6, h: 2.6, scale: true, tip: 'Cặp cần cong vươn ra mạn (v hướng ra ngoài: mạn trái xoay 180°); đặt xuồng treo ở đầu cần' },
  chaff: { g: 'Vũ khí', name: 'Ống phóng mồi bẫy', l: 1.2, w: 1.0, h: 1.0, rows: 2, cols: 3, el: 45, tip: 'Cụm ống ngóc lên el độ, hướng theo chiều xoay' },
  locker: { g: 'Boong, neo, buộc', name: 'Thùng / tủ trên boong', l: 1.4, w: 0.8, h: 0.9 },
  staff: { g: 'Cột, radar, ăng-ten', name: 'Cột cờ mũi / lái', l: 0.12, w: 0.12, h: 3.5, tip: 'Cột mảnh có quả cầu đỉnh (cờ mũi ở sống mũi, cờ lái ở lái)' },
  breakwater: { g: 'Boong, neo, buộc', name: 'Tấm chắn sóng mũi', l: 1.2, w: 6, h: 1.1, scale: true, tip: 'Tấm chữ V có gân trên boong mũi, mũi chữ V hướng về trước' },
  lashing: { g: 'Ống khói, hàng hóa', name: 'Cầu chằng container', l: 1.2, w: 14, h: 5, tip: 'Khung chằng buộc giữa các dãy container (w = bề ngang, h = cao)' },
  vsat: { g: 'Cột, radar, ăng-ten', name: 'Vòm VSAT', l: 1.25, w: 1.25, h: 1.75, tip: 'Vòm trắng anten vệ tinh trên trụ ngắn (l = w = đường kính vòm, h = cao cả trụ)' },
  door: { g: 'Cửa, thang', name: 'Cửa ra vào', l: 0.08, w: 0.8, h: 1.9, wall: true, tip: 'Bấm lên vách thượng tầng: cửa kín nước có khung, ngưỡng, tay khóa; chân cửa ở mặt boong trước vách' },
  porthole: { g: 'Cửa, thang', name: 'Cửa sổ tròn', l: 0.08, w: 0.45, h: 0.45, wall: true, tip: 'Bấm lên vách hoặc mạn: tâm cửa sổ ở chỗ bấm' },
  vladder: { g: 'Cửa, thang', name: 'Thang dọc', l: 0.2, w: 0.45, h: 3, wall: true, tip: 'Thang thẳng đứng sát vách (l = khoảng cách tới vách, h = cao); bấm lên vách, chân thang ở mặt boong' },
  ak176: { g: 'Vũ khí', name: 'Pháo AK-176', l: 3.4, w: 2.6, h: 2.6, bl: 4.48, el: 0, tip: 'Pháo 76 mm tháp kín (hình đơn giản theo kích thước tổng thể công khai). Xoay = hướng nòng, el = góc ngóc nòng (−15…85°)' },
  ak630: { g: 'Vũ khí', name: 'Pháo AK-630', l: 1.6, w: 1.3, h: 1.45, bl: 1.63, el: 0, tip: 'Pháo 30 mm 6 nòng quay (cụm nòng có ống áo nước). Xoay = hướng nòng, el = góc ngóc (−12…88°)' },
  ak230: { g: 'Vũ khí', name: 'Pháo AK-230', l: 2.2, w: 2.1, h: 1.46, bl: 1.93, el: 0, tip: 'Pháo 30 mm 2 nòng, tháp vòm kín. Xoay = hướng nòng, el = góc ngóc (−12…87°)' },
  g25: { g: 'Vũ khí', name: 'Pháo 25mm', l: 1.7, w: 1.5, h: 1.8, bl: 2.0, el: 0, tip: 'Pháo 25 mm 2 nòng chồng trên dưới, bệ hở có tấm chắn. Xoay = hướng nòng, el = góc ngóc' },
  g37: { g: 'Vũ khí', name: 'Pháo 37mm', l: 2.0, w: 1.8, h: 2.1, bl: 2.3, el: 0, tip: 'Pháo 37 mm 2 nòng đặt cạnh nhau, ống áo nước, bệ hở có tấm chắn. Xoay = hướng nòng, el = góc ngóc' },
  mg127: { g: 'Vũ khí', name: 'Súng 12,7mm', l: 1.6, w: 0.6, h: 1.45, bl: 1.07, el: 0, n: 1, tip: 'Súng máy trên trụ, có tấm chắn nhỏ, hộp đạn. n = 2: hai khẩu. Xoay = hướng nòng, el = góc ngóc' },
  mg145: { g: 'Vũ khí', name: 'Súng 14,5mm', l: 2.8, w: 0.87, h: 1.6, bl: 1.35, el: 0, n: 1, tip: 'Súng máy trên trụ, nòng có ống tản nhiệt, tấm chắn, hộp đạn. n = 2: hai khẩu cạnh nhau. Xoay = hướng nòng, el = góc ngóc' }
};
Object.assign(FIT_KINDS, KINDS3, KINDS2);
// ô nhập riêng của các loại có sẵn từ trước (giao diện dùng chung `pf` với loại mới)
const BARREL = (n) => [['el', 'Góc ngóc (°)', 0, 0], ['bl', 'Dài nòng (m)', 2, 0], ...(n ? [['n', 'Số khẩu', 0, 1]] : [])];
Object.entries({ turret: [['n', 'Số nòng', 0, 1], ['bl', 'Dài nòng (m)', 2, 4]], launcher: [['rows', 'Số hàng', 0, 2], ['cols', 'Số cột', 0, 4], ['el', 'Góc ngóc (°)', 0, 15]], radar: [['rpm', 'Vòng / phút', 0, 24]],
  ak176: BARREL(), ak630: BARREL(), ak230: BARREL(), g25: BARREL(), g37: BARREL(), mg127: BARREL(1), mg145: BARREL(1), crane: [['el', 'Góc ngóc (°)', 0, 35]], torpedo: [['n', 'Số ống', 0, 2]], ramp: [['el', 'Góc ngả (°)', 0, 12], ['n', 'Cáp nâng (0 / 1)', 0, 0]],
  vent: [['n', 'Kiểu (1 / 2)', 0, 1]], chaff: [['rows', 'Số hàng', 0, 2], ['cols', 'Số cột', 0, 3], ['el', 'Góc ngóc (°)', 0, 45]], funnel: [['n', 'Dải màu (0–4)', 0, 0]] }).forEach(([k, pf]) => { FIT_KINDS[k].pf = pf; });
// thứ tự nhóm trong thư viện
export const FIT_GROUPS = ['Của tôi', 'Tự vẽ', 'Cột, radar, ăng-ten', 'Boong, neo, buộc', 'Cứu sinh', 'Đèn, còi', 'Cửa, thang', 'Ống khói, hàng hóa', 'Buồm, dây', 'Vũ khí', 'Máy bay', 'Dưới nước'];
// cỡ mặc định khi đặt mới trên tàu dài L (m)
export function fitDefaults(kind, L) {
  const K = FIT_KINDS[kind]; if (!K) return null; const k = K.scale ? clamp((L || 60) / 60, 0.6, 1.5) : 1, r = (v) => Math.round(v * 100) / 100;
  const o = { kind, rot: K.rot || 0, l: r(K.l * k), w: r(K.w * k), h: r(K.h * k) };
  for (const e of ['n', 'bl', 'rows', 'cols', 'el']) if (K[e] !== undefined) o[e] = e === 'bl' ? r(K[e] * k) : K[e];
  if (KINDS2[kind] || KINDS3[kind]) for (const [key, , , d] of K.pf || []) if (o[key] === undefined) o[key] = d;
  if (K.q) o.q = K.q.map((p) => p.slice()); if (K.pr) o.pr = K.pr.map((p) => p.slice());
  return o;
}
// đối xứng sang mạn kia (chi tiết theo điểm: lật tọa độ ngang của từng điểm)
export function mirrorFit(f) { const K = FIT_KINDS[f.kind] || {}, g = JSON.parse(JSON.stringify(f)); g.y = -f.y; g.rot = K.mir === 'v' ? 180 - (f.rot || 0) : -(f.rot || 0); if (K.mk) g.kind = K.mk; if (g.q) g.q = g.q.map(([u, v, w]) => [u, -v, w]); if (K.my) { if (g.flip) delete g.flip; else g.flip = true; } return g; }
// tâm kính các đèn hàng hải của một chi tiết thư viện (hệ riêng u, v, w; đèn không xoay theo chi tiết) → [{ nav, u, v, w }]
export function navPoints(f) {
  const K = FIT_KINDS[f.kind]; if (!K || !K.nav) return [];
  const g = Object.assign(fitDefaults(f.kind, 60), f), h = Math.max(0.1, +g.h || K.h);
  if (K.nav === 'nuc') return [{ nav: 'nuc', u: 0, v: 0, w: h - 0.2 }, { nav: 'nuc', u: 0, v: 0, w: 0.2 }];
  return [{ nav: K.nav, u: 0, v: 0, w: h * K.lz }];
}

function sideLantern(K, f, s) {
  f.rot = 0; const D = K('dark'), C = K(s > 0 ? 'green' : 'red'), l = f.l, w = f.w, h = f.h, zc = h * 0.5;
  box(D, 0, 0, zc, l, w * 0.7, h * 0.8);                                     // hộp đèn
  box(C, l * 0.05, s * w * 0.36, zc, l * 0.8, 0.03, h * 0.45);               // kính mặt ngoài
  box(C, l * 0.5, s * w * 0.12, zc, 0.03, w * 0.45, h * 0.45);               // kính mặt trước
  box(D, l * 0.5 + 0.45, -s * w * 0.4, zc, l + 0.9, 0.025, h);               // tấm chắn trong, dài về trước 0,9 m
  box(D, 0, 0, 0.02, l * 1.1, w * 1.1, 0.04);                                // đế
}
// thân đèn hàng hải: chân đế, kính màu, nắp; `aft` che nửa sau (đèn cột), `fwd` che nửa trước (đèn lái); kính cao bằng 40 % thân đèn
function lantern(K, w, h, zc, col, mode) {
  const D = K('dark'), L = K(col), r = w * 0.42, kh = h * 0.4;
  cyl(D, [0, 0, 0], [0, 0, zc - kh / 2], r * 0.45, r * 0.55, 10);
  cyl(D, [0, 0, zc - kh / 2 - 0.03], [0, 0, zc - kh / 2], r * 1.1, r * 1.1, 14);
  cyl(L, [0, 0, zc - kh / 2], [0, 0, zc + kh / 2], r, r, 16);
  cyl(D, [0, 0, zc + kh / 2], [0, 0, zc + kh / 2 + 0.04], r * 1.1, r * 1.1, 14); cyl(D, [0, 0, zc + kh / 2 + 0.04], [0, 0, zc + kh / 2 + 0.07], r * 0.4, 0.01, 10);
  // vỏ che phía không chiếu: đèn cột che 135° phía sau, đèn lái che 225° phía trước
  if (mode === 'aft') box(D, -r * 0.62, 0, zc, r * 0.7, r * 2.2, kh);
  if (mode === 'fwd') box(D, r * 0.38, 0, zc, r * 1.3, r * 2.2, kh);
}
const B = {
  navmast(K, f) { f.rot = 0; lantern(K, f.w, f.h, f.h * 0.55, 'white', 'aft'); },
  navstern(K, f) { f.rot = 0; lantern(K, f.w, f.h, f.h * 0.55, 'white', 'fwd'); },
  navanchor(K, f) { f.rot = 0; lantern(K, f.w, f.h, f.h * 0.55, f.col === 'red' ? 'red' : 'white'); },
  navnuc(K, f) {
    f.rot = 0; const D = K('dark'), h = f.h, w = f.w;
    cyl(D, [0, -w * 0.6, 0], [0, -w * 0.6, h + 0.05], 0.025, 0.025, 6);
    for (const zc of [h - 0.2, 0.2]) { box(D, 0, -w * 0.35, zc - 0.13, 0.05, w * 0.5, 0.03); cyl(K('red'), [0, 0, zc - 0.11], [0, 0, zc + 0.11], w * 0.38, w * 0.38, 14); cyl(D, [0, 0, zc + 0.11], [0, 0, zc + 0.14], w * 0.45, w * 0.45, 14); cyl(D, [0, 0, zc - 0.14], [0, 0, zc - 0.11], w * 0.45, w * 0.45, 14); }
  },
  // đèn mạn: hộp đèn, kính màu mặt ngoài + mặt trước, tấm chắn đen phía trong kéo về trước (cắt ánh sáng qua mũi)
  navport(K, f) { sideLantern(K, f, -1); },
  navstbd(K, f) { sideLantern(K, f, 1); },
  latmast(K, f, I) {
    const h = f.h, wb = f.w, wt = Math.max(0.3, wb * 0.3), A = K('white'), rb = clamp(wb * 0.035, 0.035, 0.09), rd = rb * 0.55;
    const half = (t) => (wb + (wt - wb) * t) / 2, S4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]], C = (t, k) => { const a = half(t); return [S4[k][0] * a, S4[k][1] * a, h * t]; };
    for (let k = 0; k < 4; k++) cyl(A, C(0, k), C(1, k), rb, rb * 0.8, 6);
    const nb = Math.max(3, Math.round(h / Math.max(0.8, wb * 0.85)));
    for (let i = 0; i < nb; i++) { const t0 = i / nb, t1 = (i + 1) / nb; for (let k = 0; k < 4; k++) { const k2 = (k + 1) % 4; cyl(A, C(t1, k), C(t1, k2), rd, rd, 4); cyl(A, C(t0, k), C(t1, k2), rd * 0.8, rd * 0.8, 4); cyl(A, C(t0, k2), C(t1, k), rd * 0.8, rd * 0.8, 4); } }
    box(A, 0, 0, h + 0.04, wt * 2.6, wt * 2.6, 0.08); // sàn đỉnh
    const tm = h * 0.22; cyl(A, [0, 0, h], [0, 0, h + tm], Math.max(0.05, wt * 0.18), Math.max(0.03, wt * 0.08), 8); // cột ngọn
    const yz = h * 0.86, ys = half(0.86) + Math.max(0.6, wb * 0.5); cyl(A, [0, -ys, yz], [0, ys, yz], rd * 1.3, rd * 1.3, 6); // xà treo cờ
    I.yard = { z: f.z + yz, span: ys }; I.top = f.z + h + tm;
  },
  radar(K, f, I, mv, accs) {
    const h = Math.max(0.6, f.h), l = f.l, D = K('dark'), ph = Math.max(0.2, h - 0.45), r = clamp(l * 0.045, 0.08, 0.2);
    cyl(D, [0, 0, 0], [0, 0, ph], r * 1.35, r, 10);
    // phần quay (tâm quay ở đỉnh bệ): hộp số + dàn anten nằm ngang
    const acc = new Acc(accs.dark.col, true, 'spin'), m = xform(f), R = new TAcc(acc, m, I.bb);
    box(R, 0, 0, ph + 0.14, 0.42, 0.42, 0.28); box(R, 0.06, 0, ph + 0.28 + 0.16, 0.16, l, 0.32); box(R, 0.15, 0, ph + 0.28 + 0.16, 0.03, l * 0.96, 0.22);
    mv.push({ id: f.id, acc, pivot: m(0, 0, ph), rpm: f.rpm || 24 });
  },
  dome(K, f) { const d = Math.max(0.4, Math.min(f.l, f.w)), ph = Math.max(0.1, f.h - d); cyl(K('dark'), [0, 0, 0], [0, 0, ph + d * 0.12], d * 0.13, d * 0.11, 12); ellipsoid(K('white'), [0, 0, ph + d / 2], d / 2, d / 2, d / 2, 18, 12); },
  whip(K, f) { const h = Math.max(0.5, f.h); cyl(K('dark'), [0, 0, 0], [0, 0, 0.3], 0.07, 0.06, 8); cyl(K('white'), [0, 0, 0.3], [0, 0, h], 0.035, 0.012, 6); },
  raft(K, f) {
    const l = f.l, r = Math.max(0.15, Math.min(f.w, f.h) / 2 * 0.95), D = K('dark'), W = K('white'), zc = Math.max(r, f.h - r);
    for (const u of [-l * 0.3, l * 0.3]) box(D, u, 0, (zc - r * 0.4) / 2, 0.1, r * 1.8, Math.max(0.05, zc - r * 0.4));
    const e = r * 0.45, a = -l / 2 + e, b = l / 2 - e;
    cyl(W, [a, 0, zc], [b, 0, zc], r, r, 16); cyl(W, [a - e, 0, zc], [a, 0, zc], r * 0.55, r, 16); cyl(W, [b, 0, zc], [b + e, 0, zc], r, r * 0.55, 16);
    for (const u of [-l * 0.18, l * 0.18]) cyl(D, [u - 0.03, 0, zc], [u + 0.03, 0, zc], r * 1.03, r * 1.03, 16);
  },
  // neo ở lỗ neo trên mạn: v hướng ra ngoài mạn (mạn trái thì xoay 180°). Miệng lỗ neo (K('hawse')) nằm yên trên vỏ, quả neo rơi được;
  // I.attach: chỗ xích nối vào quả neo (đầu thân neo, sát miệng lỗ neo)
  anchor(K, f, I) {
    const h = f.h, l = f.l, M = K('metal'), t = Math.max(0.08, h * 0.09);
    cyl(K('hawse'), [0, -0.05, h * 0.42], [0, 0.2, h * 0.42], h * 0.17, h * 0.17, 14); I.attach = M.m(0, 0.12, h * 0.45);
    box(M, 0, 0.13, h * 0.05, t * 1.2, t, h * 0.8);
    box(M, 0, 0.15, -h * 0.38, l * 0.55, t * 1.6, t * 1.2);
    for (const s of [-1, 1]) cyl(M, [s * l * 0.22, 0.16, -h * 0.4], [s * l * 0.5, 0.22, -h * 0.05], t * 0.9, t * 0.25, 6);
  },
  windlass(K, f) {
    const l = f.l, w = f.w, h = f.h, D = K('dark'), M = K('metal'), zc = h * 0.55;
    box(D, 0, 0, 0.06, l, w, 0.12);
    cyl(M, [0, -w * 0.16, zc], [0, w * 0.16, zc], h * 0.38, h * 0.38, 16);
    for (const s of [-1, 1]) cyl(D, [0, s * w * 0.2, zc], [0, s * w * 0.48, zc], h * 0.3, h * 0.3, 14);
    box(D, -l * 0.3, 0, h * 0.38, l * 0.35, w * 0.3, h * 0.64);
  },
  bollard(K, f) {
    const l = f.l, w = f.w, h = f.h, D = K('dark'), r = Math.min(w * 0.42, l * 0.18);
    box(D, 0, 0, 0.03, l, w, 0.06);
    for (const s of [-1, 1]) { cyl(D, [s * l * 0.28, 0, 0], [s * l * 0.28, 0, h], r, r, 12); cyl(D, [s * l * 0.28, 0, h - 0.07], [s * l * 0.28, 0, h], r * 1.3, r * 1.3, 12); }
  },
  searchlight(K, f) {
    const l = f.l, w = f.w, h = f.h, D = K('dark'), zc = h * 0.75, r = w * 0.42;
    cyl(D, [0, 0, 0], [0, 0, zc - r], 0.07, 0.06, 8);
    box(D, 0, 0, zc - r * 0.95, 0.12, w * 1.02, 0.08); for (const s of [-1, 1]) box(D, 0, s * w * 0.5, zc - r * 0.45, 0.08, 0.05, r);
    cyl(K('super'), [-l * 0.4, 0, zc], [l * 0.35, 0, zc], r * 0.8, r, 14); cyl(K('white'), [l * 0.35, 0, zc], [l * 0.4, 0, zc], r * 0.92, r * 0.92, 14);
  },
  horn(K, f) { const l = f.l, w = f.w, zc = f.h * 0.7, D = K('dark'); cyl(D, [0, 0, 0], [0, 0, zc], 0.05, 0.05, 8); cyl(D, [-0.1, 0, zc], [0.1, 0, zc], 0.07, 0.07, 8); cyl(K('white'), [-l * 0.35, 0, zc], [l * 0.55, 0, zc], 0.05, w * 0.5, 14); },
  ladder(K, f) {
    const l = f.l, w = f.w, h = f.h, D = K('dark'), W = K('white'), n = Math.max(3, Math.round(h / 0.24));
    for (const s of [-1, 1]) { const v = s * w / 2; cyl(D, [0, v, 0], [l, v, h], 0.05, 0.05, 4); cyl(W, [0, v, 0.9], [l, v, h + 0.9], 0.025, 0.025, 5); cyl(W, [0, v, 0], [0, v, 0.9], 0.022, 0.022, 5); cyl(W, [l, v, h], [l, v, h + 0.9], 0.022, 0.022, 5); }
    for (let i = 1; i < n; i++) box(D, l * i / n, 0, h * i / n, Math.max(0.12, l / n * 0.9), w * 0.96, 0.04);
  },
  funnel(K, f) {
    const l = f.l, w = f.w, h = f.h, rk = h * 0.12, ring = (t, k) => ({ x: -rk * t, y: 0, z: h * t, rx: l / 2 * k, ry: w / 2 * k });
    if (f.n) { const B = K(['red', 'blue', 'green', 'yellow'][(f.n - 1) % 4]); tubeV(K('super'), [ring(0, 1), ring(0.45, 0.97), ring(0.58, 0.955)], 22); tubeV(B, [ring(0.58, 0.955), ring(0.76, 0.925)], 22); tubeV(K('super'), [ring(0.76, 0.925), ring(0.86, 0.9)], 22); }
    else tubeV(K('super'), [ring(0, 1), ring(0.45, 0.97), ring(0.86, 0.9)], 22);
    tubeV(K('dark'), [ring(0.86, 0.9), ring(1, 0.88)], 22);
    for (const s of [-1, 1]) cyl(K('dark'), [-rk * 0.95 + s * l * 0.12, 0, h * 0.9], [-rk * 1.05 + s * l * 0.12, 0, h * 1.12], Math.min(l, w) * 0.07, Math.min(l, w) * 0.06, 8); // ống xả nhô trên đỉnh
  },
  turret(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), M = K('metal'), D = K('dark'), n = clamp(Math.round(f.n || 1), 1, 3), bl = f.bl > 0 ? f.bl : l * 1.2;
    const rb = Math.min(l, w) * 0.46, hb = h * 0.14; tubeV(D, [{ x: 0, y: 0, z: 0, r: rb }, { x: 0, y: 0, z: hb, r: rb }], 22);
    const ring = (k, top) => { const hw = w / 2 * k, tw = w * 0.34 * k, z0 = hb, z1 = hb + (h - hb) * top, zm = z0 + (z1 - z0) * 0.45; return [[-hw, z0], [hw, z0], [hw, zm], [tw, z1], [-tw, z1], [-hw, zm]]; };
    loftRings(S, [{ x: -l * 0.5, rings: [ring(0.92, 0.9)] }, { x: -l * 0.3, rings: [ring(1, 1)] }, { x: l * 0.15, rings: [ring(1, 1)] }, { x: l * 0.5, rings: [ring(0.78, 0.62)] }]);
    const bz = hb + (h - hb) * 0.42, e = Math.tan(5 * Math.PI / 180), r0 = clamp(w * 0.05, 0.05, 0.16), gap = w * 0.2;
    for (let i = 0; i < n; i++) { const v = (i - (n - 1) / 2) * gap, u0 = l * 0.4; cyl(M, [u0, v, bz], [u0 + bl, v, bz + bl * e], r0, r0 * 0.8, 10); cyl(M, [u0 + bl - 0.3, v, bz + (bl - 0.3) * e], [u0 + bl, v, bz + bl * e], r0 * 1.25, r0 * 1.25, 10); }
    box(D, l * 0.44, 0, bz, 0.22, Math.max(gap * n, w * 0.3), (h - hb) * 0.42);
  },
  launcher(K, f) {
    const l = f.l, w = f.w, h = f.h, rows = clamp(Math.round(f.rows || 2), 1, 4), cols = clamp(Math.round(f.cols || 4), 1, 8), el = f.el === undefined ? 15 : clamp(+f.el, 0, 60), D = K('dark');
    const ph = h * 0.32, mn = Math.min(l, w); cyl(D, [0, 0, 0], [0, 0, ph], mn * 0.22, mn * 0.18, 12); box(D, 0, 0, ph + 0.05, l * 0.3, w * 0.7, 0.1);
    const bh = Math.max(0.2, h - ph - 0.1) * Math.cos(el * Math.PI / 180), loc = { el, dw: ph + 0.1 + bh / 2 + Math.sin(el * Math.PI / 180) * l / 2 }, Sb = K('super', loc), T = K('dark', loc);
    box(Sb, 0, 0, 0, l, w, bh);
    const cw = w / cols, chh = bh / rows, rt = Math.min(cw, chh) * 0.36;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const v = -w / 2 + cw * (j + 0.5), z = -bh / 2 + chh * (i + 0.5); cyl(T, [l / 2 - 0.02, v, z], [l / 2 + 0.05, v, z], rt, rt, 10); }
  },
  boat(K, f) {
    const l = f.l, w = f.w, h = f.h;
    ellipsoid(K('orange'), [0, 0, h * 0.38], l / 2, w / 2, h * 0.38, 18, 10);
    box(K('white'), -l * 0.05, 0, h * 0.78, l * 0.5, w * 0.72, h * 0.34);
  },
  // cần cẩu: trụ tròn, ca bin, cần (hai thanh dàn) ngóc el độ về hướng u, móc treo
  crane(K, f) {
    const l = f.l, w = f.w, h = f.h, Y = K('yellow'), D = K('dark'), el = (f.el === undefined ? 35 : clamp(+f.el, 0, 80)) * Math.PI / 180, ph = h * 0.62, rp = w * 0.24;
    cyl(Y, [0, 0, 0], [0, 0, ph], rp * 1.1, rp, 16); cyl(D, [0, 0, ph - 0.1], [0, 0, ph + 0.05], rp * 1.35, rp * 1.35, 16);
    const hl = w * 1.15, hh = h - ph; box(Y, -hl * 0.1, 0, ph + hh / 2 + 0.05, hl, w * 0.85, hh); box(K('white'), hl * 0.36, w * 0.28, ph + hh * 0.62, hl * 0.22, w * 0.3, hh * 0.5);
    const p0 = [hl * 0.25, 0, ph + hh * 0.35], tip = [p0[0] + l * Math.cos(el), 0, p0[2] + l * Math.sin(el)], r = clamp(w * 0.05, 0.06, 0.18);
    for (const s of [-1, 1]) cyl(Y, [p0[0], s * w * 0.28, p0[2]], [tip[0], s * w * 0.05, tip[2]], r, r * 0.7, 6);
    for (let i = 1; i < 6; i++) { const t = i / 6, a = [p0[0] + (tip[0] - p0[0]) * t, 0, p0[2] + (tip[2] - p0[2]) * t], wv = w * (0.28 + (0.05 - 0.28) * t); cyl(Y, [a[0], -wv, a[2]], [a[0], wv, a[2]], r * 0.5, r * 0.5, 4); }
    cyl(D, [-hl * 0.3, 0, ph + hh + 0.05], tip, r * 0.25, r * 0.25, 4); // dây nâng cần
    const hk = Math.max(1, Math.min(tip[2] - 1, l * 0.25)); cyl(D, tip, [tip[0], 0, tip[2] - hk], r * 0.2, r * 0.2, 4); box(D, tip[0], 0, tip[2] - hk - 0.2, 0.35, 0.3, 0.4);
  },
  // nắp hầm hàng: thành miệng hầm (màu vỏ) + các tấm nắp hơi gồ (màu boong), gân ngang
  hatch(K, f) {
    const l = f.l, w = f.w, h = f.h, hc = h * 0.6, n = Math.max(1, Math.round(l / 4)), pl = l / n, P = K('deck'), D = K('dark');
    box(K('hull'), 0, 0, hc / 2, l, w, hc);
    for (let i = 0; i < n; i++) { const u = -l / 2 + pl * (i + 0.5); loftRings(P, [{ x: u - pl / 2 + 0.04, rings: [[[-w / 2, hc], [w / 2, hc], [w / 2, hc + (h - hc) * 0.55], [0, h], [-w / 2, hc + (h - hc) * 0.55]]] }, { x: u + pl / 2 - 0.04, rings: [[[-w / 2, hc], [w / 2, hc], [w / 2, hc + (h - hc) * 0.55], [0, h], [-w / 2, hc + (h - hc) * 0.55]]] }]); }
    for (let i = 1; i < n; i++) box(D, -l / 2 + pl * i, 0, hc + (h - hc) * 0.3, 0.1, w * 1.01, (h - hc) * 0.6);
  },
  // container 20 ft xếp theo dãy / hàng / tầng, màu theo băm số (vị trí đặt) để không đổi mỗi lần dựng
  containers(K, f) {
    const l = f.l, w = f.w, h = f.h, nb = Math.max(1, Math.round(l / 6.1)), nr = Math.max(1, Math.round(w / 2.44)), nt = Math.max(1, Math.round(h / 2.6)), cl = l / nb, cw = w / nr, ch = h / nt;
    const cols = ['red', 'blue', 'green', 'yellow', 'white', 'orange', 'cgrey', 'blue', 'red', 'cgrey'], seed = Math.round((f.x || 0) * 7 + (f.y || 0) * 13 + (f.z || 0) * 3);
    const hs = (a, b, c) => { let q = Math.imul(a + 31, 73856093) ^ Math.imul(b + 17, 19349663) ^ Math.imul(c + 7, 83492791) ^ Math.imul(seed, 2654435761); q = Math.imul(q ^ (q >>> 13), 1274126177); return ((q ^ (q >>> 16)) >>> 0) / 4294967296; };
    for (let i = 0; i < nb; i++) for (let j = 0; j < nr; j++) for (let k = 0; k < nt; k++) {
      if (k === nt - 1 && nt > 1 && hs(i, j, 99) < 0.18) continue; // tầng trên cùng thiếu vài chiếc
      const A = K(cols[Math.floor(hs(i, j, k) * cols.length)]), u = -l / 2 + cl * (i + 0.5), v = -w / 2 + cw * (j + 0.5), z = ch * k;
      box(A, u, v, z + ch * 0.48, cl - 0.18, cw - 0.1, ch * 0.96);
      box(A, u, v, z + ch * 0.48, cl - 0.05, cw - 0.32, ch * 0.9); // gân hai đầu (lồi nhẹ)
    }
  },
  // ống phóng lôi: n ống song song trên bệ, miệng ống về hướng u
  torpedo(K, f) {
    const l = f.l, w = f.w, h = f.h, n = clamp(Math.round(f.n || 2), 1, 4), S = K('super'), D = K('dark'), r = Math.min(w / n * 0.42, h * 0.36), zc = h - r * 1.05;
    box(D, -l * 0.05, 0, zc * 0.4, l * 0.45, w * 0.7, zc * 0.8); cyl(D, [-l * 0.05, 0, 0], [-l * 0.05, 0, zc * 0.25], w * 0.42, w * 0.42, 16);
    for (let i = 0; i < n; i++) { const v = (i - (n - 1) / 2) * (w / n); cyl(S, [-l / 2, v, zc], [l / 2, v, zc], r, r, 14); cyl(D, [l / 2 - 0.08, v, zc], [l / 2, v, zc], r * 1.12, r * 1.12, 14); cyl(D, [-l / 2, v, zc], [-l / 2 + 0.12, v, zc], r * 1.08, r * 1.08, 14); }
  },
  // cầu dẫn mũi: tấm dày l, rộng w, dài h dựng lên từ bản lề, ngả el độ về phía u; có gân ngang
  ramp(K, f) {
    const l = f.h, w = f.w, h = Math.min(f.l, f.h * 0.3), el = f.el === undefined ? 12 : clamp(+f.el, -30, 80), loc = { el: 90 - el };
    box(K('hull', loc), l / 2, 0, h / 2, l, w, h);
    const R = K('dark', loc); for (let i = 1; i < 5; i++) box(R, l * i / 5, 0, -0.04, 0.14, w * 0.96, 0.1);
    for (const s of [-1, 1]) box(R, l / 2, s * (w / 2 - 0.06), -0.06, l, 0.12, 0.14); // gờ hai mép
    cyl(K('dark'), [0, -w / 2, 0.1], [0, w / 2, 0.1], 0.18, 0.18, 10);
    if (f.n) { // cáp nâng cầu dẫn: từ hai góc trên của tấm về tời nhỏ phía sau trên boong
      const e = el * Math.PI / 180, top = [l * Math.sin(e), l * Math.cos(e)], D = K('dark'), back = -Math.max(3, l * 1.2);
      for (const s of [-1, 1]) { const v = s * (w / 2 - 0.25); cyl(D, [top[0], v, top[1]], [back, v * 1.05, 1.1], 0.03, 0.03, 4); box(D, back - 0.3, v * 1.05, 0.45, 1.0, 0.8, 0.9); cyl(K('metal'), [back - 0.3, v * 1.05 - 0.45, 0.6], [back - 0.3, v * 1.05 + 0.45, 0.6], 0.3, 0.3, 10); }
    }
  },
  // đường ống boong (tàu dầu): 3 ống dọc + lối đi trên cao có trụ đỡ
  pipes(K, f) {
    const l = f.l, w = f.w, h = f.h, P = K('white'), S = K('super'), D = K('dark'), rp = clamp(w * 0.07, 0.08, 0.25);
    for (const k of [-1, 0, 1]) { const v = k * w * 0.3, z = rp + 0.25; cyl(P, [-l / 2, v, z], [l / 2, v, z], rp, rp, 10); }
    for (let u = -l / 2 + 1; u <= l / 2 - 1; u += 4) { box(D, u, 0, 0.15, 0.2, w * 0.9, 0.3); cyl(D, [u, 0, 0], [u, 0, h - 0.08], 0.07, 0.07, 6); }
    box(S, 0, 0, h - 0.04, l, Math.min(1, w * 0.4), 0.08);
    for (const s of [-1, 1]) cyl(P, [-l / 2, s * Math.min(0.5, w * 0.2), h + 0.9], [l / 2, s * Math.min(0.5, w * 0.2), h + 0.9], 0.025, 0.025, 4);
  },
  // vòm VSAT: trụ ngắn + đế, vòm trắng hơi cao hơn rộng, gờ ghép giữa vòm
  vsat(K, f) {
    const d = Math.max(0.3, Math.min(f.l, f.w)), D = K('dark'), W = K('white'), rz = d * 0.54, ph = Math.max(0.12, f.h - 2 * rz);
    cyl(D, [0, 0, 0], [0, 0, 0.06], d * 0.3, d * 0.3, 14); cyl(D, [0, 0, 0], [0, 0, ph + rz * 0.2], d * 0.09, d * 0.09, 10);
    ellipsoid(W, [0, 0, ph + rz], d / 2, d / 2, rz, 20, 14); cyl(K('cgrey'), [0, 0, ph + rz * 0.96], [0, 0, ph + rz * 1.04], d * 0.505, d * 0.505, 24);
  },
  // cửa ra vào trên vách: u hướng ra ngoài vách; khung tối, cánh cửa xám nhô nhẹ, ngưỡng, bản lề, tay khóa
  door(K, f) {
    const t = Math.max(0.03, f.l), w = f.w, h = f.h, D = K('dark'), C = K('cgrey'), M = K('metal'), fw = Math.max(0.04, w * 0.07), sill = Math.min(0.3, h * 0.12);
    for (const s of [-1, 1]) box(D, t / 2, s * (w / 2 + fw / 2), h / 2, t, fw, h); box(D, t / 2, 0, h + fw / 2, t, w + 2 * fw, fw); box(D, t * 0.7, 0, sill / 2, t * 1.4, w + 2 * fw, sill);
    box(C, t * 0.65, 0, sill + (h - sill) / 2, t * 0.9, w * 0.98, h - sill - 0.02);
    for (const z of [sill + (h - sill) * 0.18, sill + (h - sill) * 0.82]) box(M, t * 1.25, -w * 0.47, z, t * 0.5, 0.05, 0.16);
    for (const z of [sill + (h - sill) * 0.3, sill + (h - sill) * 0.55, sill + (h - sill) * 0.8]) cyl(M, [t * 1.1, w * 0.38, z], [t * 1.1 + 0.07, w * 0.38, z], 0.02, 0.02, 6);
  },
  // cửa sổ tròn: vành kim loại + kính tối, tâm ở giữa h
  porthole(K, f) {
    const t = Math.max(0.03, f.l), r = Math.min(f.w, f.h) / 2, zc = f.h / 2;
    cyl(K('cgrey'), [0, 0, zc], [t, 0, zc], r, r, 22); cyl(K('black'), [t, 0, zc], [t + 0.012, 0, zc], r * 0.78, r * 0.78, 22);
  },
  // thang dọc sát vách: 2 tay vịn, bậc tròn mỗi 0,3 m, giá đỡ bắt vào vách
  vladder(K, f) {
    const off = Math.max(0.08, f.l), w = f.w, h = f.h, D = K('dark'), W = K('white');
    for (const s of [-1, 1]) { cyl(W, [off, s * w / 2, 0], [off, s * w / 2, h + 0.9], 0.025, 0.025, 6); for (const z of [0.3, h * 0.5, h]) cyl(D, [0, s * w / 2, z], [off, s * w / 2, z], 0.018, 0.018, 5); }
    for (let z = 0.3; z < h + 0.01; z += 0.3) cyl(D, [off, -w / 2, z], [off, w / 2, z], 0.016, 0.016, 5);
  },
  // ---------- vũ khí: hình đơn giản theo kích thước tổng thể; xoay = hướng nòng, el = góc ngóc nòng (phần ngóc dựng trong hệ quay quanh trục nòng) ----------
  ak176(K, f) {
    const l = f.l, w = f.w, h = f.h, el = clamp(+f.el || 0, -15, 85), S = K('super'), D = K('dark'), hb = h * 0.08;
    tubeV(D, [{ x: 0, y: 0, z: 0, r: w * 0.47 }, { x: 0, y: 0, z: hb, r: w * 0.47 }], 24);
    // tháp: hông thẳng, vai bo, nóc thấp dần về hai đầu, mặt trước dốc
    const ring = (k, zt) => { const hw = w / 2 * k, z1 = hb + (zt - hb) * 0.5, z2 = hb + (zt - hb) * 0.86; return [[-hw, hb], [hw, hb], [hw, z1], [hw * 0.8, z2], [hw * 0.42, zt], [-hw * 0.42, zt], [-hw * 0.8, z2], [-hw, z1]]; };
    loftRings(S, [{ x: -l * 0.5, rings: [ring(0.82, h * 0.8)] }, { x: -l * 0.32, rings: [ring(1, h)] }, { x: l * 0.18, rings: [ring(1, h * 0.98)] }, { x: l * 0.5, rings: [ring(0.62, h * 0.7)] }]);
    const tu = l * 0.42, tz = h * 0.5, E = { el, du: tu, dw: tz }, bl = f.bl > 0 ? f.bl : 4.48, r0 = clamp(w * 0.032, 0.05, 0.11), B = K('metal', E);
    box(K('dark', E), 0.12, 0, 0, 0.42, w * 0.24, h * 0.26); // giáp chân nòng
    cyl(B, [0.3, 0, 0], [bl, 0, 0], r0 * 1.3, r0, 12); cyl(B, [bl - 0.32, 0, 0], [bl, 0, 0], r0 * 1.45, r0 * 1.45, 12);
    box(D, -l * 0.15, w * 0.3, h * 0.99, 0.5, 0.35, 0.12); // nắp ngắm trên nóc
  },
  ak630(K, f) {
    const l = f.l, w = f.w, h = f.h, el = clamp(+f.el || 0, -12, 88), S = K('super'), D = K('dark'), rb = w / 2;
    tubeV(D, [{ x: 0, y: 0, z: 0, r: rb }, { x: 0, y: 0, z: h * 0.1, r: rb }], 22);
    tubeV(S, [{ x: 0, y: 0, z: h * 0.1, r: rb * 0.92 }, { x: 0, y: 0, z: h * 0.42, r: rb * 0.86 }], 22);
    // đầu quay bo tròn
    const hz = h * 0.42, hh = h - hz, rx = l * 0.38, ry = w * 0.44, x0 = -l * 0.08;
    tubeV(S, [{ x: x0, y: 0, z: hz, rx, ry }, { x: x0, y: 0, z: hz + hh * 0.45, rx: rx * 1.02, ry: ry * 1.02 }, { x: x0, y: 0, z: hz + hh * 0.8, rx: rx * 0.86, ry: ry * 0.86 }, { x: x0, y: 0, z: h, rx: rx * 0.45, ry: ry * 0.45 }], 20);
    // cụm 6 nòng trong ống áo nước
    const E = { el, du: l * 0.18, dw: hz + hh * 0.42 }, bl = f.bl > 0 ? f.bl : 1.63, rj = clamp(w * 0.13, 0.08, 0.2), M = K('metal', E), Dn = K('dark', E);
    cyl(M, [0, 0, 0], [bl * 0.82, 0, 0], rj, rj * 0.92, 16); cyl(Dn, [bl * 0.82 - 0.04, 0, 0], [bl * 0.84, 0, 0], rj * 0.75, rj * 0.75, 12);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * Math.PI, v = Math.cos(a) * rj * 0.45, z = Math.sin(a) * rj * 0.45; cyl(Dn, [bl * 0.8, v, z], [bl, v, z], rj * 0.13, rj * 0.13, 6); }
  },
  ak230(K, f) {
    const l = f.l, w = f.w, h = f.h, el = clamp(+f.el || 0, -12, 87), S = K('super'), D = K('dark'), hb = h * 0.1;
    tubeV(D, [{ x: 0, y: 0, z: 0, r: Math.min(l, w) * 0.46 }, { x: 0, y: 0, z: hb, r: Math.min(l, w) * 0.46 }], 24);
    // tháp vòm
    const rx = l * 0.46, ry = w * 0.48, H = h - hb, x0 = -l * 0.04;
    tubeV(S, [{ x: x0, y: 0, z: hb, rx, ry }, { x: x0, y: 0, z: hb + H * 0.35, rx: rx * 0.97, ry: ry * 0.97 }, { x: x0, y: 0, z: hb + H * 0.68, rx: rx * 0.82, ry: ry * 0.82 }, { x: x0, y: 0, z: hb + H * 0.9, rx: rx * 0.55, ry: ry * 0.55 }, { x: x0, y: 0, z: h, rx: rx * 0.2, ry: ry * 0.2 }], 22);
    const tz = hb + H * 0.42, E = { el, du: l * 0.32, dw: tz }, bl = f.bl > 0 ? f.bl : 1.93, r0 = clamp(w * 0.022, 0.03, 0.06), M = K('metal', E), gap = w * 0.12;
    box(K('dark', E), 0.05, 0, 0, 0.3, gap * 2 + 0.25, H * 0.3); // ô hở cho nòng
    for (const s of [-1, 1]) { cyl(M, [0.15, s * gap, 0], [bl, s * gap, 0], r0 * 1.4, r0, 10); cyl(M, [bl - 0.15, s * gap, 0], [bl, s * gap, 0], r0 * 1.5, r0 * 1.5, 10); }
  },
  // bệ hở có tấm chắn (25 / 37 mm): trụ bệ, giá súng, tấm chắn trước + hai cánh, ghế xạ thủ
  g25(K, f) { openMount(K, f, { twin: 'stack', jacket: false, el: clamp(+f.el || 0, -10, 85), bl: f.bl > 0 ? f.bl : 2.0 }); },
  g37(K, f) { openMount(K, f, { twin: 'side', jacket: true, el: clamp(+f.el || 0, -10, 85), bl: f.bl > 0 ? f.bl : 2.3 }); },
  mg127(K, f) { mgMount(K, f, { big: false }); },
  mg145(K, f) { mgMount(K, f, { big: true }); },
  // cột đơn: thân tròn thon, sàn có lan can ở 70%, xà treo cờ ở 86%, cột ngọn
  mast(K, f, I) {
    const h = f.h, r0 = Math.max(0.06, f.w / 2), A = K('white'), D = K('dark'), zp = h * 0.7, zy = h * 0.86, span = Math.max(0.6, f.l / 2), ps = Math.max(0.8, Math.min(2.4, h * 0.2));
    cyl(A, [0, 0, 0], [0, 0, h], r0, r0 * 0.45, 12);
    box(D, 0, 0, zp, ps, ps, 0.08); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cyl(A, [a * ps / 2, b * ps / 2, zp], [a * ps / 2, b * ps / 2, zp + 0.7], 0.018, 0.018, 4);
    for (const [p0, p1] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) cyl(A, [p0[0] * ps / 2, p0[1] * ps / 2, zp + 0.7], [p1[0] * ps / 2, p1[1] * ps / 2, zp + 0.7], 0.018, 0.018, 4);
    for (const s of [-1, 1]) cyl(A, [0, 0, zp - ps * 0.6], [0, s * ps * 0.5, zp - 0.04], 0.03, 0.03, 4); // giá đỡ sàn
    cyl(A, [0, -span, zy], [0, span, zy], 0.045, 0.045, 6); const tm = h * 0.16; cyl(A, [0, 0, h], [0, 0, h + tm], r0 * 0.3, r0 * 0.15, 8);
    I.yard = { z: f.z + zy, span }; I.top = f.z + h + tm;
  },
  vent(K, f) {
    const l = f.l, w = f.w, h = f.h, r = Math.min(l, w) * 0.3, S = K('white'), D = K('dark');
    if ((f.n || 1) >= 2) { cyl(S, [0, 0, 0], [0, 0, h * 0.75], r, r, 12); cyl(S, [0, 0, h * 0.75], [r * 1.2, 0, h * 0.98], r, r, 12); cyl(D, [r * 1.2, 0, h * 0.98], [r * 2.2, 0, h * 0.62], r, r * 1.15, 12); }
    else { cyl(S, [0, 0, 0], [0, 0, h * 0.8], r, r, 12); cyl(S, [0, 0, h * 0.8], [0, 0, h * 0.86], Math.min(l, w) / 2, Math.min(l, w) / 2, 14); ellipsoid(S, [0, 0, h * 0.86], Math.min(l, w) / 2, Math.min(l, w) / 2, h * 0.14, 14, 6); }
  },
  davit(K, f) {
    const l = f.l, w = f.w, h = f.h, A = K('white'), D = K('dark'), r = Math.max(0.05, Math.min(0.12, h * 0.035));
    for (const u of [-l / 2, l / 2]) { box(D, u, 0, 0.1, 0.5, 0.6, 0.2); const p0 = [u, -0.1, 0], p1 = [u, w * 0.15, h * 0.75], p2 = [u, w * 0.75, h], p3 = [u, w, h * 0.92]; cyl(A, p0, p1, r, r, 8); cyl(A, p1, p2, r, r * 0.9, 8); cyl(A, p2, p3, r * 0.9, r * 0.8, 8); cyl(D, p3, [u, w, h * 0.55], r * 0.25, r * 0.25, 4); }
    cyl(A, [-l / 2, w * 0.15, h * 0.75], [l / 2, w * 0.15, h * 0.75], r * 0.6, r * 0.6, 6); // thanh giằng
  },
  chaff(K, f) {
    const l = f.l, w = f.w, h = f.h, rows = clamp(Math.round(f.rows || 2), 1, 3), cols = clamp(Math.round(f.cols || 3), 1, 6), el = (f.el === undefined ? 45 : clamp(+f.el, 0, 85)) * Math.PI / 180, D = K('dark'), S = K('super');
    box(D, 0, 0, h * 0.15, l * 0.7, w * 0.9, h * 0.3); const r = Math.min(w / cols, h / rows) * 0.36, tl = l * 0.75;
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const v = -w / 2 + w * (j + 0.5) / cols, z0 = h * 0.3 + r + i * r * 2.3, u0 = -tl / 2 * Math.cos(el); cyl(S, [u0, v, z0], [u0 + tl * Math.cos(el), v, z0 + tl * Math.sin(el)], r, r, 10); }
  },
  locker(K, f) { const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'); box(S, 0, 0, h * 0.45, l, w, h * 0.9); box(S, 0, 0, h * 0.93, l * 1.04, w * 1.06, h * 0.08); box(D, l * 0.25, w / 2 + 0.01, h * 0.6, 0.08, 0.03, 0.12); },
  staff(K, f) { const h = Math.max(0.6, f.h), r = Math.max(0.03, f.w / 2); cyl(K('dark'), [0, 0, 0], [0, 0, 0.15], r * 2.2, r * 2.2, 8); cyl(K('white'), [0, 0, 0.15], [0, 0, h], r, r * 0.6, 8); ellipsoid(K('white'), [0, 0, h + r * 1.2], r * 1.6, r * 1.6, r * 1.6, 10, 6); },
  breakwater(K, f) {
    const l = f.l, w = f.w, h = f.h, t = 0.06, S = K('hull'), D = K('dark'), n = 5;
    for (const s of [-1, 1]) { loftRings(S, [{ x: -l / 2, rings: [[[s * w / 2 - t, 0], [s * w / 2 + t, 0], [s * w / 2 + t, h * 0.8], [s * w / 2 - t, h * 0.8]]] }, { x: l / 2, rings: [[[s * 0.05 - t, 0], [s * 0.05 + t, 0], [s * 0.05 + t, h], [s * 0.05 - t, h]]] }]);
      for (let i = 1; i < n; i++) { const k = i / n, u = -l / 2 + l * k, v = s * (w / 2 + (0.05 - w / 2) * k); cyl(D, [u - 0.4, v, 0], [u, v, h * (0.8 + 0.2 * k) * 0.9], 0.03, 0.03, 4); } }
  },
  lashing(K, f) {
    const l = f.l, w = f.w, h = f.h, A = K('cgrey'), Y = K('yellow'), nb = Math.max(2, Math.round(w / 2.5));
    for (let i = 0; i <= nb; i++) { const v = -w / 2 + w * i / nb; cyl(A, [0, v, 0], [0, v, h], 0.08, 0.08, 6); }
    for (const z of [h * 0.45, h]) { box(A, 0, 0, z, l * 0.9, w, 0.1); cyl(Y, [l * 0.45, -w / 2, z + 1], [l * 0.45, w / 2, z + 1], 0.025, 0.025, 4); cyl(Y, [-l * 0.45, -w / 2, z + 1], [-l * 0.45, w / 2, z + 1], 0.025, 0.025, 4); }
    for (let i = 0; i < nb; i++) { const v0 = -w / 2 + w * i / nb, v1 = v0 + w / nb; cyl(A, [0, v0, 0.1], [0, v1, h * 0.45], 0.04, 0.04, 4); }
  },
  fender(K, f) { const l = f.l, r = Math.max(0.1, Math.min(f.w, f.h) / 2); cyl(K('black'), [-l / 2 + r, 0, r], [l / 2 - r, 0, r], r, r, 12); ellipsoid(K('black'), [-l / 2 + r, 0, r], r, r, r, 10, 6); ellipsoid(K('black'), [l / 2 - r, 0, r], r, r, r, 10, 6); }
};
// dựng một chi tiết vào các bộ gom màu (accs); radar thêm phần quay vào movers. Trả { bb, yard?, top? }
// bệ pháo hở (25 / 37 mm)
function openMount(K, f, o) {
  const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), el = o.el;
  cyl(D, [0, 0, 0], [0, 0, 0.08], w * 0.42, w * 0.42, 18); cyl(S, [0, 0, 0.08], [0, 0, h * 0.38], w * 0.2, w * 0.16, 14);
  box(S, -l * 0.04, 0, h * 0.45, l * 0.5, w * 0.62, h * 0.16); // giá quay
  // tấm chắn trước + hai cánh
  const sh = h * 0.42, sz = h * 0.62; box(S, l * 0.16, 0, sz, 0.04, w * 0.7, sh); for (const s of [-1, 1]) box(S, l * 0.06, s * w * 0.42, sz, l * 0.22, 0.04, sh * 0.9);
  for (const s of [-1, 1]) box(D, -l * 0.3, s * w * 0.3, h * 0.5, 0.3, 0.25, 0.08); // ghế xạ thủ
  const E = { el, du: l * 0.05, dw: h * 0.66 }, M = K('metal', E), Dn = K('dark', E), bl = o.bl, r0 = clamp(w * 0.022, 0.025, 0.05);
  const offs = o.twin === 'stack' ? [[0, -0.11], [0, 0.11]] : [[-w * 0.13, 0], [w * 0.13, 0]];
  for (const [v, z] of offs) {
    box(Dn, -0.2, v, z, 0.75, 0.15, 0.15); // khóa nòng
    if (o.jacket) { cyl(M, [0.15, v, z], [bl * 0.55, v, z], r0 * 2.1, r0 * 2.1, 12); cyl(M, [bl * 0.55, v, z], [bl, v, z], r0, r0 * 0.9, 10); }
    else cyl(M, [0.15, v, z], [bl, v, z], r0 * 1.15, r0 * 0.9, 10);
    cyl(Dn, [bl, v, z], [bl + 0.22, v, z], r0 * 1.2, r0 * 1.7, 10); // loa giảm lửa
  }
}
// súng máy trên trụ (12,7 / 14,5 mm): trụ, giá, thân súng, nòng (14,5: ống tản nhiệt), hộp đạn, tay cầm, tấm chắn; n = 2: hai khẩu cạnh nhau
function mgMount(K, f, o) {
  const l = f.l, w = f.w, h = f.h, D = K('dark'), S = K('super'), el = clamp(+f.el || 0, -10, 80), n = clamp(Math.round(f.n || 1), 1, 2), big = o.big;
  const rp = big ? 0.09 : 0.055, pz = h * 0.66; cyl(D, [0, 0, 0], [0, 0, 0.05], rp * 3, rp * 3, 14); cyl(D, [0, 0, 0.05], [0, 0, pz], rp, rp * 0.9, 10);
  const E = { el, du: 0, dw: pz + (big ? 0.12 : 0.08) }, Dn = K('dark', E), M = K('metal', E), Sh = K('super', E), bl = f.bl > 0 ? f.bl : big ? 1.35 : 1.07, gap = n > 1 ? Math.max(0.28, w * 0.4) : 0, rb = big ? 0.026 : 0.02;
  box(Dn, -0.05, 0, -0.06, 0.4, Math.max(0.16, gap + 0.16), 0.08); // giá
  const rl = big ? 1.0 : 0.75, rcv = Math.max(0.25, l * 0.45 - bl * 0.3);
  for (let i = 0; i < n; i++) {
    const v = (i - (n - 1) / 2) * gap; box(Dn, -rl * 0.35, v, 0.02, rl, big ? 0.2 : 0.14, big ? 0.22 : 0.16); // thân súng
    const u0 = rl * 0.15; if (big) cyl(M, [u0, v, 0.03], [u0 + bl * 0.7, v, 0.03], rb * 2, rb * 2, 10); cyl(M, [u0, v, 0.03], [u0 + bl, v, 0.03], rb, rb * 0.9, 8);
    cyl(Dn, [u0 + bl, v, 0.03], [u0 + bl + (big ? 0.12 : 0.09), v, 0.03], rb * 1.4, rb * 1.8, 8); // loa giảm lửa
    box(K('green', E), -rl * 0.3, v + (big ? 0.2 : 0.15) * (i ? 1 : -1), -0.02, 0.3, 0.12, 0.22); // hộp đạn
    for (const s of [-1, 1]) cyl(Dn, [-rl * 0.85, v + s * 0.06, 0.02], [-rl * 0.85 - 0.12, v + s * 0.06, 0.02], 0.018, 0.018, 6); // tay cầm
  }
  box(Sh, Math.min(0.35, rcv), 0, 0.12, 0.03, Math.max(w * 0.9, gap + 0.5), big ? 0.6 : 0.45); // tấm chắn
}
Object.assign(B, B2, B3);
// lớp màu chính của một loại (lớp nhiều tam giác nhất, không kể phần tối / kim loại) — «Màu riêng» của chi tiết đổi lớp này
const MAIN = {};
export function mainColor(kind) {
  if (MAIN[kind] !== undefined) return MAIN[kind]; const K = FIT_KINDS[kind]; if (!K || K.nav || K.block || kind === 'containers') return (MAIN[kind] = null);
  const accs = Object.fromEntries(['hull', 'super', 'dark', 'deck', 'metal', 'white', 'orange', 'yellow', 'red', 'blue', 'green', 'cgrey', 'black', 'wood', 'bronze', 'boot'].map((c) => [c, new Acc(0, true)])), mv = [];
  // phần quay mang tên lớp màu qua số màu giả
  Object.values(accs).forEach((a, i) => { a.col = i; }); buildFit(Object.assign(fitDefaults(kind, 60), { id: '_', x: 0, y: 0, z: 0 }), accs, mv); const names = Object.keys(accs), cnt = names.map((c) => accs[c].idx.length); for (const m of mv) cnt[m.acc.col] += m.acc.idx.length;
  let best = null, bn = 0; names.forEach((c, i) => { if (!['dark', 'metal', 'black', 'deck'].includes(c) && cnt[i] > bn) { bn = cnt[i]; best = c; } }); return (MAIN[kind] = best || 'dark');
}
// bộ gom của một màu tự chọn «#rrggbb»; accs.$hex do model.js cấp (gom chung mọi chi tiết cùng màu), không có thì dùng màu thượng tầng
const hexAcc = (accs, c) => (accs.$hex ? accs.$hex(c) : accs.super);
export function buildFit(f, accs, movers) {
  const K0 = FIT_KINDS[f.kind]; if (!K0 || !B[f.kind]) return null;
  const g = Object.assign(fitDefaults(f.kind, 60), f); for (const k of ['l', 'w', 'h']) g[k] = Math.max(0.03, +g[k] || K0[k]);
  if (K0.q && !(Array.isArray(g.q) && (K0.qv ? g.q.length >= K0.qv : g.q.length === K0.q.length))) g.q = K0.q.map((p) => p.slice());
  // màu riêng của chi tiết: thay lớp màu chính
  let A = accs; if (typeof f.col === 'string' && f.col[0] === '#' && !K0.nav) { const mc = K0.my ? null : mainColor(f.kind); if (mc) { A = Object.assign({}, accs, { [mc]: hexAcc(accs, f.col) }); if (accs.$hex) Object.defineProperty(A, '$hex', { value: accs.$hex }); } }
  const bb = newBB(), I = { bb }, K = (c, loc) => new TAcc(A[c] || (c === 'hawse' ? A.metal : c === 'wood' || c === 'bronze' ? A.yellow : null) || (c[0] === '#' ? hexAcc(A, c) : null) || A.super, xform(g, loc), bb);
  B[f.kind](K, g, I, movers || [], A);
  return I;
}
// ---------- thư viện của người dùng: chi tiết tự ghép ----------
// def = { id, name, l, w, h, solids: [{ c: 'hull' | 'super' | 'dark' | '#rrggbb', rings (hệ riêng u, v, w; vòng dưới → trên), top? }], fits: [chi tiết thư viện, x / y / z theo hệ riêng] }
export function registerLib(defs) {
  for (const d of Array.isArray(defs) ? defs : Object.values(defs || {})) {
    if (!d || !d.id || !(d.solids || d.fits)) continue; const kind = 'my:' + d.id; if (FIT_KINDS[kind] && FIT_KINDS[kind].def === d) continue;
    FIT_KINDS[kind] = { g: 'Của tôi', name: d.name || 'Chi tiết của tôi', l: d.l, w: d.w, h: d.h, my: true, def: d, wall: !!d.wall, mid: !!d.wall, tip: 'Chi tiết bạn tự ghép' + (d.from ? ' từ tàu «' + d.from + '»' : '') }; delete MAIN[kind];
    B[kind] = (K, f, I, mv, accs) => {
      const sx = f.l / (d.l || 1), sy = f.w / (d.w || 1) * (f.flip ? -1 : 1), sz = f.h / (d.h || 1), col = typeof f.col === 'string' && f.col[0] === '#' ? f.col : null;
      for (const s of d.solids || []) { const T = K(col && s.c !== 'dark' ? col : s.c || 'super'); if (s.win) T.inner.wb = s.win.map((z) => f.z + z * sz); buildCornerSolid(T, s.rings.map((r) => r.map((p) => [p[0] * sx, p[1] * sy, p[2] * sz]))); T.inner.wb = null; }
      const T = xform(f), ay = Math.abs(sy);
      for (const q0 of d.fits || []) {
        if (!FIT_KINDS[q0.kind] || q0.kind === kind) continue; let q = q0; if (f.flip) q = Object.assign(mirrorFit(q0), {}); const c = Math.abs(Math.cos((q.rot || 0) * Math.PI / 180)), sn = Math.sqrt(Math.max(0, 1 - c * c)), p = T(q.x * sx, q.y * ay, q.z * sz);
        const n = Object.assign({}, q, { id: f.id, x: p[0], y: p[1], z: p[2], rot: (q.rot || 0) + (f.rot || 0), l: q.l * (c * sx + sn * ay), w: q.w * (c * ay + sn * sx), h: q.h * sz }); if (n.q) n.q = n.q.map(([u, v, w]) => [u * sx, v * ay, w * sz]); if (col && !n.col) n.col = col;
        const J = buildFit(n, accs, mv); if (J) for (let i = 0; i < 6; i++) I.bb[i] = i < 3 ? Math.min(I.bb[i], J.bb[i]) : Math.max(I.bb[i], J.bb[i]);
      }
    };
  }
}
