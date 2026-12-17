// Đèn hàng hải theo COLREG 1972 (Quy tắc 21, 22, 23, 26, 27, 30 và Phụ lục I) — thuần JS, dùng chung cho tàu mình, tàu khác,
// tàu đậu, bàn vẽ tàu và kiểm thử:
// - góc chiếu: đèn cột trắng 225° (từ thẳng mũi tới 22,5° sau chính ngang mỗi bên), đèn mạn 112,5° (đỏ trái, xanh phải),
//   đèn lái trắng 135° (67,5° mỗi bên tính từ thẳng lái), đèn lai dắt vàng như đèn lái, đèn neo / mất chủ động chiếu khắp vòng;
// - cường độ ở mép góc chiếu (Phụ lục I §9): trong 5° cuối giảm còn 50 %, ra ngoài mép tắt hẳn trong 5°;
//   đèn mạn qua mũi tắt hẳn trong 2° (quy định 1–3°) — nhìn thẳng mũi thấy cả đỏ lẫn xanh;
// - kiểm tra vị trí đặt đèn trên tàu (`checkLights`): đủ đèn, độ cao trên thân tàu, khoảng cách hai đèn cột, đèn mạn không đặt
//   trước đèn cột trước, đèn lái ở lái, khoảng cách hai đèn đỏ mất chủ động…
// Tọa độ đèn theo mô hình tàu: x về mũi (gốc giữa chiều dài), y sang mạn phải, z lên từ đáy ky.

// sect: mast | stbd | port | stern | all; col: màu (W trắng, R đỏ, G xanh, Y vàng)
export const NAV = {
  mast1: { name: 'Đèn cột trước', sect: 'mast', col: 'W' },
  mast2: { name: 'Đèn cột sau', sect: 'mast', col: 'W' },
  sideP: { name: 'Đèn mạn trái', sect: 'port', col: 'R' },
  sideS: { name: 'Đèn mạn phải', sect: 'stbd', col: 'G' },
  stern: { name: 'Đèn lái', sect: 'stern', col: 'W' },
  tow: { name: 'Đèn lai dắt', sect: 'stern', col: 'Y' },
  anchF: { name: 'Đèn neo trước', sect: 'all', col: 'W' },
  anchA: { name: 'Đèn neo sau', sect: 'all', col: 'W' },
  nuc: { name: 'Đèn đỏ mất chủ động', sect: 'all', col: 'R' },
  deck: { name: 'Đèn chiếu boong', sect: 'all', col: 'W' }
};
// giới hạn góc chiếu theo phương vị người nhìn so với mũi tàu (độ, + về mạn phải)
export const SECT_TXT = { mast: '225° phía trước', stbd: '112,5° mạn phải', port: '112,5° mạn trái', stern: '135° phía lái', all: '360°' };

const wrap = (a) => ((((a + 180) % 360) + 360) % 360) - 180;
const lin = (v, a, b, ya, yb) => ya + (yb - ya) * Math.min(1, Math.max(0, (v - a) / (b - a)));
// cường độ ở mép sau 112,5° (đèn cột, đèn mạn): đủ tới 107,5°, còn 50 % ở 112,5°, tắt ở 117,5°
const aftEdge = (a) => (a <= 107.5 ? 1 : a <= 112.5 ? lin(a, 107.5, 112.5, 1, 0.5) : lin(a, 112.5, 117.5, 0.5, 0));

// b: phương vị người nhìn so với mũi tàu (độ, + về mạn phải) → cường độ 0..1 người đó thấy
export function sectIntensity(sect, b) {
  b = wrap(b); const a = Math.abs(b);
  switch (sect) {
    case 'mast': return aftEdge(a);
    case 'stbd': return b >= 0 ? aftEdge(b) : lin(b, -2, 0, 0, 1);   // qua mũi sang mạn trái tắt trong 2°
    case 'port': return b <= 0 ? aftEdge(-b) : lin(b, 0, 2, 1, 0);
    case 'stern': { const s = 180 - a; return s <= 62.5 ? 1 : s <= 67.5 ? lin(s, 62.5, 67.5, 1, 0.5) : lin(s, 67.5, 72.5, 0.5, 0); }
    default: return 1;
  }
}
export function navIntensity(key, b) { const N = NAV[key]; return sectIntensity(N ? N.sect : 'all', b); }
// phương vị (độ, + mạn phải) của điểm (dx về mũi, dy sang mạn phải) nhìn từ đèn, trong hệ tàu
export const relBearing = (dx, dy) => Math.atan2(dy, dx) * 180 / Math.PI;

// Kiểm tra vị trí đèn của tàu chạy máy. lights: [{ key, x, y, z }]; hull: { xa (lái), xf (mũi), deckZ(x), hb(x) (nửa bề rộng) };
// dims: { L, B }. Trả [{ key, msg }] — câu tiếng Việt kèm điều khoản, rỗng = đúng.
export function checkLights(lights, hull, dims) {
  const out = [], L = dims.L, B = dims.B, f1 = (v) => (Math.round(v * 10) / 10).toString().replace('.', ',');
  const by = (k) => lights.filter((l) => l.key === k), one = (k) => by(k)[0], above = (l) => l.z - hull.deckZ(Math.max(hull.xa, Math.min(hull.xf, l.x)));
  const bad = (key, msg) => out.push({ key, msg });
  const m1 = one('mast1'), m2 = one('mast2'), sp = one('sideP'), ss = one('sideS'), st = one('stern');
  if (!m1) bad('mast1', 'Thiếu đèn cột (Quy tắc 23)');
  if (!sp || !ss) bad(sp ? 'sideS' : 'sideP', 'Thiếu đèn mạn (Quy tắc 23)');
  if (!st) bad('stern', 'Thiếu đèn lái (Quy tắc 23)');
  if (L >= 50 && !m2) bad('mast2', `Tàu dài ${f1(L)} m (≥ 50 m) phải có đèn cột sau, cao hơn đèn cột trước (Quy tắc 23)`);
  if (m1) {
    const h = above(m1), need = L >= 20 ? Math.min(12, Math.max(6, B)) : L >= 12 ? 2.5 : 0;
    if (h < need - 0.05) bad('mast1', `Đèn cột trước cao ${f1(h)} m trên thân tàu, cần ≥ ${f1(need)} m (Phụ lục I §2a)`);
    if (Math.abs(m1.y) > 0.6) bad('mast1', 'Đèn cột phải đặt trên trục dọc tàu (Phụ lục I §5)');
  }
  if (m1 && m2) {
    if (m2.x > m1.x) bad('mast2', 'Đèn cột sau phải ở phía sau đèn cột trước (Quy tắc 23)');
    if (m2.z - m1.z < 4.5 - 0.05) bad('mast2', `Đèn cột sau phải cao hơn đèn cột trước ≥ 4,5 m (đang ${f1(m2.z - m1.z)} m, Phụ lục I §2a)`);
    const dx = m1.x - m2.x, need = Math.min(100, L / 2);
    if (dx < need - 0.05) bad('mast2', `Hai đèn cột cách nhau ${f1(dx)} m theo chiều dọc, cần ≥ ${f1(need)} m (nửa chiều dài tàu, Phụ lục I §3a)`);
    if (hull.xf - m1.x > L / 4 + 0.05) bad('mast1', `Đèn cột trước cách sống mũi ${f1(hull.xf - m1.x)} m, không được quá ${f1(L / 4)} m (¼ chiều dài, Phụ lục I §3a)`);
    if (Math.abs(m2.y) > 0.6) bad('mast2', 'Đèn cột phải đặt trên trục dọc tàu (Phụ lục I §5)');
  }
  for (const s of [sp, ss]) {
    if (!s) continue;
    if (m1 && above(s) > 0.75 * above(m1) + 0.05) bad(s.key, `${NAV[s.key].name} cao ${f1(above(s))} m trên thân tàu, không được quá ¾ độ cao đèn cột trước (${f1(0.75 * above(m1))} m, Phụ lục I §2g)`);
    if (L >= 20 && m1 && s.x > m1.x + 0.05) bad(s.key, `${NAV[s.key].name} đặt trước đèn cột trước ${f1(s.x - m1.x)} m — phải ngang hoặc sau đèn cột (Phụ lục I §3b)`);
    const hb = hull.hb(Math.max(hull.xa, Math.min(hull.xf, s.x)));
    if ((s.key === 'sideS' ? s.y : -s.y) < 0.6 * hb) bad(s.key, `${NAV[s.key].name} phải đặt ở mạn ${s.key === 'sideS' ? 'phải' : 'trái'} hoặc sát mạn (Phụ lục I §3b)`);
  }
  if (st) {
    if (st.x - hull.xa > Math.max(3, 0.08 * L)) bad('stern', `Đèn lái cách lái ${f1(st.x - hull.xa)} m — phải đặt sát lái (Quy tắc 21c)`);
    if (Math.abs(st.y) > 0.6) bad('stern', 'Đèn lái phải đặt trên trục dọc tàu');
  }
  const aF = one('anchF'), aA = one('anchA');
  if (!aF) bad('anchF', 'Thiếu đèn neo (Quy tắc 30)');
  if (L >= 50 && !aA) bad('anchA', `Tàu dài ${f1(L)} m (≥ 50 m) phải có đèn neo sau ở lái, thấp hơn đèn neo trước (Quy tắc 30)`);
  if (aF && aA) {
    if (aA.x > aF.x) bad('anchA', 'Đèn neo sau phải ở phía lái, đèn neo trước ở phía mũi (Quy tắc 30)');
    if (L >= 50 && aF.z - aA.z < 4.5 - 0.05) bad('anchA', `Đèn neo trước phải cao hơn đèn neo sau ≥ 4,5 m (đang ${f1(aF.z - aA.z)} m, Phụ lục I §2k)`);
    if (L >= 50 && above(aF) < 6 - 0.05) bad('anchF', `Đèn neo trước cao ${f1(above(aF))} m trên thân tàu, cần ≥ 6 m (Phụ lục I §2k)`);
  }
  const nuc = by('nuc').sort((a, b) => b.z - a.z);
  if (nuc.length >= 2) {
    const gap = nuc[0].z - nuc[1].z, needG = L >= 20 ? 2 : 1, low = above(nuc[1]), needL = L >= 20 ? 4 : 2;
    if (gap < needG - 0.05) bad('nuc', `Hai đèn đỏ mất chủ động cách nhau ${f1(gap)} m, cần ≥ ${needG} m (Phụ lục I §2i)`);
    if (low < needL - 0.05) bad('nuc', `Đèn đỏ dưới cao ${f1(low)} m trên thân tàu, cần ≥ ${needL} m (Phụ lục I §2i)`);
  }
  return out;
}

// Đặt lại đèn của tàu mẫu cho đúng COLREG (chỉ dời / nâng đèn; cột đèn mảnh do bước dựng mô hình tự thêm từ chỗ đỡ bên dưới lên).
// src: { mast1: [x, z], mast2?, side: [x, z], stern, anchF, anchA?, nuc } — x về mũi (gốc giữa chiều dài), z từ đáy ky; deck(x): cao độ boong.
// Tàu ≥ 50 m: đèn cột trước trong ¼ chiều dài tính từ sống mũi (không có thì dựng ở mũi), đèn cột sau cách ≥ nửa chiều dài, cao hơn ≥ 4,5 m;
// đèn neo trước cao ≥ 6 m trên thân và hơn đèn neo sau ≥ 4,5 m. Tàu < 50 m: một đèn cột (đèn cột sau không đúng thì bỏ).
// Tàu ≥ 20 m: đèn mạn không ở trước đèn cột trước (tàu < 50 m: dời đèn cột lên cột đèn trên nóc buồng lái, ngay trên đèn mạn). Đèn đỏ mất chủ động: đèn dưới cao ≥ 4 m (≥ 20 m) / 2 m.
export function colregPlan(src, deck, L, B) {
  const lt = JSON.parse(JSON.stringify(src || {})), xf = L / 2, xa = -L / 2, ab = (k) => lt[k][1] - deck(lt[k][0]);
  const need = L >= 20 ? Math.min(12, Math.max(6, B)) : L >= 12 ? 2.5 : 1.2, lo = 0.3; // lo: dư cho chắc
  if (!lt.mast1) return lt;
  if (L >= 50) {
    if (!lt.mast2) lt.mast2 = lt.mast1.slice();
    let moved = false;
    if (xf - lt.mast1[0] > L / 4) { const x = xf - Math.max(1.2, 0.02 * L); lt.mast1 = [x, deck(x)]; moved = true; } // cột đèn ở mũi (cạnh cột cờ mũi)
    if (moved && lt.anchF && Math.abs(lt.anchF[0] - lt.mast1[0]) < 2.5) lt.anchF[0] = lt.mast1[0]; // đèn neo trước chung cột đèn mũi
    lt.mast1[1] = Math.max(lt.mast1[1], deck(lt.mast1[0]) + need + lo);
    const sep = Math.min(100, L / 2) + 0.3;
    if (lt.mast1[0] - lt.mast2[0] < sep) lt.mast2 = [lt.mast1[0] - sep, lt.mast2[1]];
    lt.mast2[1] = Math.max(lt.mast2[1], lt.mast1[1] + 4.5 + lo, deck(lt.mast2[0]) + need + lo);
  } else {
    lt.mast1[1] = Math.max(lt.mast1[1], deck(lt.mast1[0]) + need + lo);
    if (lt.mast2 && (lt.mast2[0] > lt.mast1[0] || lt.mast2[1] < lt.mast1[1] + 4.5 || lt.mast1[0] - lt.mast2[0] < L / 2)) delete lt.mast2;
  }
  if (lt.side) {
    // đèn mạn ở cánh gà trước đèn cột: dời đèn cột lên cột đèn trên nóc buồng lái, ngay trên đèn mạn (đèn mạn giữ chỗ cũ để thẳng mũi không bị che)
    if (L >= 20 && lt.side[0] > lt.mast1[0]) { if (L < 50) { const x = lt.side[0] + 0.3; lt.mast1 = [x, Math.max(deck(x) + need + lo, lt.side[1] + 2.6)]; } else lt.side[0] = lt.mast1[0] - 0.2; }
    const maxZ = deck(lt.side[0]) + 0.75 * ab('mast1') - lo; if (lt.side[1] > maxZ) lt.side[1] = maxZ;
  }
  if (lt.stern && lt.stern[0] - xa > Math.max(3, 0.08 * L)) lt.stern[0] = xa + Math.min(1, 0.03 * L);
  if (L >= 50 && lt.anchF) {
    if (!lt.anchA) { const x = xa + Math.min(1.5, 0.03 * L); lt.anchA = [x, deck(x) + 1.5]; }
    lt.anchF[1] = Math.max(lt.anchF[1], deck(lt.anchF[0]) + 6 + lo, lt.anchA[1] + 4.5 + lo);
    if (lt.anchF[0] === lt.mast1[0] && lt.anchF[1] > lt.mast1[1] - 1) lt.anchF[0] -= 0.6; // cùng cột mà đèn neo lấn đèn cột: tách ra
  }
  if (lt.nuc) { const g = L >= 20 ? 2 : 1, low = L >= 20 ? 4 : 2; lt.nuc[1] = Math.max(lt.nuc[1], deck(lt.nuc[0]) + low + g + lo); }
  return lt;
}
