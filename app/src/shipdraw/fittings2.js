// Thư viện chi tiết, phần 2 (thuần JS): 52 chi tiết người dùng duyệt ngày 23/12/2026 — radar tìm kiếm / điều khiển bắn, vòm, tháp cột, đồ boong,
// cửa lá chớp, cửa sổ vuông, xuồng cao su, giá bè, cần cẩu nhỏ, ống khói vuông, hộp khí xả, giá ống phóng, trực thăng, sàn bay, chân vịt, bánh lái, cột buồm, buồm, dây.
// Hình CHUNG CHUNG theo kích thước nhập; vũ khí chỉ có hình dáng ngoài. Hệ riêng: u về trước, v sang phải, w lên từ điểm đặt.
// pf: ô nhập riêng của loại [[khóa, nhãn, số lẻ, mặc định]…]; q: chi tiết theo điểm (điểm nắm riêng từng điểm trên 3D, tọa độ hệ riêng), qn: tên điểm;
// two: đặt bằng hai lần bấm (điểm đầu, điểm cuối); under: chi tiết dưới nước; free: treo trên không — hai loại này kéo thì giữ độ cao, không bám boong
import { Acc, TAcc, xform, box, cyl, ellipsoid, prismV, prismW, rect, lathe, torusArc, sheet, loftRings as loftRingsRef } from './prims.js';

const G1 = 'Cột, radar, ăng-ten', G2 = 'Boong, neo, buộc', G3 = 'Cứu sinh', G4 = 'Cửa, thang', G5 = 'Ống khói, hàng hóa', G6 = 'Vũ khí', G7 = 'Buồm, dây', G8 = 'Dưới nước', G9 = 'Máy bay';
const EL = (d) => ['el', 'Góc ngóc (°)', 0, d], RPM = (d) => ['rpm', 'Vòng / phút', 0, d], N = (t, d) => ['n', t, 0, d];
export const KINDS2 = {
  rsearch: { g: G1, name: 'Radar tìm kiếm, ăng-ten tấm', l: 1.7, w: 2.3, h: 3.3, pf: [RPM(12)], tip: 'Bệ + tấm ăng-ten ngả sau, phần trên quay khi chạy bài' },
  rsearch2: { g: G1, name: 'Radar tìm kiếm loại nhỏ', l: 1.0, w: 2.0, h: 3.1, pf: [RPM(16)], tip: 'Bệ hai tầng, tấm ăng-ten nhỏ, phần trên quay khi chạy bài' },
  fcdrum: { g: G1, name: 'Radar điều khiển bắn, kiểu trống', l: 2.0, w: 1.7, h: 2.8, pf: [EL(17)], tip: 'Trống tròn trên bệ; xoay = hướng ngắm, ngóc được' },
  fcbox: { g: G1, name: 'Radar điều khiển bắn, kiểu hộp', l: 2.0, w: 2.0, h: 3.1, tip: 'Bệ vát, thân hộp, mặt ăng-ten cong, ống ngắm trên nóc' },
  eodrum: { g: G1, name: 'Khối quang điện trên bệ', l: 1.7, w: 1.6, h: 3.1, pf: [EL(5)], tip: 'Ống ngắm lớn trong giá chữ U; xoay, ngóc được' },
  bigdome: { g: G1, name: 'Vòm radar lớn (trụ + chỏm)', l: 3.2, w: 3.2, h: 4.3, tip: 'Trụ tròn, chỏm cầu; l = w = đường kính' },
  balldome: { g: G1, name: 'Vòm cầu trên bệ loe', l: 2.3, w: 2.3, h: 2.7, tip: 'Vòm gần tròn trên bệ thấp' },
  armdome: { g: G1, name: 'Vòm nhỏ trên tay đỡ', l: 1.4, w: 1.1, h: 1.5, wall: true, mid: true, tip: 'Bấm lên vách cột: tay đỡ vươn ra khỏi vách, vòm nhỏ ở đầu' },
  towermast: { g: G1, name: 'Tháp cột kín, có sàn', l: 5.2, w: 4.4, h: 6.1, tip: 'Tháp thép bốn mặt thon lên, sàn trên đỉnh có thanh chống phía sau, thang dọc' },
  towermast2: { g: G1, name: 'Tháp cột nghiêng, xà ngang', l: 4.3, w: 6.8, h: 5.4, tip: 'Tháp ngả sau, xà ngang rộng w trên đỉnh, 4 vòm nhỏ trên tay đỡ' },
  wireant: { g: G1, name: 'Dàn dây ăng-ten giữa hai cột', l: 20.7, w: 0.84, h: 0.7, two: true, q: [[0, 0, 0], [20.7, 0, 2.1]], qn: ['Đầu 1', 'Đầu 2'], tip: 'Bấm điểm đầu rồi điểm cuối; kéo từng đầu trên 3D; w, h = cỡ lồng dây' },
  bowstaff: { g: G1, name: 'Cột đèn mũi có xà ngang', l: 0.7, w: 1.5, h: 6.6, tip: 'Cột mảnh, xà ngang, ba bầu đèn (chỉ là hình; đèn chiếu sáng đặt ở nhóm «Đèn, còi»)' },
  obspost: { g: G2, name: 'Đài ngắm có lan can', l: 2.3, w: 2.5, h: 3.3, tip: 'Bệ vát, máy ngắm trên trụ, lan can quanh' },
  breakwaterc: { g: G2, name: 'Tấm chắn sóng hình cung', l: 1.3, w: 5.2, h: 0.65, tip: 'Tấm cong ngang boong mũi, lưng cong về phía trước, có gân sau' },
  reel: { g: G2, name: 'Tang cuốn dây buộc tàu', l: 0.7, w: 0.75, h: 0.8, tip: 'Trục nằm ngang theo chiều w' },
  capstan: { g: G2, name: 'Tời đứng', l: 0.7, w: 0.7, h: 0.95 },
  monitor: { g: G2, name: 'Vòi rồng chữa cháy', l: 1.9, w: 0.5, h: 1.6, pf: [EL(17)], tip: 'Xoay = hướng phun, ngóc được' },
  ventbig: { g: G2, name: 'Ống thông gió trụ lớn', l: 1.0, w: 1.0, h: 1.6 },
  skylight: { g: G2, name: 'Giếng trời có khung bảo vệ', l: 3.3, w: 1.8, h: 1.1, tip: 'Bệ thấp, mái kính hai dốc, khung thanh quanh' },
  skyhouse: { g: G2, name: 'Nhà giếng trời mái dốc', l: 5.4, w: 2.5, h: 2.7, tip: 'Nhà thấp, phần trước mái dốc, phần sau có lan can và nấm thông gió' },
  bin: { g: G2, name: 'Thùng rác boong', l: 1.4, w: 1.2, h: 1.6 },
  louver: { g: G4, name: 'Cửa lá chớp', l: 0.1, w: 5.4, h: 2.3, wall: true, mid: true, pf: [N('Số lá', 7)], tip: 'Bấm lên vách: khung + các lá chớp nghiêng, tâm ở chỗ bấm' },
  window: { g: G4, name: 'Cửa sổ vuông', l: 0.06, w: 0.62, h: 0.6, wall: true, mid: true, pf: [N('Số ô', 1), ['gap', 'Cách tâm (m)', 2, 1.3]], tip: 'Bấm lên vách: tâm dãy ở chỗ bấm; đặt nhiều ô thẳng hàng bằng «Số ô»' },
  stairs: { g: G4, name: 'Cầu thang boong có tay vịn', l: 2.1, w: 0.7, h: 2.05, pf: [N('Tay vịn (1 / 2 bên)', 1)], tip: 'Bản thang đặc, tay vịn một hoặc hai bên; chân thang ở điểm bấm, leo về phía trước' },
  gangway: { g: G4, name: 'Cầu thang mạn (thang lên tàu)', l: 0.16, w: 4.4, h: 0.85, wall: true, mid: true, tip: 'Thang cất gập, áp vào mạn chắn / lan can; bấm lên vách' },
  rib: { g: G3, name: 'Xuồng cao su RIB', l: 4.5, w: 1.9, h: 1.5, tip: 'Phao hơi hai bên, bàn lái, ghế, máy đuôi, kê trên hai giá thấp' },
  ribdavit: { g: G3, name: 'Xuồng RIB trên giá, có cần hạ', l: 4.6, w: 3.2, h: 2.9, tip: 'Xuồng cao su trên giá + cần hạ một trụ phía đuôi, mặt ngoài' },
  lboat: { g: G3, name: 'Xuồng cứu sinh mái kín trên giá', l: 7.0, w: 2.3, h: 2.6, tip: 'Xuồng phủ kín kê trên hai giá đỡ' },
  raftrack: { g: G3, name: 'Giá bè cứu sinh 2 tầng', l: 2.8, w: 0.75, h: 4.1, pf: [['rows', 'Số tầng', 0, 2], ['cols', 'Số cột', 0, 2]], tip: 'Bè nằm dọc theo chiều l, xếp tầng trên giá thép' },
  buoy: { g: G3, name: 'Phao tròn cứu sinh', l: 0.14, w: 0.92, h: 0.92, wall: true, mid: true, tip: 'Bấm lên vách hoặc lan can: tâm phao ở chỗ bấm' },
  boatcrane: { g: G5, name: 'Cần cẩu xuồng, cần ngang', l: 4.8, w: 0.85, h: 2.2, tip: 'Trụ ngắn, cần hộp nằm ngang dài l; xoay = hướng cần' },
  deckcrane: { g: G5, name: 'Cần cẩu boong nhỏ', l: 4.4, w: 0.95, h: 3.9, pf: [EL(14)], tip: 'Trụ tròn, đầu quay, cần hộp dài l; xoay = hướng cần, ngóc được' },
  funnelsq: { g: G5, name: 'Ống khói vuông loe, 2 miệng', l: 6.0, w: 7.8, h: 7.1, tip: 'Thân hộp loe lên, hai miệng xả, lá chớp hai bên và mặt sau' },
  exhaust: { g: G5, name: 'Hộp khí xả có lá chớp', l: 3.6, w: 3.6, h: 2.9, tip: 'Hộp mái dốc về sau, hai miệng xả trên mái, lá chớp ba mặt' },
  canister: { g: G6, name: 'Giá 4 ống phóng, chếch theo mạn', l: 5.1, w: 1.6, h: 4.7, pf: [EL(18)], tip: 'Chỉ hình dáng ngoài: 4 ống 2 tầng trên bệ + 4 chân; miệng ống theo chiều xoay' },
  canister2: { g: G6, name: 'Giá 4 ống phóng, đặt ngang tàu', l: 5.2, w: 1.8, h: 5.1, pf: [EL(24)], rot: 90, tip: 'Chỉ hình dáng ngoài: 4 ống trên 4 chân, mặc định quay ngang tàu' },
  ciws: { g: G6, name: 'Tổ hợp pháo phòng không 2 bên', l: 3.6, w: 3.1, h: 2.9, pf: [EL(0)], tip: 'Chỉ hình dáng ngoài: thân quay, hai cụm nòng hai bên, ống phía trên' },
  chaffbox: { g: G6, name: 'Hộp phóng mồi bẫy trên bệ', l: 1.9, w: 1.2, h: 1.9, pf: [EL(12)], tip: 'Hộp ống trên trụ vuông' },
  quad: { g: G6, name: 'Bệ 4 ống nhỏ', l: 1.35, w: 0.7, h: 1.3, pf: [EL(6)], tip: 'Bốn ống nhỏ trên trụ tròn' },
  longtube: { g: G6, name: 'Ống phóng dài, cụm 2', l: 5.6, w: 2.0, h: 1.6, pf: [N('Số ống', 2)], tip: 'Ống nằm ngang trên hai giá đỡ' },
  helo: { g: G9, name: 'Trực thăng (cánh quạt 2 tầng)', l: 11.3, w: 12.6, h: 5.4, pf: [RPM(0)], tip: 'w = đường kính cánh quạt; «Vòng / phút» = 0 là cánh đứng yên. Tắt «Hiện trên tàu» khi trực thăng bay đi' },
  helideck: { g: G9, name: 'Sàn bay có lưới mép', l: 19.3, w: 13.5, h: 1.6, tip: 'Sàn phẳng vát góc phía lái, vạch tròn + ô sơn trắng, lưới mép ba phía; w kể cả lưới' },
  prop: { g: G8, name: 'Chân vịt', l: 0.95, w: 2.9, h: 2.9, under: true, pf: [N('Số cánh', 5)], tip: 'w = h = đường kính. Xem từ mạn / lái rồi bấm lên phần chìm của vỏ, chỉnh vị trí bằng số' },
  rudder: { g: G8, name: 'Bánh lái', l: 2.2, w: 0.26, h: 3.6, under: true, tip: 'Quay theo góc lái khi chạy bài; h kể cả trục lái' },
  sailmast: { g: G7, name: 'Cột buồm có sàn, thang dây', l: 2.6, w: 9.9, h: 35, pf: [N('Số sàn', 2)], tip: 'w = khoảng cách chân thang dây hai mạn' },
  sqsail: { g: G7, free: true, name: 'Bộ xà và buồm vuông', l: 1.6, w: 17.6, h: 26.9, pf: [N('Số tầng', 5)], tip: 'Đặt ở cột buồm; xoay = góc xà so với ngang tàu; w = xà dưới cùng' },
  sqfurl: { g: G7, free: true, name: 'Xà và buồm vuông cuộn', l: 0.9, w: 17.6, h: 23.6, pf: [N('Số tầng', 5)], tip: 'Buồm cuộn trên xà khi chạy máy' },
  trisail: { g: G7, name: 'Buồm tam giác', l: 17.8, w: 0.6, h: 26, q: [[0, 0, 0], [-17.8, 0, 26], [-13.8, 0.8, 1.6]], qn: ['Góc trước', 'Đỉnh', 'Góc sau'], pf: [['belly', 'Độ phồng (m)', 2, 0.6]], tip: 'Bấm chỗ góc trước dưới; kéo từng góc trên 3D' },
  gaffsail: { g: G7, free: true, name: 'Buồm lái và cần buồm', l: 11.1, w: 0.6, h: 25.2, pf: [['belly', 'Độ phồng (m)', 2, 0.4]], tip: 'Đặt ở cột buồm lái: buồm vươn về phía lái; cần dưới, cần trên, buồm tam giác trên cùng' },
  bowsprit: { g: G7, free: true, name: 'Cần mũi có lưới', l: 10.3, w: 3.1, h: 4.8, tip: 'Gốc cần ở điểm bấm (sống mũi), chếch lên về phía trước, lưới dưới cần' },
  pinrail: { g: G7, name: 'Giá buộc dây có chốt', l: 5.5, w: 0.15, h: 1.3, pf: [N('Số chốt', 10)] },
  turnbuckle: { g: G7, name: 'Tăng đơ dây chằng', l: 0.2, w: 0.2, h: 2.7, pf: [N('Số chiếc', 1), ['gap', 'Cách nhau (m)', 2, 0.85]], tip: 'Đặt cả dãy dọc theo chiều xoay bằng «Số chiếc»' }
};
// chi tiết người dùng tự vẽ trên 3D (nhóm «Tự vẽ»): qv = số điểm tối thiểu, điểm thêm / bớt được; pr = biên dạng [[bán kính, độ cao]…] của khối tròn xoay;
// sw: ô chọn có / không; path: đặt bằng cách bấm lần lượt các điểm; block: bấm đường bao rồi thành khối góc 3D
export const KINDS3 = {
  revolve: { g: 'Tự vẽ', name: 'Khối tròn xoay', l: 1.6, w: 1.6, h: 2, dims: '', pr: [[0.6, 0], [0.6, 0.3], [0.45, 0.4], [0.45, 1.2], [0.8, 1.35], [0.7, 1.75], [0.4, 1.95], [0, 2]], pf: [['el', 'Ngả trục (°)', 0, 0]], sw: [['soft', 'Biên dạng cong mềm']], tip: 'Đặt xong kéo các điểm biên dạng trên 3D (xem Mạn cho dễ); bấm đúp lên đường biên để thêm điểm, chuột phải vào điểm để bỏ' },
  pipe: { g: 'Tự vẽ', name: 'Ống / dây theo điểm', l: 1, w: 1, h: 1, dims: '', path: true, qv: 2, q: [[0, 0, 0], [3, 0, 0]], free: true, pf: [['d', 'Đường kính (m)', 3, 0.08], ['sag', 'Độ võng (m)', 2, 0]], sw: [['soft', 'Uốn mềm qua các điểm']], tip: 'Bấm lần lượt các điểm trên tàu, Enter hoặc bấm đúp để xong; độ võng cho dây treo' },
  railp: { g: 'Tự vẽ', name: 'Lan can theo đường bấm', l: 1, w: 1, h: 1, dims: 'h', path: true, qv: 2, q: [[0, 0, 0], [3, 0, 0]], free: true, pf: [['n', 'Số thanh ngang', 0, 2], ['gap', 'Cách cột (m)', 2, 1.5], ['d', 'Đường kính (m)', 3, 0.05]], sw: [['closed', 'Khép kín'], ['net', 'Căng lưới']], tip: 'Bấm lần lượt các điểm chân lan can trên boong / nóc, Enter hoặc bấm đúp để xong' },
  extrude: { g: 'Tự vẽ', name: 'Khối đùn theo đường bao', l: 1, w: 1, h: 2.4, path: true, qv: 3, block: true, tip: 'Bấm các góc đáy khối trên boong / nóc, Enter hoặc bấm đúp để khép; app dựng khối cao 2,4 m, sửa từng góc như khối thượng tầng' }
};
const R = Math.PI / 180, cl = (v, a, b) => Math.max(a, Math.min(b, v)), V = (f, k, d) => (f[k] === undefined || f[k] === '' || !isFinite(+f[k]) ? d : +f[k]);
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// phần quay: bộ gom riêng có tâm quay (0, 0, zp); trả hàm lấy bộ gom theo phép ngóc
function mover(K, f, I, mv, accs, col, zp, rpm, extra) {
  const src = accs[col] || accs.super, acc = new Acc(src.col, true, 'spin'); mv.push(Object.assign({ id: f.id, acc, pivot: xform(f)(0, 0, zp), rpm }, extra)); return (loc) => new TAcc(acc, xform(f, loc), I.bb);
}
// lan can: đường p (hệ riêng), cao h, số thanh, bước cột
function rail(A, p, h, bars, step, r = 0.022) {
  for (let b = 1; b <= bars; b++) for (let i = 0; i + 1 < p.length; i++) cyl(A, [p[i][0], p[i][1], p[i][2] + h * b / bars], [p[i + 1][0], p[i + 1][1], p[i + 1][2] + h * b / bars], r, r, 5);
  for (let i = 0; i + 1 < p.length; i++) { const L = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), n = Math.max(1, Math.round(L / step)); for (let k = i ? 1 : 0; k <= n; k++) { const q = mix(p[i], p[i + 1], k / n); cyl(A, q, [q[0], q[1], q[2] + h], r * 1.15, r * 1.15, 5); } }
}
const loopRail = (A, u0, u1, v0, v1, z, h, bars, step, r) => rail(A, [[u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z], [u0, v0, z]], h, bars, step, r);
// vòm: trụ + chỏm (bán kính r, trụ cao hc, chỏm cao hd)
const domeProf = (r, z0, hc, hd) => [[r * 0.98, z0], [r, z0 + 0.02], [r, z0 + hc], ...[0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4].map((a) => [r * Math.cos(a), z0 + hc + hd * Math.sin(a)]), [r * 0.02, z0 + hc + hd]];
// tay đỡ vươn từ vách (u = 0) ra đầu tay, sàn tròn, vòm nhỏ
function armDome(S, o, su, len, r, h) { const z = o[2], pu = o[0], pv = o[1]; box(S, pu + su[0] * len / 2, pv + su[1] * len / 2, z - 0.05, Math.abs(su[0]) * len + 0.3 * Math.abs(su[1]) + 0.1, Math.abs(su[1]) * len + 0.3 * Math.abs(su[0]) + 0.1, 0.1); const c = [pu + su[0] * len, pv + su[1] * len, z]; cyl(S, [pu, pv, z - len * 0.6], [c[0] - su[0] * r * 0.4, c[1] - su[1] * r * 0.4, z - 0.06], 0.06, 0.05, 8); lathe(S, c, [0, 0, 1], [[r, 0], [r, 0.08], [r * 0.78, 0.1], ...domeProf(r * 0.72, 0.1, h * 0.38, h * 0.55).slice(1)], 20); }
// xuồng cao su dài l, rộng w, đáy ở z0: phao hơi, sàn, đáy chữ V, bàn lái, ghế, máy đuôi
function ribBoat(K, l, w, z0) {
  const P = K('cgrey'), D = K('dark'), W = K('white'), r = cl(w * 0.13, 0.1, 0.3), hv = w / 2 - r, a = -l / 2, zt = z0 + r * 1.9;
  for (const s of [-1, 1]) { const pt = [[a, s * hv, zt], [a + l * 0.55, s * hv, zt], [a + l * 0.76, s * hv * 0.86, zt + r * 0.35], [a + l * 0.91, s * hv * 0.48, zt + r * 0.8], [l / 2 - r * 0.8, 0, zt + r * 1.05]]; for (let i = 0; i + 1 < pt.length; i++) { cyl(P, pt[i], pt[i + 1], r, r * (i > 2 ? 0.94 : 1), 14); if (i) ellipsoid(P, pt[i], r, r, r, 12, 8); } cyl(P, [a - r * 0.9, s * hv, zt], pt[0], r * 0.35, r, 14); }
  ellipsoid(P, [l / 2 - r * 0.8, 0, zt + r * 1.05], r * 0.94, r * 0.94, r * 0.94, 12, 8);
  // đáy chữ V + sàn
  prismW(W, [[z0, rect(a + 0.05, a + l * 0.8, -0.05, 0.05)], [z0 + r * 1.4, [[a + 0.05, -hv], [a + l * 0.7, -hv], [a + l * 0.93, 0], [a + l * 0.7, hv], [a + 0.05, hv]]]]);
  box(D, a + l * 0.42, 0, z0 + r * 1.55, w * 0.32, w * 0.36, r * 1.9 + 0.3); prismV(K('white'), [[a + l * 0.42, z0 + r * 2.4], [a + l * 0.5, z0 + r * 2.4], [a + l * 0.44, z0 + r * 2.4 + 0.45], [a + l * 0.4, z0 + r * 2.4 + 0.45]], -w * 0.17, w * 0.17);
  for (const u of [0.28, 0.17]) { box(D, a + l * u, 0, z0 + r * 1.9, l * 0.07, w * 0.34, r * 1.6); box(D, a + l * u - l * 0.03, 0, z0 + r * 3.1, 0.05, w * 0.32, r * 1.6); }
  for (const s of l > 5 ? [-0.22, 0.22] : [0]) { box(K('black'), a - 0.12, s * w, zt + r * 0.7, 0.32, 0.3, r * 1.9); box(K('black'), a - 0.12, s * w, z0 + r * 0.6, 0.14, 0.12, r * 2.4); }
}
const canTube = (S, D, p0, dir, L, r) => { lathe(S, p0, dir, [[r * 0.15, 0], [r * 0.58, L * 0.007], [r * 0.9, L * 0.028], [r, L * 0.06], [r * 1.1, L * 0.061], [r * 1.1, L * 0.085], [r * 0.97, L * 0.086], [r * 0.97, L * 0.914], [r * 1.1, L * 0.915], [r * 1.1, L * 0.939], [r, L * 0.94], [r * 0.9, L * 0.972], [r * 0.58, L * 0.993], [r * 0.15, L]], 18); cyl(D, mixDir(p0, dir, L * 0.995), mixDir(p0, dir, L * 1.003), r * 0.16, r * 0.16, 8); };
const mixDir = (p, d, k) => { const L = Math.hypot(...d); return [p[0] + d[0] / L * k, p[1] + d[1] / L * k, p[2] + d[2] / L * k]; };
// giá 4 ống: 2 × 2 ống nghiêng el, khung ôm, 4 chân; bệ giữa nếu có
function canisterRack(K, f, el, base) {
  const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), c = Math.cos(el * R), s = Math.sin(el * R), rt = w * 0.215, gap = w * 0.24, L = l * 0.96 / Math.max(0.5, c), zc = h - L / 2 * s - (rt + gap) * c - rt * 0.1, cu = 0;
  const dir = [c, 0, s], nx = [-s, 0, c]; for (const v of [-1, 1]) for (const t of [-1, 1]) { const o = [cu + nx[0] * gap * t - dir[0] * L / 2, v * gap, zc + nx[2] * gap * t - dir[2] * L / 2]; canTube(S, D, o, dir, L, rt); }
  const E = K('super', { el, du: cu, dw: zc }); for (const u of [-L * 0.2, L * 0.17]) { box(E, u, 0, 0, 0.1, w * 0.98, w * 1.02); const p = [cu + u * c, 0, zc + u * s - w * 0.45 * c]; for (const v of [-1, 1]) cyl(S, [p[0], v * w * 0.42, 0], [p[0], v * w * 0.42, p[2]], w * 0.05, w * 0.045, 8); for (const v of [-1, 1]) cyl(S, [p[0] - 0.02, v * w * 0.42, p[2] * 0.15], [p[0], -v * w * 0.42, p[2] * 0.85], w * 0.025, w * 0.025, 6); }
  if (base) { const z1 = zc - w * 0.5, k = l * 0.17; prismW(S, [[0, rect(-k, k, -w * 0.34, w * 0.34)], [Math.max(0.3, z1 - k * s / Math.max(0.3, c) * 0.6), rect(-k * 0.8, k * 0.8, -w * 0.27, w * 0.27)]]); }
}
// lá chớp trên mặt phẳng u = u0 (hướng +u ra ngoài nếu su > 0): n lá trong khung rộng [v0, v1], cao [z0, z1]
function slats(K, ax, u0, su, v0, v1, z0, z1, n, frame) {
  const D = K('black'), F = K('cgrey'), put = (A, a, b, c, da, db, dc) => (ax === 'u' ? box(A, a, b, c, da, db, dc) : box(A, b, a, c, db, da, dc)), vm = (v0 + v1) / 2, vw = v1 - v0, zm = (z0 + z1) / 2, zh = z1 - z0;
  put(D, u0 + su * 0.012, vm, zm, 0.024, vw, zh); const pt = zh / n; for (let i = 0; i < n; i++) put(F, u0 + su * 0.04, vm, z0 + pt * (i + 0.62), 0.05, vw, pt * 0.42);
  if (frame) { for (const v of [v0, v1]) put(F, u0 + su * 0.05, v, zm, 0.1, 0.06, zh + 0.06); for (const z of [z0, z1]) put(F, u0 + su * 0.05, vm, z, 0.1, vw + 0.06, 0.06); }
}
export const B2 = {
  rsearch(K, f, I, mv, accs) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), b = Math.min(l * 0.6, w * 0.45), zp = h * 0.34, rpm = V(f, 'rpm', 12);
    prismW(S, [[0, rect(-b / 2, b / 2, -b / 2, b / 2)], [h * 0.24, rect(-b * 0.46, b * 0.46, -b * 0.46, b * 0.46)]]); lathe(S, [0, 0, h * 0.24], [0, 0, 1], [[b * 0.42, 0], [b * 0.42, h * 0.06], [b * 0.34, h * 0.1]], 20); cyl(D, [0, 0, h * 0.02], [0, 0, h * 0.04], b * 0.74, b * 0.74, 4);
    const T = mover(K, f, I, mv, accs, 'super', zp, rpm), T2 = mover(K, f, I, mv, accs, 'dark', zp, rpm); lathe(T(), [0, 0, zp], [0, 0, 1], [[b * 0.34, 0], [b * 0.34, h * 0.1], [b * 0.25, h * 0.13], [b * 0.22, h * 0.3]], 18);
    const ph = h * 0.5, E = { el: 30, du: l * 0.05, dw: h - ph * 0.52 }, P = T(E), Q = T2(E); box(P, 0, 0, 0, l * 0.1, w, ph); box(Q, l * 0.052, 0, 0, 0.02, w * 0.94, ph * 0.9); for (let i = -2; i <= 2; i++) box(P, -l * 0.08, i * w * 0.2, 0, l * 0.08, 0.05, ph * 0.9); for (const z of [-0.3, 0.3]) box(P, -l * 0.08, 0, z * ph, l * 0.07, w * 0.94, 0.05);
    for (const s of [-1, 1]) cyl(P, [l * 0.05, s * w * 0.12, -ph * 0.48], [l * 0.42, s * w * 0.05, -ph * 0.3], 0.03, 0.03, 6); box(Q, l * 0.44, 0, -ph * 0.29, 0.12, w * 0.34, 0.12);
  },
  rsearch2(K, f, I, mv, accs) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), b = Math.min(l * 0.95, w * 0.5), zp = h * 0.55, rpm = V(f, 'rpm', 16);
    prismW(S, [[0, rect(-b / 2, b / 2, -b / 2, b / 2)], [h * 0.3, rect(-b * 0.48, b * 0.48, -b * 0.48, b * 0.48)]]); prismW(S, [[h * 0.3, rect(-b * 0.36, b * 0.36, -b * 0.36, b * 0.36)], [zp, rect(-b * 0.33, b * 0.33, -b * 0.33, b * 0.33)]]);
    const T = mover(K, f, I, mv, accs, 'super', zp, rpm), T2 = mover(K, f, I, mv, accs, 'dark', zp, rpm), ph = h * 0.38, E = { el: 24, du: l * 0.05, dw: h - ph * 0.52 }; lathe(T(), [0, 0, zp], [0, 0, 1], [[b * 0.3, 0], [b * 0.3, 0.06], [b * 0.2, h * 0.16]], 16); box(T(E), 0, 0, 0, l * 0.24, w, ph); box(T2(E), l * 0.125, 0, 0, 0.02, w * 0.92, ph * 0.86);
  },
  fcdrum(K, f) {
    const l = f.l, w = f.w, h = f.h, el = cl(V(f, 'el', 17), -10, 80), S = K('super'), D = K('dark'), r = Math.min(w / 2, h * 0.34), zc = h - r * 1.02;
    lathe(S, [0, 0, 0], [0, 0, 1], [[w * 0.34, 0], [w * 0.34, 0.06], [w * 0.26, 0.14], [w * 0.22, zc - r * 0.7]], 20); for (const s of [-1, 1]) box(S, 0, s * r * 0.5, zc - r * 0.65, r * 0.7, 0.12, r * 0.6);
    const a = l / 2, P = K('super', { el, dw: zc }); lathe(P, [-a, 0, 0], [1, 0, 0], [[r * 0.06, 0], [r * 0.7, a * 0.01], [r * 0.9, a * 0.16], [r * 0.97, a * 0.36], [r * 0.97, a * 0.98], [r, a * 0.98], [r, a * 1.05], [r * 0.97, a * 1.05], [r * 0.97, a * 1.56], [r * 0.88, a * 1.78], [r * 0.68, a * 1.92], [r * 0.35, a * 1.985], [r * 0.05, a * 2]], 28);
    box(K('dark', { el, dw: zc }), 0, r * 0.99, 0, a * 0.5, 0.05, r * 0.5); box(D, 0, 0, 0.05, w * 0.8, w * 0.8, 0.02);
  },
  fcbox(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), hb = h * 0.46; prismW(S, [[0, rect(-l * 0.44, l * 0.36, -w * 0.4, w * 0.4)], [hb, rect(-l * 0.28, l * 0.24, -w * 0.28, w * 0.28)]]); for (const s of [-1, 1]) lathe(D, [-l * 0.04, s * w * 0.33, hb * 0.6], [0, s, 0], [[w * 0.09, 0], [w * 0.09, 0.03]], 16);
    lathe(S, [-l * 0.02, 0, hb], [0, 0, 1], [[w * 0.22, 0], [w * 0.17, h * 0.07]], 18); box(S, -l * 0.08, 0, h * 0.7, l * 0.52, w * 0.42, h * 0.32);
    // mặt ăng-ten cong: hai nửa trên / dưới gập vào
    const n = 8, g = (z0, z1, u0, u1) => { const G = []; for (let i = 0; i <= n; i++) { const v = -1 + 2 * i / n, k = l * 0.16 * v * v; G.push([[l * u0 + k, v * w * 0.5, z0], [l * u1 + k, v * w * 0.5, z1]]); } return G; }; sheet(S, g(h * 0.5, h * 0.68, 0.36, 0.2), 0.07); sheet(S, g(h * 0.68, h * 0.86, 0.2, 0.3), 0.07);
    cyl(S, [-l * 0.3, 0, h * 0.89], [-l * 0.3, 0, h * 0.93], 0.05, 0.05, 6); cyl(S, [-l * 0.36, w * 0.05, h * 0.92], [l * 0.3, w * 0.05, h * 0.965], w * 0.055, w * 0.055, 12); box(S, -l * 0.1, w * 0.05, h * 0.89, l * 0.16, w * 0.1, h * 0.07);
  },
  eodrum(K, f) {
    const l = f.l, w = f.w, h = f.h, el = cl(V(f, 'el', 5), -20, 85), S = K('super'), D = K('dark'), r = Math.min(w * 0.42, h * 0.24), zc = h - r * 1.05, zf = zc - r * 1.25; lathe(S, [0, 0, 0], [0, 0, 1], [[r * 0.42, 0], [r * 0.42, 0.05], [r * 0.24, 0.12], [r * 0.2, zf - 0.12], [r * 0.4, zf]], 16);
    box(S, 0, 0, zf + 0.05, r * 0.6, w * 0.98, 0.1); for (const s of [-1, 1]) prismV(S, [[-r * 0.32, zf], [r * 0.32, zf], [r * 0.2, zc + r * 0.25], [-r * 0.2, zc + r * 0.25]], s * w * 0.49 - 0.04, s * w * 0.49 + 0.04);
    const E = { el, dw: zc }, P = K('super', E), a = l / 2; lathe(P, [-a, 0, 0], [1, 0, 0], [[r * 0.75, 0], [r * 0.95, a * 0.06], [r * 0.95, a * 1.84], [r * 1.02, a * 1.85], [r * 1.02, a * 2], [r * 0.86, a * 2], [r * 0.74, a * 1.35], [r * 0.02, a * 1.35]], 26, false); ellipsoid(K('dark', E), [a * 0.45, 0, 0], r * 0.36, r * 0.36, r * 0.36, 14, 10); for (const s of [-1, 1]) cyl(S, [0, s * r * 0.9, zc], [0, s * w * 0.5, zc], r * 0.14, r * 0.14, 10); box(D, 0, 0, 0.03, r, r, 0.04);
  },
  bigdome(K, f) { const r = Math.min(f.l, f.w) / 2, h = f.h, hd = Math.min(r * 0.95, h * 0.5); lathe(K('super'), [0, 0, 0], [0, 0, 1], domeProf(r, 0, h - hd, hd), 36); lathe(K('cgrey'), [0, 0, 0.05], [0, 0, 1], [[r * 1.02, 0], [r * 1.02, h * 0.03]], 36); },
  balldome(K, f) { const r = Math.min(f.l, f.w) / 2, h = f.h, hb = h * 0.14, H = h - hb; lathe(K('super'), [0, 0, 0], [0, 0, 1], [[r * 0.62, 0], [r * 0.62, hb]], 28); lathe(K('super'), [0, 0, hb], [0, 0, 1], [[r * 0.62, 0], ...Array.from({ length: 13 }, (_, i) => { const a = -0.9 + (Math.PI / 2 + 0.88) * i / 12; return [Math.max(0.01, r * Math.cos(a)), H * (0.4384 + 0.5616 * Math.sin(a))]; })], 32); lathe(K('cgrey'), [0, 0, hb + H * 0.42], [0, 0, 1], [[r * 1.012, 0], [r * 1.012, 0.05]], 32); },
  armdome(K, f) { const r = f.w / 2; armDome(K('super'), [0, 0, f.h * 0.32], [1, 0], Math.max(0.2, f.l - r), r, f.h * 0.68); },
  towermast(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), ht = h * 0.965, b = [-l * 0.2, l * 0.5, w * 0.32], t = [-l * 0.12, l * 0.2, w * 0.245]; prismW(S, [[0, rect(b[0], b[1], -b[2], b[2])], [ht, rect(t[0], t[1], -t[2], t[2])]]);
    const P = [[-l * 0.5, -w * 0.16], [-l * 0.26, -w * 0.2], [-l * 0.09, -w * 0.44], [0, -w * 0.5], [l * 0.1, -w * 0.48], [l * 0.22, -w * 0.33], [l * 0.36, -w * 0.18], [l * 0.42, 0]], Q = [...P, ...P.slice(0, -1).reverse().map(([u, v]) => [u, -v])]; prismW(S, [[ht, Q], [h, Q]]); prismW(K('deck'), [[h, Q.map(([u, v]) => [u * 0.97, v * 0.96])], [h + 0.012, Q.map(([u, v]) => [u * 0.97, v * 0.96])]]);
    for (const s of [-1, 1]) for (const [k, u] of [[0.68, -0.46], [0.84, -0.3]]) { const e = b[0] + (t[0] - b[0]) * k; cyl(S, [e, s * w * 0.13, h * k], [l * u, s * w * 0.13, ht], 0.055, 0.055, 6); }
    const u0 = b[0], u1 = t[0]; for (const s of [-1, 1]) cyl(D, [u0 - 0.12, s * 0.2, 0.1], [u1 - 0.12, s * 0.2, ht], 0.022, 0.022, 5); for (let z = 0.4; z < ht; z += 0.32) { const u = u0 + (u1 - u0) * z / ht - 0.12; cyl(D, [u, -0.2, z], [u, 0.2, z], 0.018, 0.018, 5); }
  },
  towermast2(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), ht = h * 0.965; const b = [-l / 2, l / 2, w * 0.225], t = [-l * 0.27, l * 0.2, w * 0.11]; prismW(S, [[0, rect(b[0], b[1], -b[2], b[2])], [ht, rect(t[0], t[1], -t[2], t[2])]]);
    const P = [[-l * 0.34, -w * 0.09], [-l * 0.2, -w * 0.14], [-l * 0.11, -w * 0.5], [-l * 0.02, -w * 0.5], [l * 0.13, -w * 0.14], [l * 0.36, -w * 0.12]], Q = [...P, ...P.slice().reverse().map(([u, v]) => [u, -v])]; prismW(S, [[ht, Q], [h, Q]]); for (const s of [-1, 1]) { cyl(S, [-l * 0.06, s * w * 0.13, h * 0.82], [-l * 0.06, s * w * 0.38, ht], 0.06, 0.05, 8); cyl(D, [-l * 0.06, s * w * 0.48, h], [-l * 0.06, s * w * 0.48, h + 0.35], 0.09, 0.08, 10); }
    for (const s of [-1, 1]) for (const [k, u, len, r] of [[0.06, 0, w * 0.18, w * 0.075], [0.52, -0.08, w * 0.11, w * 0.075]]) { const e = b[2] + (t[2] - b[2]) * k; armDome(S, [l * u, s * e, h * k + 0.12], [0, s], len, r, w * 0.15); }
    for (let i = 0; i < 9; i++) { const z = h * (0.12 + 0.05 * i), u = b[1] + (t[1] - b[1]) * z / ht; box(D, u + 0.02, 0, z, 0.05, b[2] * 0.9, h * 0.022); }
  },
  wireant(K, f) {
    const [a, b] = f.q, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, x = d.map((v) => v / L), hl = Math.hypot(x[0], x[1]) || 1, y = [-x[1] / hl, x[0] / hl, 0], z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], W = K('dark'), hw = f.w / 2, hh = f.h / 2, m = Math.min(1.4, L * 0.09), C = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    const P = (t, i) => [0, 1, 2].map((k) => a[k] + x[k] * t + y[k] * C[i][0] * hw + z[k] * C[i][1] * hh), n = Math.max(2, Math.round((L - 2 * m) / 0.85)); for (let i = 0; i < 4; i++) { cyl(W, P(m, i), P(L - m, i), 0.022, 0.022, 4); cyl(W, a, P(m, i), 0.016, 0.016, 4); cyl(W, P(L - m, i), b, 0.016, 0.016, 4); }
    for (let j = 0; j <= n; j++) for (let i = 0; i < 4; i++) cyl(W, P(m + (L - 2 * m) * j / n, i), P(m + (L - 2 * m) * j / n, (i + 1) % 4), 0.02, 0.02, 4);
  },
  bowstaff(K, f) {
    const l = f.l, w = f.w, h = f.h, A = K('white'), D = K('dark'), hc = h - 0.52, zy = h * 0.83, zl = h * 0.5; cyl(D, [0, 0, 0], [0, 0, 0.12], 0.18, 0.16, 12); cyl(A, [0, 0, 0.12], [0, 0, hc], 0.085, 0.05, 12); cyl(A, [0, -w / 2, zy], [0, w / 2, zy], 0.035, 0.035, 8); cyl(A, [0, 0, zl], [l * 0.8, 0, zl], 0.035, 0.035, 8);
    const lamp = (u, v, z) => { lathe(D, [u, v, z], [0, 0, 1], [[0.14, 0], [0.14, 0.05], [0.1, 0.07]], 14); cyl(K('white'), [u, v, z + 0.07], [u, v, z + 0.33], 0.11, 0.11, 14); lathe(D, [u, v, z + 0.33], [0, 0, 1], [[0.14, 0], [0.13, 0.06], [0.02, 0.15]], 14); }; lamp(0, 0, hc); lamp(0, -w * 0.42, zy + 0.03); lamp(l * 0.8 - 0.1, 0, zl + 0.03);
    for (const s of [-1, 1]) cyl(D, [-0.02, s * w * 0.45, zy], [0, 0, hc - 0.1], 0.01, 0.01, 4);
  },
  obspost(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), a = l / 2, hb = h * 0.5; prismV(S, [[-a, 0], [a, h * 0.02], [a, h * 0.14], [a * 0.02, hb], [-a * 0.65, hb], [-a, hb * 0.77]], -w / 2, w / 2);
    const c = [-a * 0.36, 0]; lathe(S, [c[0], 0, hb], [0, 0, 1], [[0.2, 0], [0.16, h * 0.2], [0.3, h * 0.22], [0.3, h * 0.33]], 18); box(S, c[0] + 0.1, 0, h * 0.62 + h * 0.3, 0.5, w * 0.36, h * 0.12); for (const s of [-1, 1]) cyl(D, [c[0] - 0.2, s * w * 0.1, h * 0.92], [c[0] + 0.5, s * w * 0.1, h * 0.92], 0.06, 0.07, 12); loopRail(S, -a * 0.95, a * 0.55, -w * 0.42, w * 0.42, hb * 0.98, h * 0.4, 4, 0.8, 0.026);
    for (const s of [-1, 1]) slats(K, 'v', s * w / 2, s, -a * 0.6, -a * 0.1, hb * 0.3, hb * 0.7, 5, false);
  },
  breakwaterc(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('hull'), n = 18, am = 62 * R, pt = (i) => { const a = -am + 2 * am * i / n; return [l / 2 - l * Math.sin(a) ** 2 / Math.sin(am) ** 2, w / 2 * Math.sin(a) / Math.sin(am)]; }, G = []; for (let i = 0; i <= n; i++) { const [u, v] = pt(i); G.push([[u, v, 0], [u + h * 0.28, v, h]]); } sheet(S, G, 0.08); for (let i = 1; i < n; i += 2) { const [u, v] = pt(i); cyl(K('dark'), [u - h * 0.75, v, 0.02], [u + h * 0.2, v, h * 0.86], 0.03, 0.03, 6); }
  },
  reel(K, f) { const l = f.l, w = f.w, h = f.h, S = K('super'), r = Math.min(l, h) * 0.46, zc = h - r; for (const s of [-1, 1]) { lathe(S, [0, s * w * 0.36 - 0.03, zc], [0, 1, 0], [[r, 0], [r, 0.06]], 28); prismV(S, [[-l * 0.32, 0], [l * 0.32, 0], [l * 0.08, zc], [-l * 0.08, zc]], s * w * 0.47 - 0.03, s * w * 0.47 + 0.03); } cyl(S, [0, -w * 0.36, zc], [0, w * 0.36, zc], r * 0.5, r * 0.5, 22); lathe(K('yellow'), [0, -w * 0.3, zc], [0, 1, 0], Array.from({ length: 13 }, (_, i) => [r * (i % 2 ? 0.8 : 0.72), w * 0.6 * i / 12]), 24); cyl(K('dark'), [0, -w * 0.5, zc], [0, w * 0.5, zc], 0.04, 0.04, 8); },
  capstan(K, f) { const r = Math.min(f.l, f.w) / 2, h = f.h; lathe(K('metal'), [0, 0, 0], [0, 0, 1], [[r * 0.98, 0], [r, h * 0.05], [r, h * 0.15], [r * 0.72, h * 0.2], [r * 0.6, h * 0.3], [r * 0.56, h * 0.5], [r * 0.62, h * 0.68], [r * 0.92, h * 0.8], [r * 0.96, h * 0.9], [r * 0.88, h * 0.98], [r * 0.3, h]], 28); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); cyl(K('metal'), [c * r * 0.6, s * r * 0.6, h * 0.22], [c * r * 0.62, s * r * 0.62, h * 0.7], r * 0.09, r * 0.09, 8); } },
  monitor(K, f) {
    const l = f.l, w = f.w, h = f.h, el = cl(V(f, 'el', 17), -20, 80), A = K('red'), D = K('dark'), zc = h * 0.72; lathe(A, [0, 0, 0], [0, 0, 1], [[w * 0.48, 0], [w * 0.48, 0.05], [w * 0.32, 0.1], [w * 0.32, h * 0.46], [w * 0.5, h * 0.5], [w * 0.5, h * 0.6], [w * 0.34, h * 0.64]], 18);
    box(A, 0, 0, zc, w * 0.7, w * 0.78, h * 0.18); const E = { el, dw: zc }, P = K('red', E); lathe(P, [w * 0.1, 0, 0], [1, 0, 0], [[w * 0.33, 0], [w * 0.33, l * 0.08], [w * 0.28, l * 0.12], [w * 0.17, l * 0.8], [w * 0.17, l * 0.86], [w * 0.22, l * 0.87], [w * 0.22, l * 0.93]], 18); cyl(K('dark', E), [w * 0.1 + l * 0.93, 0, 0], [w * 0.1 + l * 0.935, 0, 0], w * 0.15, w * 0.15, 14);
    for (const s of [-1, 1]) torusArc(D, [-w * 0.42, 0, zc], w * 0.26, 0.02, s > 0 ? 0 : Math.PI, s > 0 ? Math.PI : 2 * Math.PI, 10, 6); cyl(D, [-w * 0.42, 0, zc], [0, 0, zc], 0.025, 0.025, 6);
  },
  ventbig(K, f) { const r = Math.min(f.l, f.w) / 2, h = f.h, W = K('white'), hd = Math.min(h * 0.28, r * 0.9); lathe(W, [0, 0, 0], [0, 0, 1], domeProf(r, 0, h - hd, hd), 28); lathe(K('cgrey'), [0, 0, h * 0.5], [0, 0, 1], [[r * 1.02, 0], [r * 1.02, 0.05]], 28); for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); cyl(K('dark'), [c * r * 1.005, s * r * 1.005, h * 0.12], [c * r * 1.005, s * r * 1.005, h * 0.42], 0.03, 0.03, 5); } },
  skylight(K, f) {
    const l = f.l, w = f.w, h = f.h, W = K('white'), a = l / 2, b = w / 2; box(W, 0, 0, h * 0.09, l, w, h * 0.18); prismV(W, [[-a * 0.94, h * 0.18], [a * 0.94, h * 0.18], [a * 0.94, h * 0.26], [-a * 0.94, h * 0.26]], -b * 0.86, b * 0.86);
    const n = Math.max(2, Math.round(l / 1.1)); for (const s of [-1, 1]) { const T = [[s * b * 0.86, h * 0.26], [0, h * 0.62], [0, h * 0.58], [s * b * 0.86, h * 0.22]]; prismW2(W, -a * 0.94, a * 0.94, T); for (let i = 0; i < n; i++) { const u0 = -a * 0.88 + l * 0.88 * i / n, u1 = u0 + l * 0.88 / n * 0.84, m0 = [s * b * 0.74, h * 0.32], m1 = [s * b * 0.12, h * 0.58], o = 0.02; prismW2(K('black'), u0, u1, [m0, m1, [m1[0] + s * o, m1[1] + o], [m0[0] + s * o, m0[1] + o]]); } }
    loopRail(W, -a * 0.98, a * 0.98, -b * 0.97, b * 0.97, h * 0.1, h * 0.88, 4, Math.max(0.6, l / 3), 0.024);
  },
  skyhouse(K, f) {
    const l = f.l, w = f.w, h = f.h, W = K('white'), a = l / 2, b = w / 2, hb = h * 0.54; prismW(W, [[0, rect(-a, a, -b, b)], [hb, rect(-a, a, -b, b)]]); prismW(W, [[hb, rect(0, a * 0.99, -b * 0.96, b * 0.96)], [h * 0.84, rect(a * 0.3, a * 0.95, -b * 0.9, b * 0.9)]]); for (const s of [-0.5, 0.05, 0.6]) { const v = s * b * 1.02 - b * 0.02; box(K('black', { el: 0 }), a * 0.62, v, h * 0.84 + 0.01, a * 0.46, b * 0.42, 0.03); }
    for (const s of [-1, 1]) for (const u of [-0.6, -0.1, 0.4]) box(K('black'), a * u, s * (b + 0.01), hb * 0.62, 0.45, 0.03, 0.4); box(K('cgrey'), -a - 0.01, 0, hb * 0.5, 0.04, 0.75, hb * 0.86); rail(W, [[a * 0.02, -b * 0.94, hb], [-a * 0.96, -b * 0.94, hb], [-a * 0.96, b * 0.94, hb], [a * 0.02, b * 0.94, hb]], h * 0.35, 3, 0.9, 0.022);
    for (const [u, v] of [[-0.3, -0.4], [-0.6, 0.4], [-0.22, 0.38], [-0.7, -0.35]]) { const r = Math.min(0.28, b * 0.24); lathe(W, [a * u, b * v, hb], [0, 0, 1], [[r * 0.6, 0], [r * 0.6, h * 0.1], [r, h * 0.12], [r, h * 0.16], [r * 0.6, h * 0.2], [r * 0.05, h * 0.21]], 16); }
  },
  bin(K, f) { const l = f.l, w = f.w, h = f.h, G = K('green'), k = 0.76; prismW(G, [[0.08, rect(-l / 2 * k, l / 2 * k, -w / 2 * k, w / 2 * k)], [h * 0.9, rect(-l * 0.47, l * 0.47, -w * 0.47, w * 0.47)]]); prismW(G, [[h * 0.9, rect(-l / 2, l / 2, -w / 2, w / 2)], [h * 0.95, rect(-l / 2, l / 2, -w / 2, w / 2)], [h, rect(-l * 0.44, l * 0.44, -w * 0.42, w * 0.42)]]); box(K('dark'), l * 0.5, 0, h * 0.93, 0.05, w * 0.4, 0.05); for (const s of [-1, 1]) cyl(K('black'), [-l * 0.3, s * w * 0.3 - 0.05, 0.1], [-l * 0.3, s * w * 0.3 + 0.05, 0.1], 0.1, 0.1, 14); box(K('dark'), l * 0.28, 0, 0.05, 0.1, w * 0.6, 0.1); },
  louver(K, f) { slats(K, 'u', 0, 1, -f.w / 2, f.w / 2, 0.03, f.h - 0.03, cl(Math.round(V(f, 'n', 7)), 2, 40), true); },
  window(K, f) { const n = cl(Math.round(V(f, 'n', 1)), 1, 40), g = V(f, 'gap', 1.3), t = Math.max(0.03, f.l), w = f.w, h = f.h; for (let i = 0; i < n; i++) { const v = (i - (n - 1) / 2) * g; prismU(K('cgrey'), 0, t * 0.7, rrect(v, h / 2, w, h, 0.08)); prismU(K('black'), t * 0.7, t, rrect(v, h / 2, w - 0.12, h - 0.12, 0.05)); } },
  stairs(K, f) {
    const l = f.l, w = f.w, h = f.h, W = K('white'), D = K('dark'), n = Math.max(3, Math.round(h / 0.23)), t = 0.09; for (const s of [-1, 1]) prismV(W, [[0, 0], [0.24, 0], [l + 0.02, h], [l - 0.22, h]], s * (w / 2 - 0.03) - 0.025, s * (w / 2 - 0.03) + 0.025); for (let i = 1; i <= n; i++) box(D, l * i / n - l / n * 0.35, 0, h * i / n - t / 2, Math.max(0.16, l / n * 0.95), w - 0.1, 0.04);
    for (const s of Math.round(V(f, 'n', 1)) >= 2 ? [-1, 1] : [1]) { const v = s * (w / 2 - 0.03), P = (k, z) => [l * k + 0.1, v, h * k + z]; for (const z of [0.5, 0.95]) cyl(W, P(0, z), P(1, z), 0.022, 0.022, 8); const m = Math.max(2, Math.round(l / 0.8)); for (let i = 0; i <= m; i++) cyl(W, P(i / m, 0), P(i / m, 0.95), 0.025, 0.025, 8); }
  },
  gangway(K, f) { const t = Math.max(0.05, f.l), w = f.w, h = f.h, S = K('cgrey'), n = Math.max(4, Math.round(w / 0.42)); for (const z of [0.05, h - 0.05]) box(S, t / 2, 0, z, t, w, 0.1); for (let i = 0; i <= n; i++) box(S, t / 2, -w / 2 + w * i / n, h / 2, t * 0.8, 0.045, h - 0.1); box(K('dark'), t * 0.12, 0, h / 2, t * 0.12, w * 0.99, h - 0.15); for (const s of [-1, 1]) cyl(K('white'), [t + 0.03, -w * 0.48, h * (0.5 + s * 0.22)], [t + 0.03, w * 0.48, h * (0.5 + s * 0.22)], 0.02, 0.02, 8); for (const v of [-0.4, 0, 0.4]) box(K('dark'), t * 0.5, v * w, h + 0.03, t, 0.08, 0.1); },
  rib(K, f) { const z = f.h * 0.2; ribBoat(K, f.l * 0.94, f.w, z); for (const u of [-0.24, 0.2]) prismW(K('super'), [[0, rect(f.l * u - 0.08, f.l * u + 0.08, -f.w * 0.4, f.w * 0.4)], [z + 0.12, rect(f.l * u - 0.06, f.l * u + 0.06, -f.w * 0.34, f.w * 0.34)]]); const A = K('white'), a = -f.l * 0.4; for (const s of [-1, 1]) cyl(A, [a, s * f.w * 0.3, z + 0.3], [a, s * f.w * 0.26, f.h], 0.03, 0.03, 8); cyl(A, [a, -f.w * 0.26, f.h], [a, f.w * 0.26, f.h], 0.03, 0.03, 8); },
  ribdavit(K, f) {
    const l = f.l, w = f.w, h = f.h, bw = w * 0.58, S = K('super'), vb = -w * 0.18, z = h * 0.18, Kb = (c, loc) => { const A = K(c, loc); return { v: (x, y, q, cc) => A.v(x + l * 0.05, y + vb, q, cc), tri: (a, b, c2) => A.tri(a, b, c2), quad: (a, b, c2, d) => A.quad(a, b, c2, d) }; }; ribBoat(Kb, l * 0.86, bw, z);
    for (const u of [-0.2, 0.24]) prismW(S, [[0, rect(l * u - 0.09, l * u + 0.09, vb - bw * 0.42, vb + bw * 0.42)], [z + 0.12, rect(l * u - 0.07, l * u + 0.07, vb - bw * 0.34, vb + bw * 0.34)]]);
    const o = [-l * 0.42, w * 0.4]; lathe(S, [o[0], o[1], 0], [0, 0, 1], [[0.3, 0], [0.3, 0.06], [0.24, 0.1], [0.19, h * 0.44], [0.25, h * 0.46], [0.25, h * 0.52]], 18); const tp = [l * 0.06, vb, h - 0.1], b0 = [o[0], o[1], h * 0.5]; cyl(S, b0, tp, 0.15, 0.09, 10); cyl(K('dark'), [o[0], o[1], h * 0.3], mix(b0, tp, 0.42), 0.055, 0.045, 8); cyl(K('dark'), tp, [tp[0], tp[1], z + 0.7], 0.018, 0.018, 5); lathe(K('dark'), [tp[0], tp[1] - 0.05, tp[2]], [0, 1, 0], [[0.13, 0], [0.13, 0.1]], 14);
  },
  lboat(K, f) {
    const l = f.l, w = f.w, h = f.h, zk = h * 0.32, hh = h - zk, W = K('white'), n = 16, m = 9, S = []; for (let i = 0; i <= n; i++) { const t = i / n, x = -l / 2 + l * t, k = Math.max(0.04, 1 - Math.max(0, (t - 0.5) / 0.5) ** 2.3) * (0.82 + 0.18 * Math.min(1, t / 0.25)), kl = hh * 0.55 * Math.max(0, (t - 0.68) / 0.32) ** 2, sh = hh * 0.22 * Math.max(0, (t - 0.5) / 0.5) ** 2, r = [], zg = zk + hh * 0.56 + sh, zb = zk + kl; for (let j = 0; j <= m; j++) { const a = Math.PI * j / m; r.push([w / 2 * k * Math.cos(a), zg - (zg - zb) * Math.sin(a) ** 0.7]); } const top = [[-w * 0.3 * k, zk + hh * 0.86 + sh * 0.6], [0, zk + hh + sh * 0.4 - sh * 0.4], [w * 0.3 * k, zk + hh * 0.86 + sh * 0.6]]; r.push(...top); S.push({ x, rings: [r] }); }
    loftS(W, S); for (const s of [-1, 1]) for (let i = 1; i < 15; i++) { const a = S[i], b = S[i + 1], p = a.rings[0][s > 0 ? 0 : m], q = b.rings[0][s > 0 ? 0 : m]; cyl(K('orange'), [a.x, p[0] * 1.01, p[1]], [b.x, q[0] * 1.01, q[1]], 0.045, 0.045, 6); }
    for (const u of [-0.18, 0.12]) { prismW(W, [[0, rect(l * u - 0.12, l * u + 0.12, -w * 0.4, w * 0.4)], [zk + hh * 0.12, rect(l * u - 0.08, l * u + 0.08, -w * 0.34, w * 0.34)]]); } box(W, -l * 0.03, 0, h * 0.12, l * 0.3, 0.12, 0.12);
    for (const u of [-0.42, 0.3]) cyl(K('dark'), [l * u, 0, h * 0.93], [l * u, 0, h * 1.02], 0.05, 0.05, 8);
  },
  raftrack(K, f) {
    const l = f.l, w = f.w, h = f.h, W = K('white'), nr = cl(Math.round(V(f, 'rows', 2)), 1, 4), nc = cl(Math.round(V(f, 'cols', 2)), 1, 8), cw = l / nc, r = Math.min(w * 0.47, h / nr * 0.36, cw * 0.4), dz = r * 2.12, z0 = h - dz * nr + r;
    for (let i = 0; i < nc; i++) { const c = -l / 2 + cw * (i + 0.5), L = cw * 0.9; for (let j = 0; j < nr; j++) { const z = z0 + dz * j; lathe(W, [c - L / 2, 0, z], [1, 0, 0], [[r * 0.1, 0], [r * 0.82, L * 0.015], [r * 0.95, L * 0.09], [r * 0.95, L * 0.47], [r * 1.02, L * 0.475], [r * 1.02, L * 0.525], [r * 0.95, L * 0.53], [r * 0.95, L * 0.91], [r * 0.82, L * 0.985], [r * 0.1, L]], 22); for (const k of [-0.28, 0.28]) { lathe(K('dark'), [c + L * k - 0.025, 0, z], [1, 0, 0], [[r * 0.98, 0], [r * 0.98, 0.05]], 22); box(W, c + L * k, 0, z - r, 0.06, w * 0.98, 0.06); } }
      for (const k of [-0.28, 0.28]) for (const s of [-1, 1]) cyl(W, [c + L * k, s * w * 0.47, 0], [c + L * k, s * w * 0.49, z0 + dz * (nr - 1) + r * 0.6], 0.04, 0.035, 8); }
  },
  buoy(K, f) { const r = f.l / 2 * 0.95, Rr = Math.min(f.w, f.h) / 2 - r, c = [r + 0.01, 0, f.h / 2]; for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; torusArc(K('white'), c, Rr, r * 1.04, a - 0.2, a + 0.2, 4, 12); torusArc(K('orange'), c, Rr, r, a + 0.2, a + Math.PI / 2 - 0.2, 9, 12); } for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2, b = a + Math.PI / 2, P = (t, d) => [r, Math.cos(t) * d, f.h / 2 + Math.sin(t) * d]; cyl(K('cgrey'), P(a, Rr + r), P((a + b) / 2, Rr + r * 1.5), 0.01, 0.01, 4); cyl(K('cgrey'), P((a + b) / 2, Rr + r * 1.5), P(b, Rr + r), 0.01, 0.01, 4); } },
  boatcrane(K, f) { const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), z0 = h * 0.52; lathe(S, [0, 0, 0], [0, 0, 1], [[w * 0.55, 0], [w * 0.55, 0.05], [w * 0.47, 0.09], [w * 0.4, z0], [w * 0.5, z0 + 0.02], [w * 0.5, z0 + 0.1]], 24); prismV(S, [[-w * 0.45, z0 + 0.1], [w * 0.4, z0 + 0.1], [l * 0.9, h * 0.84], [l * 0.92, h * 0.97], [-w * 0.45, h]], -w * 0.4, w * 0.4, null); cyl(D, [l * 0.9, 0, h * 0.9], [l - w * 0.45, 0, h * 0.91], w * 0.15, w * 0.15, 12); lathe(D, [l * 0.9, -w * 0.12, h * 0.86], [0, 1, 0], [[w * 0.16, 0], [w * 0.16, w * 0.24]], 16); cyl(D, [l * 0.9 + w * 0.15, 0, h * 0.86], [l * 0.9 + w * 0.15, 0, h * 0.4], 0.016, 0.016, 5); box(D, l * 0.9 + w * 0.15, 0, h * 0.37, 0.12, 0.1, 0.16); },
  deckcrane(K, f) {
    const l = f.l, w = f.w, h = f.h, el = cl(V(f, 'el', 14), 0, 75), W = K('white'), D = K('dark'), hc = h * 0.46, hh = h * 0.72; lathe(W, [0, 0, 0], [0, 0, 1], [[w * 0.5, 0], [w * 0.5, h * 0.06], [w * 0.4, h * 0.075], [w * 0.4, hc], [w * 0.46, hc], [w * 0.46, hc + 0.08]], 24); prismW(W, [[hc + 0.08, rect(-w * 0.42, w * 0.38, -w * 0.38, w * 0.38)], [hh, rect(-w * 0.36, w * 0.3, -w * 0.34, w * 0.34)]]); cyl(D, [-w * 0.44, w * 0.4, hc + 0.35], [w * 0.4, w * 0.4, hc + 0.35], w * 0.17, w * 0.17, 16);
    const E = { el, dw: hh - 0.02 }, P = K('white', E), Dn = K('dark', E), L = l / Math.max(0.3, Math.cos(el * R)); loftS2(P, [[-w * 0.3, w * 0.2, w * 0.3], [L * 0.93, w * 0.13, w * 0.14]], 0); box(Dn, L * 0.93, 0, 0, 0.1, w * 0.22, w * 0.24); const e = el * R, tip = [L * 0.96 * Math.cos(e), 0, hh + L * 0.96 * Math.sin(e)]; cyl(D, tip, [tip[0], 0, tip[2] - 0.7], 0.018, 0.018, 5); box(D, tip[0], 0, tip[2] - 0.78, 0.12, 0.1, 0.18); const m = 0.42, a = [w * 0.42, 0, hc + 0.3], b = [L * m * Math.cos(e), 0, hh + L * m * Math.sin(e) - w * 0.2]; cyl(D, a, mix(a, b, 0.6), 0.075, 0.075, 10); cyl(K('cgrey'), mix(a, b, 0.55), b, 0.045, 0.045, 10);
  },
  funnelsq(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), a = l / 2, b = w * 0.39, z1 = h * 0.44, z2 = h * 0.93, t = 0.12, B0 = rect(-a, a, -b, b), T = rect(-a * 0.98, a * 0.44, -w * 0.49, w * 0.49); prismW(S, [[0, B0], [z1, B0], [z2, T]]); prismW(S, [[z1 * 1.35, rect(a * 0.2, a, -b * 0.95, b * 0.95)], [z2 * 0.97, rect(a * 0.3, a * 0.95, -b * 0.8, b * 0.8)]]);
    for (const [u, v, du, dv] of [[-a * 0.98 + t / 2, 0, t, w * 0.98], [a * 0.44 - t / 2, 0, t, w * 0.98], [-a * 0.27, -w * 0.49 + t / 2, a * 1.42, t], [-a * 0.27, w * 0.49 - t / 2, a * 1.42, t]]) box(S, u, v, z2 + (h - z2) / 2, du, dv, h - z2); box(D, -a * 0.27, 0, z2 + 0.01, a * 1.38, w * 0.94, 0.03);
    const r = Math.min(w * 0.19, a * 0.55); for (const s of [-1, 1]) lathe(D, [-a * 0.3, s * w * 0.24, z2], [0, 0, 1], [[r, 0], [r, (h - z2) * 0.75], [r * 0.84, (h - z2) * 0.75], [r * 0.78, 0.05], [r * 0.02, 0.05]], 28); for (const s of [-1, 1]) slats(K, 'v', s * b, s, -a * 0.94, a * 0.9, h * 0.05, z1 * 0.97, 8, true); for (const s of [-1, 1]) for (const [q0, q1, n] of [[0.1, 0.42, 4], [0.52, 0.94, 6]]) slats(K, 'u', -a, -1, s * b * 0.32 - b * 0.25, s * b * 0.32 + b * 0.25, z1 * q0, z1 * q1, n, false);
  },
  exhaust(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), a = l / 2, b = w * 0.485, zs = h * 0.68, ur = a * 0.08; prismV(S, [[-a, 0], [a, 0], [a, h * 0.3], [a * 0.3, h * 0.985], [ur, h], [-a, zs]], -b, b); const an = Math.atan2(h - zs, ur + a) / R, E = { el: an, du: (-a + ur) / 2, dw: (zs + h) / 2 }, L = (ur + a) / Math.cos(an * R); box(K('black', E), 0, 0, 0.02, L * 0.78, w * 0.8, 0.05); const r = Math.min(L * 0.25, w * 0.135); for (const s of [-1, 1]) lathe(K('dark', E), [0, s * w * 0.2, 0.03], [0, 0, 1], [[r, 0], [r, 0.12], [r * 0.8, 0.12], [r * 0.76, 0.03], [r * 0.02, 0.03]], 26);
    slats(K, 'u', -a, -1, -b * 0.86, b * 0.86, h * 0.14, zs * 0.92, 6, false); for (const s of [-1, 1]) slats(K, 'v', s * b, s, -a * 0.72, a * 0.22, h * 0.18, h * 0.66, 6, false); box(D, a * 0.62, 0, 0.03, 0.05, w * 0.5, 0.05);
  },
  canister(K, f) { canisterRack(K, f, cl(V(f, 'el', 18), 0, 60), true); },
  canister2(K, f) { canisterRack(K, f, cl(V(f, 'el', 24), 0, 60), false); },
  ciws(K, f) {
    const l = f.l, w = f.w, h = f.h, el = cl(V(f, 'el', 0), -10, 80), S = K('super'), D = K('dark'), zc = h * 0.56, uc = -l * 0.2; lathe(S, [uc, 0, 0], [0, 0, 1], [[w * 0.27, 0], [w * 0.27, h * 0.12], [w * 0.2, h * 0.17], [w * 0.18, h * 0.42]], 24); prismW(S, [[h * 0.42, rect(uc - l * 0.14, uc + l * 0.14, -w * 0.34, w * 0.34)], [h * 0.7, rect(uc - l * 0.11, uc + l * 0.11, -w * 0.32, w * 0.32)]]);
    lathe(S, [uc, 0, h * 0.7], [0, 0, 1], [[w * 0.09, 0], [w * 0.09, h * 0.08], [w * 0.13, h * 0.1], [w * 0.13, h * 0.22], [w * 0.07, h * 0.28], [0.01, h * 0.3]], 20); const E = { el, du: uc, dw: zc }, P = K('super', E), Dn = K('dark', E), M = K('metal', E); for (const s of [-1, 1]) { const v = s * w * 0.42; box(P, -l * 0.04, v, 0, l * 0.42, w * 0.16, h * 0.32); lathe(P, [l * 0.16, v, -h * 0.02], [1, 0, 0], [[w * 0.055, 0], [w * 0.055, l * 0.32], [w * 0.045, l * 0.36]], 16); for (let k = 0; k < 6; k++) { const a = k / 6 * 2 * Math.PI; cyl(M, [l * 0.5, v + Math.cos(a) * w * 0.024, -h * 0.02 + Math.sin(a) * w * 0.024], [l * 0.7, v + Math.cos(a) * w * 0.024, -h * 0.02 + Math.sin(a) * w * 0.024], 0.022, 0.022, 6); } cyl(Dn, [l * 0.66, v, -h * 0.02], [l * 0.68, v, -h * 0.02], w * 0.04, w * 0.04, 12); for (const d of [-1, 1]) lathe(P, [-l * 0.24, v + d * w * 0.045, h * 0.225], [1, 0, 0], [[w * 0.02, 0], [w * 0.04, l * 0.02], [w * 0.04, l * 0.43], [w * 0.03, l * 0.46]], 12); }
    cyl(D, [uc, 0, 0], [uc, 0, 0.04], w * 0.3, w * 0.3, 24);
  },
  chaffbox(K, f) { const l = f.l, w = f.w, h = f.h, el = cl(V(f, 'el', 12), 0, 60), S = K('super'); prismW(S, [[0, rect(-l * 0.18, l * 0.18, -w * 0.34, w * 0.34)], [h * 0.62, rect(-l * 0.15, l * 0.15, -w * 0.3, w * 0.3)]]); const E = { el, dw: h * 0.74 }, P = K('super', E), D = K('dark', E), bh = h * 0.4; box(P, 0, 0, 0, l * 0.92, w, bh); box(D, l * 0.462, 0, 0, 0.02, w * 0.94, bh * 0.9); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) cyl(K('black', E), [l * 0.46, -w * 0.38 + w * 0.19 * i, -bh * 0.29 + bh * 0.29 * j], [l * 0.485, -w * 0.38 + w * 0.19 * i, -bh * 0.29 + bh * 0.29 * j], w * 0.07, w * 0.07, 12); },
  quad(K, f) { const l = f.l, w = f.w, h = f.h, el = cl(V(f, 'el', 6), -10, 70), S = K('dark'); lathe(S, [0, 0, 0], [0, 0, 1], [[w * 0.43, 0], [w * 0.43, 0.05], [w * 0.31, 0.11], [w * 0.25, h * 0.58], [w * 0.37, h * 0.62], [w * 0.37, h * 0.78]], 20); const E = { el, dw: h * 0.88 }, P = K('dark', E); for (let i = 0; i < 4; i++) lathe(P, [-l * 0.48, (i - 1.5) * w * 0.26, 0], [1, 0, 0], [[w * 0.09, 0], [w * 0.11, l * 0.03], [w * 0.11, l * 0.95], [w * 0.09, l * 0.97]], 12); for (const u of [-0.2, 0.2]) box(K('metal', E), l * u, 0, -w * 0.02, 0.05, w * 1.02, w * 0.26); },
  longtube(K, f) { const l = f.l, w = f.w, h = f.h, n = cl(Math.round(V(f, 'n', 2)), 1, 5), S = K('super'), D = K('dark'), r = Math.min(w / n * 0.44, h * 0.32), zc = h - r * 1.1; for (let i = 0; i < n; i++) { const v = (i - (n - 1) / 2) * w / n; lathe(S, [-l / 2, v, zc], [1, 0, 0], [[r * 0.1, 0], [r * 0.62, l * 0.008], [r * 0.92, l * 0.03], [r, l * 0.065], [r, l * 0.31], [r * 1.12, l * 0.312], [r * 1.12, l * 0.35], [r, l * 0.352], [r, l * 0.97], [r * 1.08, l * 0.972], [r * 1.08, l], [r * 0.8, l]], 24); cyl(D, [l / 2, v, zc], [l / 2 + 0.01, v, zc], r * 0.8, r * 0.8, 20); } for (const u of [-0.24, 0.24]) prismU(S, l * u - 0.12, l * u + 0.12, [[-w * 0.46, 0], [w * 0.46, 0], [w * 0.44, zc - r * 0.2], [-w * 0.44, zc - r * 0.2]]); },
  helo(K, f, I, mv, accs) {
    const l = f.l, dr = f.w, h = f.h, k = l / 11.3, kz = h / 5.4, S = K('super'), D = K('dark'), rpm = V(f, 'rpm', 0), z = (v) => v * kz, sec = [[5.4, 0.1, 1.35, 0.12], [5.1, 0.55, 1.35, 0.52], [4.4, 0.92, 1.5, 0.92], [3.4, 1.08, 1.65, 1.15], [1.6, 1.1, 1.75, 1.25], [-0.6, 1.05, 1.8, 1.2], [-1.9, 0.72, 2.05, 0.85], [-3.6, 0.36, 2.35, 0.48], [-5.2, 0.2, 2.5, 0.3]].reverse();
    const ring = ([, ry, zc, rz]) => { const o = []; for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); o.push([ry * k * Math.sign(c) * Math.abs(c) ** 0.75, z(zc + rz * Math.sign(s) * Math.abs(s) ** 0.75)]); } return o; }; loftS(S, sec.map((s) => ({ x: s[0] * k, rings: [ring(s)] })));
    // kính buồng lái: tấm ốp trước
    for (const s of [-1, 1]) { sheet(K('black'), [[[4.62 * k, s * 0.12 * k, z(2.18)], [4.98 * k, s * 0.12 * k, z(1.66)]], [[4.5 * k, s * 0.62 * k, z(2.12)], [4.86 * k, s * 0.6 * k, z(1.62)]]], 0.05); sheet(K('black'), [[[4.42 * k, s * 0.82 * k, z(2.12)], [4.6 * k, s * 0.86 * k, z(1.55)]], [[3.55 * k, s * 1.03 * k, z(2.3)], [3.6 * k, s * 1.1 * k, z(1.55)]]], 0.05); for (const u of [2.3, 1.1, -0.1]) box(K('black'), u * k, s * 1.085 * k, z(2.05), 0.6 * k, 0.06, z(0.5)); }
    prismW(S, [[z(2.85), rect(-1.3 * k, 2.9 * k, -0.6 * k, 0.6 * k)], [z(3.6), rect(-0.4 * k, 2.2 * k, -0.4 * k, 0.4 * k)]]); for (const s of [-1, 1]) lathe(D, [2.3 * k, s * 0.42 * k, z(3.15)], [1, 0, 0], [[0.24 * k, 0], [0.26 * k, 0.65 * k], [0.2 * k, 0.66 * k], [0.18 * k, 0.4 * k], [0.01, 0.4 * k]], 16); cyl(D, [1.1 * k, 0, z(3.55)], [1.1 * k, 0, z(5.35)], 0.13 * k, 0.09 * k, 14);
    box(S, -4.7 * k, 0, z(2.7), 0.95 * k, 3.4 * k, 0.12); for (const s of [-1, 1]) prismV(S, [[-5.4 * k, z(2.05)], [-4.2 * k, z(2.05)], [-4.5 * k, z(3.75)], [-5.6 * k, z(3.75)]], s * 1.7 * k - 0.06, s * 1.7 * k + 0.06); prismV(S, [[-3.9 * k, z(2.6)], [-5.3 * k, z(2.6)], [-5.5 * k, z(3.6)], [-4.9 * k, z(3.6)]], -0.06, 0.06);
    const wheel = (u, v, r, t) => { lathe(K('black'), [u, v - t, r], [0, 1, 0], [[r * 0.6, 0], [r, t * 0.3], [r, t * 1.7], [r * 0.6, t * 2]], 18); }; for (const s of [-1, 1]) { wheel(-0.6 * k, s * 1.55 * k, 0.33 * kz, 0.12); cyl(D, [-0.6 * k, s * 1.5 * k, z(0.35)], [-0.3 * k, s * 0.95 * k, z(1.3)], 0.07, 0.06, 8); cyl(D, [-0.6 * k, s * 1.5 * k, z(0.35)], [-1.3 * k, s * 0.85 * k, z(1.2)], 0.05, 0.05, 8); wheel(3.8 * k, s * 0.6 * k, 0.21 * kz, 0.08); cyl(D, [3.8 * k, s * 0.56 * k, z(0.22)], [3.8 * k, s * 0.5 * k, z(0.95)], 0.05, 0.05, 8); }
    // cánh quạt hai tầng quay ngược nhau, mỗi tầng 3 lá
    for (const [zr, ph, dir] of [[z(5.12), 0.35, 1], [z(4.28), 1.4, -1]]) { const T = mover(K, f, I, mv, accs, 'dark', zr, rpm * dir, { off: [1.1 * k, 0] })(); mv[mv.length - 1].pivot = xform(f)(1.1 * k, 0, zr); lathe(T, [1.1 * k, 0, zr - 0.1], [0, 0, 1], [[0.24 * k, 0], [0.24 * k, 0.24], [0.15 * k, 0.3]], 14); for (let i = 0; i < 3; i++) { const a = ph + i * 2 * Math.PI / 3, c = Math.cos(a), s = Math.sin(a), rr = dr / 2, P = (r, e) => [1.1 * k + c * r - s * e, s * r + c * e]; prismW(T, [[zr - 0.03, [P(0.2 * k, -0.09), P(rr, -0.2), P(rr, 0.2), P(0.2 * k, 0.09)]], [zr + 0.03, [P(0.2 * k, -0.09), P(rr, -0.2), P(rr, 0.2), P(0.2 * k, 0.09)]]]); } }
  },
  helideck(K, f) {
    const l = f.l, w = f.w, h = f.h, S = K('super'), D = K('dark'), W = K('white'), a = l / 2, b = w / 2 - 0.05, t = 0.32, P = [[-a, -b * 0.53], [-a + l * 0.18, -b], [a, -b], [a, b], [-a + l * 0.18, b], [-a, b * 0.53]]; prismW(D, [[0, P], [t, P]]); prismW(S, [[-0.02, P.map(([u, v]) => [u * 0.995, v * 1.004])], [t * 0.5, P.map(([u, v]) => [u * 1.002, v * 1.006])]]);
    const z = t, r = Math.min(b * 0.66, l * 0.24), cu = -a * 0.1; lathe(W, [cu, 0, z], [0, 0, 1], [[r + 0.09, 0], [r + 0.09, 0.012], [r - 0.09, 0.012], [r - 0.09, 0], [r + 0.09, 0]], 56, true); const ln = (u, v, du, dv) => box(W, u, v, z + 0.006, du, dv, 0.012); for (const s of [-1, 1]) { ln(cu, s * b * 0.72, l * 0.6, 0.16); ln(cu + s * l * 0.3, 0, 0.16, b * 1.46); ln(cu + l * 0.21, s * b * 0.55, 0.16, b * 0.34); } for (const s of [-1, 1]) ln(cu, s * 0.7, 2.2, 0.28); ln(cu, 0, 0.28, 1.4);
    // lưới mép: khung + thanh dựng, ba phía
    const hn = h - t, seg = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 2.1)); for (let i = 0; i < n; i++) { const A = [0, 1].map((k) => p[k] + (q[k] - p[k]) * (i + 0.04) / n), B = [0, 1].map((k) => p[k] + (q[k] - p[k]) * (i + 0.96) / n), v = (c, o) => [c[0], c[1], t + o]; for (const [o0, o1] of [[0.08, 0.08], [hn, hn]]) cyl(S, v(A, o0), v(B, o1), 0.045, 0.045, 6); for (const c of [A, B]) cyl(S, v(c, 0), v(c, hn), 0.045, 0.045, 6); const m = 7; for (let j = 1; j < m; j++) { const c = [0, 1].map((k) => A[k] + (B[k] - A[k]) * j / m); cyl(S, v(c, 0.08), v(c, hn), 0.018, 0.018, 4); } for (const o of [0.38, 0.68]) cyl(S, v(A, hn * o), v(B, hn * o), 0.018, 0.018, 4); } }, e = 0.06; seg([-a + e, 0], [-a + e, b * 0.53]); seg([-a + e, 0], [-a + e, -b * 0.53]); for (const s of [-1, 1]) { seg([-a + e, s * b * 0.53], [-a + l * 0.18, s * (b - e)]); seg([-a + l * 0.18, s * (b - e)], [a * 0.42, s * (b - e)]); }
  },
  prop(K, f) {
    const l = f.l, r = Math.min(f.w, f.h) / 2, zc = f.h / 2, Y = K('bronze'), n = cl(Math.round(V(f, 'n', 5)), 2, 7); lathe(Y, [l / 2, 0, zc], [-1, 0, 0], [[r * 0.19, 0], [r * 0.2, l * 0.3], [r * 0.17, l * 0.7], [r * 0.1, l * 0.92], [0.01, l]], 22);
    for (let b = 0; b < n; b++) { const a0 = b / n * 2 * Math.PI, G = []; for (let i = 0; i <= 14; i++) { const t = i / 14, rr = r * (0.17 + 0.83 * t), ch = r * (0.24 + 0.92 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.82)) * 0.62) * (t > 0.86 ? Math.sqrt(Math.max(0.03, 1 - ((t - 0.86) / 0.14) ** 2)) : 1), pit = Math.atan2(r * 0.72, rr * 1.25), row = []; for (let j = 0; j <= 6; j++) { const s = (j / 6 - 0.5) * ch, an = a0 + (s * Math.cos(pit)) / rr + t * 0.22, u = s * Math.sin(pit) * 0.62 + l * 0.02; row.push([u, Math.cos(an) * rr, zc + Math.sin(an) * rr]); } G.push(row); } sheet(Y, G, r * 0.035); }
  },
  rudder(K, f, I, mv, accs) {
    const l = f.l, t = f.w / 2, h = f.h, hs = h * 0.14, zt = h - hs, A = mover(K, f, I, mv, accs, 'boot', 0, 0, { steer: true })(), foil = (k, c) => { const o = [], q = [[-0.5, 0.06], [-0.3, 0.42], [0, 0.82], [0.24, 1], [0.38, 0.86], [0.47, 0.5], [0.5, 0.06]]; for (const [u, v] of q) o.push([(u * k + c) * l, v * t]); for (const [u, v] of q.slice().reverse()) o.push([(u * k + c) * l, -v * t]); return o.map(([u, v]) => [u - l * 0.18, v]); }; prismW(A, [[0, foil(0.78, 0.06)], [zt, foil(1, 0)]]); cyl(K('metal'), [0, 0, zt - 0.02], [0, 0, h], Math.max(0.06, t * 0.9), Math.max(0.06, t * 0.9), 14);
  },
  sailmast(K, f, I) {
    const w = f.w, h = f.h, A = K('wood'), n = cl(Math.round(V(f, 'n', 2)), 0, 3), r0 = cl(h * 0.0135, 0.12, 0.6), D = K('dark'); lathe(A, [0, 0, 0], [0, 0, 1], [[r0, 0], [r0, h * 0.31], [r0 * 0.87, h * 0.6], [r0 * 0.7, h * 0.88], [r0 * 0.5, h * 0.997], [0.02, h]], 18); const Z = n === 0 ? [] : n === 1 ? [0.34] : n === 2 ? [0.32, 0.617] : [0.27, 0.5, 0.74], rk = [1, 0.85, 0.7];
    // thang dây: các dây đứng từ chân (hai mạn) tới sàn, bậc ngang
    const shroud = (b0, b1, t0, t1, m, st) => { for (let i = 0; i < m; i++) cyl(D, mix(b0, b1, i / (m - 1)), mix(t0, t1, i / (m - 1)), 0.026, 0.02, 4); const L = Math.hypot(t0[0] - b0[0], t0[1] - b0[1], t0[2] - b0[2]), k = Math.floor(L / st); for (let i = 1; i < k; i++) cyl(D, mix(b0, t0, i / k), mix(b1, t1, i / k), 0.016, 0.016, 4); }, lb = -f.l * 0.6, lt = f.l * 0.28;
    const all = [...Z.map((q) => q * h), h * 0.97]; Z.forEach((q, i) => { const z = q * h, r = rk[i] * cl(h * 0.029, 0.4, 1.3); lathe(A, [0, 0, z - r * 0.75], [0, 0, 1], [[r * 0.4, 0], [r * 0.9, r * 0.7], [r, r * 0.75], [r, r * 0.85], [r0, r * 0.85]], 22); for (const e of [0.5, 0.95]) for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * Math.PI, b = (k + 1) / 14 * 2 * Math.PI; cyl(A, [Math.cos(a) * r, Math.sin(a) * r, z + e], [Math.cos(b) * r, Math.sin(b) * r, z + e], 0.03, 0.03, 5); } for (let k = 0; k < 14; k += 2) { const a = k / 14 * 2 * Math.PI; cyl(A, [Math.cos(a) * r, Math.sin(a) * r, z], [Math.cos(a) * r, Math.sin(a) * r, z + 0.95], 0.03, 0.03, 5); } });
    for (const s of [-1, 1]) { const top = (i) => { const r = i < Z.length ? rk[i] * cl(h * 0.029, 0.4, 1.3) : r0 * 0.6; return r * 0.85; }; for (let i = 0; i < all.length; i++) { if (i === 0) shroud([lb, s * w / 2, 0], [lt, s * w / 2, 0], [lb * 0.35, s * top(0), all[0]], [lt * 0.1, s * top(0), all[0]], 5, 0.6); else shroud([lb * 0.42, s * top(i - 1), all[i - 1] + 0.95], [-0.05, s * top(i - 1), all[i - 1] + 0.95], [lb * 0.16, s * top(i) * 0.8, all[i]], [-0.02, s * top(i) * 0.9, all[i]], 3, 0.6); } } I.top = f.z + h;
  },
  sqsail(K, f) { squares(K, f, false); },
  sqfurl(K, f) { squares(K, f, true); },
  trisail(K, f) {
    const [tk, hd, cw] = f.q, bl = V(f, 'belly', 0.6), n = 12, G = []; for (let i = 0; i <= n; i++) { const u = i / n, a = mix(hd, tk, u), b = mix(hd, cw, u), row = []; for (let j = 0; j <= n; j++) { const v = j / n, p = mix(a, b, v); p[1] += bl * Math.sin(Math.PI * Math.min(1, 0.05 + 0.9 * v)) * Math.sin(Math.PI * Math.min(1, u * 0.85)); row.push(p); } G.push(row); } sheet(K('white'), G, 0.04); const D = K('dark'); cyl(D, tk, hd, 0.025, 0.025, 5);
  },
  gaffsail(K, f) {
    const l = f.l, h = f.h, bl = V(f, 'belly', 0.4), W = K('white'), A = K('wood'), z1 = h * 0.03, z2 = h * 0.24, z3 = h * 0.4, z4 = h * 0.42, a0 = -l * 0.04, n = 12; const quad = (p, q, r, s, tri) => { const G = []; for (let i = 0; i <= n; i++) { const u = i / n, x = tri ? mix(p, s, u) : mix(p, q, u), y = tri ? mix(p, r, u) : mix(s, r, u), row = []; for (let j = 0; j <= n; j++) { const v = j / n, c = mix(x, y, v); c[1] += bl * Math.sin(Math.PI * Math.min(1, u * 0.95)) * Math.sin(Math.PI * Math.min(1, v * 0.95 + 0.02)); row.push(c); } G.push(row); } sheet(W, G, 0.04); };
    quad([a0, 0, z2 - 0.1], [-l * 0.7, 0, z3 - 0.25], [-l * 0.95, 0, z1 + 0.25], [a0, 0, z1 + 0.1]); quad([a0, 0, h], null, [-l * 0.69, 0, z3 + 0.15], [a0, 0, z4 - (z3 - z2) + 0.12], true); lathe(A, [0, 0, z1], [-l, 0, l * 0.045], [[0.19, 0], [0.19, l * 0.5], [0.12, l]], 12); const d = [-l * 0.74, 0, z3 - z2]; lathe(A, [0, 0, z2], d, [[0.17, 0], [0.17, Math.hypot(...d) * 0.5], [0.1, Math.hypot(...d)]], 12); cyl(K('dark'), [-l * 0.95, 0, z1 + l * 0.043], [-l * 0.86, 0, z1 - 1], 0.02, 0.02, 4);
  },
  bowsprit(K, f) {
    const l = f.l, w = f.w, h = f.h, A = K('wood'), D = K('dark'), rz = l * 0.265, top = (u) => rz * u / l; lathe(A, [0, 0, 0], [l, 0, rz], [[0.3, 0], [0.28, l * 0.4], [0.13, Math.hypot(l, rz)]], 16); const e0 = l * 0.15, ed = (t, s) => [e0 + (l * 0.97 - e0) * t, s * (w * 0.43 * (1 - t) + 0.12), top(e0 + (l * 0.97 - e0) * t)], kd = h * 0.38, kl = (t) => [l * 0.24 + l * 0.72 * t, 0, top(l * 0.24 + l * 0.72 * t) - kd * (1 - t) - 0.08], n = 14;
    for (const s of [-1, 1]) { cyl(A, ed(0, s), ed(1, s), 0.055, 0.045, 8); for (let i = 0; i <= n; i++) { const t = i / n; cyl(D, ed(t, s), kl(t), 0.018, 0.018, 4); const q = ed(t, s); cyl(D, q, [q[0], 0, q[2]], 0.025, 0.025, 4); } for (const v of [0.33, 0.66]) cyl(D, mix(ed(0, s), kl(0), v), mix(ed(1, s), kl(1), v), 0.018, 0.018, 4); cyl(A, [l * 0.08, s * w * 0.2, top(l * 0.08)], ed(0, s), 0.05, 0.05, 8); }
    cyl(D, kl(0), kl(1), 0.035, 0.035, 6); for (const [t, k] of [[0.3, 0.36], [0.65, 0.3], [0.95, 0.29]]) { const u = l * t, z = top(u); cyl(A, [u, -w * k, z], [u, w * k, z], 0.055, 0.055, 8); cyl(A, [u, 0, z - 0.2], [u, 0, z + (t > 0.9 ? 0.85 : 0.7)], 0.055, 0.055, 8); } cyl(A, [l * 0.1, 0, top(l * 0.1) - 0.2], kl(0), 0.045, 0.045, 6);
  },
  pinrail(K, f) { const l = f.l, w = f.w, h = f.h, A = K('wood'), zb = h * 0.66, n = cl(Math.round(V(f, 'n', 10)), 1, 60), m = Math.max(2, Math.round(l / 1.6) + 1); box(A, 0, 0, zb, l, Math.max(w, 0.1), 0.13); for (let i = 0; i < m; i++) { const u = -l * 0.42 + l * 0.84 * i / (m - 1); cyl(A, [u, 0, 0], [u, 0, zb], 0.065, 0.06, 10); } for (let i = 0; i < n; i++) { const u = -l * 0.48 + (n > 1 ? l * 0.96 * i / (n - 1) : l * 0.48); lathe(A, [u, 0, zb - h * 0.26], [0, 0, 1], [[0.02, 0], [0.03, h * 0.02], [0.03, h * 0.36], [0.055, h * 0.42], [0.05, h * 0.56], [0.02, h * 0.6]], 10); } },
  turnbuckle(K, f) { const h = f.h, r = Math.min(f.l, f.w) / 2, n = cl(Math.round(V(f, 'n', 1)), 1, 30), g = V(f, 'gap', 0.85), W = K('white'); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * g; lathe(W, [u, 0, 0], [0, 0, 1], [[r, 0], [r, 0.04], [r * 0.5, 0.06], [r * 0.42, h * 0.1], [r * 0.62, h * 0.12], [r * 0.62, h * 0.38], [r * 0.4, h * 0.4], [r * 0.34, h * 0.6]], 12); cyl(K('dark'), [u, 0, h * 0.6], [u, 0, h], 0.025, 0.025, 6); } }
};
// điểm trên đường: uốn mềm (Catmull–Rom) hoặc võng (parabol từng nhịp)
function pathPts(q, soft, sag) {
  if (soft && q.length > 2) { const o = []; for (let i = 0; i + 1 < q.length; i++) { const a = q[Math.max(0, i - 1)], b = q[i], c = q[i + 1], d = q[Math.min(q.length - 1, i + 2)]; for (let k = 0; k < 8; k++) { const t = k / 8, t2 = t * t, t3 = t2 * t; o.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3))); } } o.push(q[q.length - 1]); q = o; }
  if (sag > 0) { const o = []; for (let i = 0; i + 1 < q.length; i++) for (let k = 0; k < 10; k++) { const p = mix(q[i], q[i + 1], k / 10); p[2] -= 4 * sag * (k / 10) * (1 - k / 10); o.push(p); } o.push(q[q.length - 1]); q = o; }
  return q;
}
export const B3 = {
  revolve(K, f) {
    let pr = (Array.isArray(f.pr) && f.pr.length > 1 ? f.pr : KINDS3.revolve.pr).map(([a, b]) => [Math.max(0.004, a), b]); if (f.soft && pr.length > 2) pr = pathPts(pr.map(([a, b]) => [a, 0, b]), true, 0).map((p) => [Math.max(0.004, p[0]), p[2]]);
    // sắp theo hướng đi lên: biên dạng vẽ từ trên xuống thì đảo lại (mặt hướng ra ngoài)
    let A = 0; for (let i = 0; i + 1 < pr.length; i++) A += (pr[i + 1][1] - pr[i][1]) * (pr[i][0] + pr[i + 1][0]); if (A < 0) pr = pr.slice().reverse(); lathe(K('super', { el: -V(f, 'el', 0) }), [0, 0, 0], [0, 0, 1], pr, 32);
  },
  pipe(K, f) { const d = Math.max(0.01, V(f, 'd', 0.08)) / 2, q = pathPts(f.q, f.soft, V(f, 'sag', 0)), A = K('dark'), n = d > 0.06 ? 14 : d > 0.025 ? 8 : 5; for (let i = 0; i + 1 < q.length; i++) cyl(A, q[i], q[i + 1], d, d, n); if (d > 0.03) for (let i = 1; i + 1 < q.length; i++) ellipsoid(A, q[i], d * 1.02, d * 1.02, d * 1.02, 10, 6); },
  railp(K, f) {
    const q = f.closed && f.q.length > 2 ? [...f.q, f.q[0]] : f.q, r = Math.max(0.01, V(f, 'd', 0.05)) / 2, h = f.h, W = K('white'), n = cl(Math.round(V(f, 'n', 2)), 1, 8), st = Math.max(0.3, V(f, 'gap', 1.5)); rail(W, q, h, n, st, r * 0.85);
    if (f.net) { const N = K('cgrey'); for (let i = 0; i + 1 < q.length; i++) { const L = Math.hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]), m = Math.max(1, Math.min(120, Math.round(L / 0.22))); for (let k = 0; k < m; k++) { const a = mix(q[i], q[i + 1], k / m), b = mix(q[i], q[i + 1], (k + 1) / m); for (const [z0, z1] of [[0.06, h - 0.04], [h - 0.04, 0.06]]) cyl(N, [a[0], a[1], a[2] + z0], [b[0], b[1], b[2] + z1], 0.007, 0.007, 3); } } }
  }
};
// xà ngang + buồm vuông n tầng (furled: buồm cuộn trên xà); xà dưới cùng rộng w, trên cùng 0,61 w
function squares(K, f, furled) {
  const w = f.w, h = f.h, n = cl(Math.round(V(f, 'n', 5)), 1, 7), A = K('wood'), W = K('white'), D = K('dark'), drop = furled ? 0 : h * 0.145, u0 = furled ? 0 : f.l * 0.1, ys = Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0; return [drop + (h - drop - 0.2) * t, w / 2 * (1 - 0.39 * t ** 1.25)]; });
  ys.forEach(([z, hw], i) => {
    const r = cl(w * 0.0095, 0.06, 0.22); for (const s of [-1, 1]) { cyl(A, [u0, 0, z], [u0, s * hw, z], r, r * 0.6, 12); lathe(W, [u0, s * hw * 0.98 - 0.04, z], [0, 1, 0], [[r * 0.7, 0], [r * 0.7, 0.08]], 10); } box(A, u0 - 0.25, 0, z, 0.5, 0.3, 0.3);
    if (furled) { const L = hw * 1.84, m = 10; for (let k = 0; k < m; k++) { const v0 = -L / 2 + L * k / m, v1 = v0 + L / m, rr = (v) => r * (1.7 - 1.1 * Math.abs(v / (L / 2)) ** 2); cyl(W, [u0 + r * 0.6, v0, z + r * 1.1], [u0 + r * 0.6, v1, z + r * 1.1], rr(v0), rr(v1), 12); if (k) lathe(D, [u0 + r * 0.3, v0 - 0.02, z + r * 0.7], [0, 1, 0], [[rr(v0) * 1.25, 0], [rr(v0) * 1.25, 0.04]], 12); } return; }
    // buồm treo dưới xà này xuống xà kế dưới (tầng dưới cùng: buông tự do, mép dưới cong)
    const zt = z - 0.2, w0 = hw * 0.93, zb = i ? ys[i - 1][0] + 0.32 : 0, w1 = i ? ys[i - 1][1] * 0.93 : hw * 0.72, G = [], nu = 14, nv = 8, bg = f.l * 0.6; for (let a = 0; a <= nu; a++) { const s = -1 + 2 * a / nu, row = []; for (let b = 0; b <= nv; b++) { const v = b / nv, hwv = w0 + (w1 - w0) * v, arch = (i ? 0.75 : Math.min(1.7, zt * 0.35)) * (1 - s * s) * v ** 3; row.push([u0 + 0.14 + bg * (1 - s * s * 0.75) * Math.sin(Math.PI * Math.min(1, 0.12 + 0.8 * v)), s * hwv, zt + (zb - zt) * v + arch]); } G.push(row); } sheet(W, G, 0.04);
  });
}
// tiện ích dựng: đùn theo u từ đa giác [v, w]; nối mặt cắt; hộp thon theo u
function loftS(acc, S) { loftRingsRef(acc, S); }
function prismU(acc, u0, u1, ring) { loftRingsRef(acc, [{ x: u0, rings: [ring] }, { x: u1, rings: [ring] }]); }
const prismW2 = prismU;
function loftS2(acc, secs, zc) { loftRingsRef(acc, secs.map(([x, hw, hh]) => ({ x, rings: [[[-hw, zc - hh], [hw, zc - hh], [hw, zc + hh], [-hw, zc + hh]]] }))); }
const rrect = (cv, cz, w, h, r) => { const o = []; for (const [sx, sz, a0] of [[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]]) for (const d of [0, 45, 90]) { const a = (a0 + d) * R; o.push([cv + sx * (w / 2 - r) + Math.cos(a) * r, cz + sz * (h / 2 - r) + Math.sin(a) * r]); } return o; };
