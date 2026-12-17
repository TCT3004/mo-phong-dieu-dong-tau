// Ký hiệu đá trên hải đồ raster (INT1 K): «+» đá ngầm nguy hiểm không rõ độ sâu (nằm trên bãi thì coi như đá lúc nổi lúc chìm «*»).
// Dò trong nước / bãi: mảnh mực nhỏ vuông vức, nét mảnh đi qua tâm theo ngang + dọc, hầu hết mực nằm trên hai nét đó (khác mép bờ,
// nét đôi, chữ); bỏ vạch chia trên kinh / vĩ tuyến (nét nối dài ra hai phía) và dấu «+» giữa hai chữ số trong ghi chú. Đá là điểm nguy hiểm, không dùng nối tam giác mặt đáy (sẽ làm nông giả cả vùng): sau khi dựng mặt đáy
// thì ô lưới chứa đá nâng lên độ sâu của đá (`applyRocks`).
import { label } from './img.js';

// «+»: độ sâu 0,5 m dưới số 0 hải đồ; «✱»: nhô 0,5 m trên số 0 hải đồ (lộ khi nước ròng). Lưu như số đo: v = 0,5, `rock`

// B = { ink, cls, w, h, soft? (nét xám kể cả nhạt) }; trả [{ x, y, rock: '+' | '*' }] (tọa độ khối) có tâm trong lõi
export function readRocks(B, k, inCore) {
  const { ink, cls, w, h, soft } = B, { lab, n, st } = label(ink, w, h, true), out = [];
  for (let i = 1; i < n; i++) {
    const x0 = st[i * 5], y0 = st[i * 5 + 1], x1 = st[i * 5 + 2] + 1, y1 = st[i * 5 + 3] + 1, bw = x1 - x0, bh = y1 - y0, area = st[i * 5 + 4];
    if (bw < 6 * k || bh < 6 * k || bw > 18 * k || bh > 18 * k || Math.abs(bw - bh) > 0.3 * Math.max(bw, bh)) continue;
    if (x0 < 2 || y0 < 2 || x1 > w - 2 || y1 > h - 2 || area / (bw * bh) > 0.5) continue;
    const cx = (x0 + x1 - 1) / 2, cy = (y0 + y1 - 1) / 2, on = (x, y) => lab[y * w + x] === i, band = Math.max(1.6, 1.4 * k);
    // nét ngang + dọc qua tâm phủ gần hết khung
    let hr = 0, vc = 0; const ry = Math.round(cy), rx = Math.round(cx);
    for (let x = x0; x < x1; x++) if (on(x, ry) || on(x, ry - 1) || on(x, ry + 1)) hr++;
    for (let y = y0; y < y1; y++) if (on(rx, y) || on(rx - 1, y) || on(rx + 1, y)) vc++;
    if (hr < 0.85 * bw || vc < 0.85 * bh) continue;
    // mực trên chữ thập / trên hai đường chéo
    let nc = 0, nd = 0, nt = 0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (!on(x, y)) continue; nt++; const dx = x - cx, dy = y - cy;
      if (Math.abs(dx) <= band || Math.abs(dy) <= band) nc++; else if (Math.abs(Math.abs(dx) * bh / bw - Math.abs(dy)) <= band * 1.2) nd++; }
    // chỉ nhận «+» (ký hiệu «✱» thử trên hải đồ thật dễ lẫn mép bờ / nét đứt nên chưa đọc)
    if (!(nc >= 0.9 * nt && area / (bw * bh) < 0.42)) continue; const kind = '+';
    // vạch chia trên kinh tuyến / vĩ tuyến: nét ngang hoặc dọc nối dài ra ngoài khung ở cả hai phía
    // (tính cả nét xám nhạt: tờ quét nhạt có kinh tuyến không lọt vào «mực»)
    const any = (xa, xb, ya, yb) => { for (let y = Math.max(0, ya); y <= Math.min(h - 1, yb); y++) for (let x = Math.max(0, xa); x <= Math.min(w - 1, xb); x++) if ((ink[y * w + x] && lab[y * w + x] !== i) || (soft && soft[y * w + x])) return true; return false; };
    const L = Math.max(2, Math.round(0.35 * Math.max(bw, bh))), bb = Math.ceil(band); // sát mép khung (chấm của vòng chấm bao quanh đá cách xa hơn)
    if ((any(rx - bb, rx + bb, y0 - L, y0 - 1) && any(rx - bb, rx + bb, y1, y1 + L)) || (any(x0 - L, x0 - 1, ry - bb, ry + bb) && any(x1, x1 + L, ry - bb, ry + bb))) continue;
    // dấu «+» trong chữ (ghi chú «(0.5+4.5)»…): có mảnh mực cỡ chữ ngay hai bên cùng hàng
    const txt = (xa, xb) => { let c = 0; for (let y = Math.max(0, y0 - Math.round(0.3 * bh)); y <= Math.min(h - 1, y1 + Math.round(0.3 * bh)); y++) for (let x = Math.max(0, xa); x <= Math.min(w - 1, xb); x++) if (ink[y * w + x] && lab[y * w + x] !== i) c++; return c >= 0.25 * bw * bh; }; // chấm của vòng chấm bao quanh đá thì ít mực
    if (txt(x0 - Math.round(1.2 * bw), x0 - 2) && txt(x1 + 1, x1 + Math.round(1.2 * bw))) continue;
    // nền: nước hoặc bãi quanh ký hiệu (đá trên đất là ký hiệu khác)
    const c = [0, 0, 0, 0]; for (let y = Math.max(0, y0 - 6); y < Math.min(h, y1 + 6); y++) for (let x = Math.max(0, x0 - 6); x < Math.min(w, x1 + 6); x++) c[cls[y * w + x]]++;
    if (c[3] > 0.3 * (c[1] + c[2] + c[3]) || c[1] + c[2] === 0) continue;
    if (!inCore(cx, cy)) continue;
    out.push({ x: cx, y: cy, rock: kind === '+' && c[2] > c[1] ? '*' : kind }); // «+» nằm trên bãi (khô khi ròng) coi như đá lúc nổi lúc chìm
  }
  return out;
}

// nâng ô lưới z chứa đá (và 8 ô quanh nếu ô nhỏ hơn 12 m) lên độ sâu của đá; z: Int16 dm
export function applyRocks(z, snd, gw, gh, cell, mpp) {
  const r = cell * (mpp || 1) < 12 ? 1 : 0;
  for (const s of snd) {
    if (!s.rock || s.del || s.sus) continue; const v = s.v === undefined ? 0.5 : s.v, zr = Math.round((s.rock === '*' ? v : -v) * 10), cx = Math.floor(s.x / cell), cy = Math.floor(s.y / cell);
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { if (x < 0 || y < 0 || x >= gw || y >= gh) continue; const o = y * gw + x, zz = x === cx && y === cy ? zr : Math.round((zr + z[o]) / 2); if (zz > z[o]) z[o] = zz; }
  }
  return z;
}
