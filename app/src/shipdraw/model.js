// Dựng mô hình 3D tàu từ các chi tiết đã vẽ trên 1–3 hình chiếu (thuần JS: ra mảng đỉnh / tam giác theo tọa độ tàu).
// Tọa độ tàu: x về mũi (gốc giữa chiều dài), y sang mạn phải, z lên từ đáy ky; đường nước ở z = T.
// Thiếu hình chiếu thì tự suy: chỉ có hình mạn → bề rộng theo B và hệ số béo; chỉ có mặt boong → chiều cao theo mạn khô / số tầng;
// không có mặt cắt → dáng sườn theo hệ số béo, mũi thon dần thành chữ V. Trái phải đối xứng.
import pc from 'polygon-clipping';
import { resolve, shipColors } from './parts.js';
import { calibrate } from './calib.js';
import { Acc, loft, tubeV, cyl, box, ellipsoid, loftRings, sArea } from './prims.js';
import { shapePts, simplifyPts } from './curve.js';
import { deriveCorners, c3Rings, smoothRings, buildCornerSolid, sliceTris } from './corners.js';
import { buildFit, FIT_KINDS, navPoints, fitDefaults, registerLib } from './fittings.js';
import { checkLights } from '../navlights.js';

export { loftRings };
// cắt đa giác bằng đường thẳng đứng h = x → [v nhỏ nhất, v lớn nhất] (null nếu không cắt)
export function atH(poly, x, closed = true) {
  let lo = Infinity, hi = -Infinity; const n = poly.length, m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const a = poly[i], b = poly[(i + 1) % n]; if ((a[0] <= x && b[0] >= x) || (b[0] <= x && a[0] >= x)) { const t = b[0] === a[0] ? 0.5 : (x - a[0]) / (b[0] - a[0]), v = a[1] + (b[1] - a[1]) * t; lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  return lo <= hi ? [lo, hi] : null;
}
// cắt bằng đường nằm ngang v = z → [h nhỏ nhất, h lớn nhất]
export function atV(poly, z, closed = true) { return atH(poly.map((p) => [p[1], p[0]]), z, closed); }
// cắt đa giác kín bằng đường đứng h = x → mọi khoảng [v0, v1] nằm trong (chỗ lõm, chỗ khuyết ra nhiều khoảng)
export function spans(poly, x) {
  const c = [], n = poly.length;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; if ((a[0] <= x) !== (b[0] <= x)) c.push(a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])); }
  c.sort((a, b) => a - b); const out = []; for (let i = 0; i + 1 < c.length; i += 2) if (c[i + 1] - c[i] > 1e-4) out.push([c[i], c[i + 1]]);
  return out;
}
// nét vẽ một nửa (không vượt hẳn qua đường tâm) thì lấy đối xứng; vẽ đủ hai mạn thì dựng đúng như vẽ
export const halfDrawn = (y0, y1) => { const m = Math.max(Math.abs(y0), Math.abs(y1), 1e-6); return !(y0 < -0.2 * m && y1 > 0.2 * m); };
const merge = (iv) => { const s = iv.slice().sort((a, b) => a[0] - b[0]), o = []; for (const q of s) { const l = o[o.length - 1]; if (l && q[0] <= l[1] + 1e-6) l[1] = Math.max(l[1], q[1]); else o.push(q.slice()); } return o; };
const bbox = (p) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const q of p) { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); } return [a, b, c, d]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function polyArea(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
const inPoly = (P, x, y) => { let ins = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins; } return ins; };

// ---------- thân tàu ----------
// cắt nhiều đa giác cùng lúc: hợp các khoảng
const atHs = (polys, x) => { let r = null; for (const p of polys) { const q = atH(p, x); if (q) r = r ? [Math.min(r[0], q[0]), Math.max(r[1], q[1])] : q; } return r; };
// bảng giá trị theo x, chỗ không có dữ liệu thì nội suy tuyến tính giữa hai bên (mặt boong bị cánh gà, chi tiết chia thành nhiều mảnh)
function table(xa, xf, n, f) {
  const xs = [], v = []; for (let i = 0; i <= n; i++) { const x = xa + (xf - xa) * i / n; xs.push(x); v.push(f(x)); }
  const ok = v.map((q) => q !== null && isFinite(q)); if (!ok.some(Boolean)) return null;
  for (let i = 0; i <= n; i++) if (!ok[i]) { let a = i - 1, b = i + 1; while (a >= 0 && !ok[a]) a--; while (b <= n && !ok[b]) b++; v[i] = a < 0 ? v[b] : b > n ? v[a] : v[a] + (v[b] - v[a]) * (i - a) / (b - a); }
  return (x) => { const t = clamp((x - xa) / (xf - xa), 0, 1) * n, i = Math.min(n - 1, Math.floor(t)); return v[i] + (v[i + 1] - v[i]) * (t - i); };
}
// nội suy bậc ba không vượt đỉnh (PCHIP) qua các điểm (xs tăng dần); ngoài khoảng thì giữ giá trị đầu mút
export function pchip(xs, ys) {
  const n = xs.length; if (n === 1) return () => ys[0]; const h = [], d = [], m = new Array(n).fill(0); for (let i = 0; i + 1 < n; i++) { h.push(Math.max(1e-9, xs[i + 1] - xs[i])); d.push((ys[i + 1] - ys[i]) / h[i]); }
  for (let i = 1; i + 1 < n; i++) if (d[i - 1] * d[i] > 0) { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i]); } m[0] = d[0]; m[n - 1] = d[n - 2];
  return (x) => { if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (x > xs[i + 1]) i++; const t = (x - xs[i]) / h[i], t2 = t * t, t3 = t2 * t; return ys[i] * (2 * t3 - 3 * t2 + 1) + m[i] * h[i] * (t3 - 2 * t2 + t) + ys[i + 1] * (3 * t2 - 2 * t3) + m[i + 1] * h[i] * (t3 - t2); };
}
// dáng một mặt cắt: nửa bề rộng theo độ cao tương đối (0 đáy → 1 mép boong), chia cho chỗ rộng nhất
const NZS = 32;
function secTable(sec, closed = true) {
  const bb = bbox(sec), tab = []; let mx = 1e-6; for (let k = 0; k <= NZS; k++) { const r = atV(sec, bb[1] + (bb[3] - bb[1]) * clamp(k / NZS, 0.002, 0.998), closed), w = r ? Math.max(Math.abs(r[0]), Math.abs(r[1])) : tab.length ? tab[tab.length - 1] : 0; tab.push(w); mx = Math.max(mx, w); }
  return { tab: tab.map((w) => w / mx), w: mx, z0: bb[1], z1: bb[3] };
}
// secs: [{ x, pts, closed }] — một mặt cắt thì áp dáng cho cả tàu như trước; từ hai mặt cắt thì dáng vỏ chuyển dần qua từng mặt cắt
function hullModel(ship, hsA, htA, secs) {
  const sec = secs && secs.length === 1 ? secs[0].pts : null, multi = secs && secs.length > 1 ? secs.map((q) => Object.assign(secTable(q.pts, q.closed), { x: q.x })).sort((a, b) => a.x - b.x).filter((q, i, A) => !i || q.x - A[i - 1].x > 0.02) : null;
  const L = ship.L, B = ship.B, D = ship.D, T = ship.T, cb = clamp(ship.cb || 0.55, 0.35, 0.85);
  const sideBB = hsA.length ? bbox(hsA.flat()) : null, xa = sideBB ? sideBB[0] : -L / 2, xf = sideBB ? sideBB[2] : L / 2, Ls = xf - xa;
  const xi = (x) => (x - xa) / Ls;
  const zBot0 = (x) => { const q = xi(x); return q > 0.85 ? T * 0.95 * ((q - 0.85) / 0.15) ** 1.6 : q < 0.06 ? T * 0.55 * ((0.06 - q) / 0.06) ** 1.2 : 0; };
  const zTop0 = (x) => { const u = (xi(x) - 0.5) * 2; return D + 0.02 * L * Math.max(0, u) ** 2 + 0.008 * L * Math.max(0, -u) ** 2; };
  const NT = 240, eps = Ls / NT * 0.01;
  const zbT = hsA.length ? table(xa, xf, NT, (x) => { const r = atHs(hsA, clamp(x, xa + eps, xf - eps)); return r ? r[0] : null; }) : null;
  const ztT = hsA.length ? table(xa, xf, NT, (x) => { const r = atHs(hsA, clamp(x, xa + eps, xf - eps)); return r ? r[1] : null; }) : null;
  // chưa vẽ hình mạn mà có nhiều mặt cắt: đáy và mép boong theo mặt cắt
  const ends = (k, f0) => { const xs = multi.map((q) => q.x), v = multi.map((q) => q[k]); if (xs[0] > xa + 0.01) { v.unshift(v[0] + f0(xa) - f0(xs[0])); xs.unshift(xa); } if (xs[xs.length - 1] < xf - 0.01) { v.push(v[v.length - 1] + f0(xf) - f0(xs[xs.length - 1])); xs.push(xf); } return pchip(xs, v); };
  const zBot = zbT || (multi ? ends('z0', zBot0) : zBot0), zTop = ztT || (multi ? ends('z1', zTop0) : zTop0);
  const plan0 = (x) => { const q = xi(x), m2 = 0.5 + 0.15 * (cb - 0.5), m1 = 0.22; let f = 1; if (q > m2) f = Math.max(0, 1 - ((q - m2) / (1 - m2)) ** 1.8) ** 0.75; else if (q < m1) f = 0.78 + 0.22 * Math.max(0, q / m1) ** 0.8; return B / 2 * f; };
  let hbS = plan0, hbP = plan0;
  if (htA.length) { // mặt boong: vẽ một nửa → lấy |y| lớn nhất (đối xứng); vẽ đủ hai mạn → mỗi mạn theo nét của mạn đó (giữ chỗ lõm một bên). Ngoài vùng có mặt boong thì theo dáng mặc định nối tiếp
    const tb = bbox(htA.flat()), e2 = (tb[2] - tb[0]) * 1e-4, full = !halfDrawn(tb[1], tb[3]);
    const mk = (pick) => { const raw = table(xa, xf, NT, (x) => { if (x < tb[0] - 1e-9 || x > tb[2] + 1e-9) return null; const r = atHs(htA, clamp(x, tb[0] + e2, tb[2] - e2)); return r ? Math.max(0, pick(r)) : null; }); if (!raw) return plan0; const k0 = raw(tb[0]) / Math.max(1e-6, plan0(tb[0])), k1 = raw(tb[2]) / Math.max(1e-6, plan0(tb[2])); return (x) => (x < tb[0] ? plan0(x) * k0 : x > tb[2] ? (tb[2] >= xf - 0.02 * Ls ? 0 : plan0(x) * k1) : raw(x)); };
    if (full) { hbS = mk((r) => r[1]); hbP = mk((r) => -r[0]); } else hbS = hbP = mk((r) => Math.max(Math.abs(r[0]), Math.abs(r[1])));
  }
  // nhiều mặt cắt: vỏ đi đúng qua bề rộng của từng mặt cắt (mặt boong / dáng mặc định giữ vai trò dáng giữa các mặt cắt)
  if (multi) { const a = hbS, b = hbP, xs = multi.map((q) => q.x), v = multi.map((q) => clamp(q.w / Math.max(0.05, a(q.x), b(q.x)), 0.1, 8)); if (xs[xs.length - 1] < xf - 0.01) { xs.push(xf); v.push(1); } const k = pchip(xs, v); hbS = (x) => a(x) * k(x); hbP = (x) => b(x) * k(x); }
  const hb = (x) => Math.max(hbS(x), hbP(x)), hbs = (x, s) => (s > 0 ? hbS(x) : hbP(x));
  let Smid;
  if (sec) { const bb = bbox(sec), tab = []; let mx = 1e-6; for (let k = 0; k <= 24; k++) { const r = atV(sec, bb[1] + (bb[3] - bb[1]) * clamp(k / 24, 0.002, 0.998)); const w = r ? Math.max(Math.abs(r[0]), Math.abs(r[1])) : 0; tab.push(w); mx = Math.max(mx, w); } const t2 = tab.map((w) => w / mx); Smid = (z) => { const f = clamp(z, 0, 1) * 24, i = Math.min(23, Math.floor(f)); return t2[i] + (t2[i + 1] - t2[i]) * (f - i); }; }
  else { const p = Math.max(1.3, 1.5 + 6 * (cb - 0.4)); Smid = (z) => 1 - (1 - clamp(z, 0, 1)) ** p; }
  let S = (x, z) => { const vb = clamp((xi(x) - 0.72) / 0.28, 0, 1) ** 1.3; return (1 - vb) * Smid(z) + vb * clamp(z, 0, 1) ** 0.85; };
  if (multi) {
    // lưới dáng (x × độ cao): từng độ cao nội suy trơn qua các mặt cắt; trước mặt cắt đầu mũi thì chuyển dần sang sống mũi chữ V
    const NX = 160, xs = multi.map((q) => q.x), stem = xs[xs.length - 1] < xf - 0.02 * Ls, X = stem ? [...xs, xf] : xs, G = Array.from({ length: NX + 1 }, () => new Float64Array(NZS + 1));
    for (let k = 0; k <= NZS; k++) { const f = pchip(X, stem ? [...multi.map((q) => q.tab[k]), clamp(k / NZS, 0, 1) ** 0.85] : multi.map((q) => q.tab[k])); for (let i = 0; i <= NX; i++) G[i][k] = clamp(f(xa + Ls * i / NX), 0, 1); }
    S = (x, z) => { const a = clamp(xi(x), 0, 1) * NX, i = Math.min(NX - 1, Math.floor(a)), b = clamp(z, 0, 1) * NZS, k = Math.min(NZS - 1, Math.floor(b)), u = a - i, v = b - k; return (G[i][k] * (1 - u) + G[i + 1][k] * u) * (1 - v) + (G[i][k + 1] * (1 - u) + G[i + 1][k + 1] * u) * v; };
  }
  // nửa bề rộng mặt vỏ tại (x, z) của mạn s
  const yAt = (x, z, s) => { const zb = zBot(x), zt = zTop(x); return hbs(x, s) * S(x, clamp((z - zb) / Math.max(0.01, zt - zb), 0, 1)); };
  return { xa, xf, L: Ls, zBot, zTop, hb, hbs, S, T, yAt, nsec: secs ? secs.length : 0, secX: multi ? multi.map((q) => q.x) : [] };
}
function buildHull(H, sh) {
  const acc = new Acc(sh.hull, false, 'hullside'), dk = new Acc(sh.deck, false, 'deck'), T = H.T, N0 = H.secX.length ? 104 : 72, KZ = H.secX.length ? 16 : 10, KB = H.secX.length ? 9 : 5;
  let zMax = 0; const xs = []; for (let i = 0; i < N0; i++) xs.push(H.xa + H.L * (1 - Math.cos(Math.PI * i / (N0 - 1))) / 2);
  // mặt cắt người dùng vẽ: có hàng đỉnh đúng tại đó
  for (const x of H.secX) if (x > H.xa + 0.05 && x < H.xf - 0.05 && !xs.some((q) => Math.abs(q - x) < 0.02)) xs.push(x); xs.sort((a, b) => a - b); const NS = xs.length; for (const x of xs) zMax = Math.max(zMax, H.zTop(x));
  // mức độ cao cố định để đường nước và dải sơn mớn nước sắc nét (mức trùng nhau chia hai màu)
  const lv = [], add = (z, c, brk) => lv.push({ z, c, brk });
  for (let k = 0; k <= KB; k++) add((T - 0.25) * k / KB, sh.anti); add(T - 0.25, sh.boot, true); add(T + 0.35, sh.boot); add(T + 0.35, sh.hull, true);
  for (let k = 1; k <= KZ; k++) add(T + 0.35 + (zMax - T - 0.35) * k / KZ, sh.hull);
  const R = xs.map((x) => { const zb = H.zBot(x), zt = Math.max(zb + 0.01, H.zTop(x)), wS = H.hbs(x, 1), wP = H.hbs(x, -1); return lv.map((l) => { const z = clamp(l.z, zb, zt), f = H.S(x, (z - zb) / (zt - zb)); return { s: acc.v(x, wS * f, z, l.c), p: acc.v(x, -wP * f, z, l.c) }; }); });
  for (let i = 0; i + 1 < NS; i++) for (let k = 0; k + 1 < lv.length; k++) { if (lv[k + 1].brk) continue; const a = R[i][k], b = R[i + 1][k], c = R[i + 1][k + 1], d = R[i][k + 1]; acc.quad(a.s, b.s, c.s, d.s); acc.quad(a.p, d.p, c.p, b.p); }
  // đáy: nối mép dưới hai mạn suốt chiều dài (mặt cắt đáy bằng / tròn không để hở khe)
  for (let i = 0; i + 1 < NS; i++) { const a = R[i][0], b = R[i + 1][0]; acc.quad(a.p, b.p, b.s, a.s); }
  // boong
  for (let i = 0; i + 1 < NS; i++) { const x0 = xs[i], x1 = xs[i + 1], z0 = H.zTop(x0), z1 = H.zTop(x1), s0 = H.S(x0, 1), s1 = H.S(x1, 1); dk.quad(dk.v(x0, -H.hbs(x0, -1) * s0, z0), dk.v(x0, H.hbs(x0, 1) * s0, z0), dk.v(x1, H.hbs(x1, 1) * s1, z1), dk.v(x1, -H.hbs(x1, -1) * s1, z1)); }
  // vách lái (và mũi nếu mũi cụt): đỉnh riêng (không chung với mạn) để cạnh vách sắc nét
  for (const [i, sgn] of [[0, 1], [NS - 1, -1]]) {
    const x = xs[i]; if (H.hb(x) < 0.15) continue; const zb = H.zBot(x), zt = Math.max(zb + 0.01, H.zTop(x)), wS = H.hbs(x, 1), wP = H.hbs(x, -1);
    const ring = lv.map((l) => { const z = clamp(l.z, zb, zt), f = H.S(x, (z - zb) / (zt - zb)); return { s: acc.v(x, wS * f, z, l.c), p: acc.v(x, -wP * f, z, l.c) }; });
    const c = acc.v(x, 0, (zb + zt) / 2, sh.hull), pts = [...ring.map((q) => q.s), ...ring.slice().reverse().map((q) => q.p)];
    for (let k = 0; k < pts.length; k++) { const a = pts[k], b = pts[(k + 1) % pts.length]; if (sgn > 0) acc.tri(a, b, c); else acc.tri(b, a, c); }
  }
  return [acc, dk];
}
// số hiệu mạn: mảnh mặt vỏ (bám đúng mặt cong) ở hai mạn phía mũi, có tọa độ ảnh để dán chữ
function hullDecals(H, text) {
  const t = String(text || '').trim().slice(0, 8); if (!t) return [];
  const T = H.T, xs = H.xf - 0.17 * H.L, fb0 = H.zTop(xs) - T, hgt = clamp(fb0 * 0.5, 0.35, 3), w = hgt * (0.6 * t.length + 0.35);
  const x1 = xs, x0 = xs - w, xc = (x0 + x1) / 2, ztop = H.zTop(xc) - 0.18, z1 = Math.min(ztop, T + 0.35 + (ztop - T - 0.35) * 0.5 + hgt / 2), z0 = z1 - hgt;
  const out = []; // tọa độ ảnh: nhìn từ ngoài vào, mạn phải mũi ở bên phải, mạn trái mũi ở bên trái
  for (const s of [1, -1]) {
    const pos = [], uv = [], idx = [], NX = 24, NZ = 6;
    for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = x0 + (x1 - x0) * i / NX, z = z0 + (z1 - z0) * j / NZ; pos.push(x, s * (H.yAt(x, z, s) + 0.03), z); uv.push(s > 0 ? i / NX : 1 - i / NX, j / NZ); }
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 2, d = a + NX + 1; idx.push(a, b, c, a, c, d); }
    out.push({ s, text: t, pos, uv, idx, w, h: hgt });
  }
  return out;
}

// chữ và vạch sơn trên vỏ (`opts.marks`): t 'mui' chữ hai bên mũi · 'man' chữ hai bên mạn (x: tâm chữ, m từ lái) · 'lai' chữ trên vách lái
//   { text, h cao chữ, dz từ mép boong xuống tâm chữ, x, col } · 'doc' vạch dọc { dz mép trên cách mép boong, w bề rộng, x0, x1 (m từ lái, trống = suốt), wl: true = song song đường nước, dz tính từ đường nước lên }
//   · 'cheo' vạch chéo { x tâm vạch đầu, w, gap cách nhau, n số vạch, ang độ nghiêng (dương: ngả về mũi), dn / dup: chừa dưới / trên }
export const MARK_DEF = { mui: { text: 'TÊN TÀU', h: 0.5, dz: 0.8, x: '', col: '#f4f6f7' }, man: { text: 'TÊN TÀU', h: 0.6, dz: 1, x: 30, col: '#f4f6f7' }, lai: { text: 'TÊN TÀU', h: 0.45, dz: 0.8, col: '#f4f6f7' }, doc: { dz: 0.3, w: 0.35, x0: '', x1: '', wl: false, col: '#1f5fa8' }, cheo: { x: 45, w: 2, gap: 0.6, n: 1, ang: 25, col: '#1f5fa8' } };
function hullMarks(H, marks) {
  const decals = [], bands = [], xs = (v, d) => (v === '' || v === undefined || v === null || !isFinite(+v) ? d : H.xa + +v), N = (v, d) => (v === '' || v === undefined || v === null || !isFinite(+v) ? d : +v);
  for (const m0 of marks || []) {
    const D = MARK_DEF[m0.t]; if (!D) continue; const m = Object.assign({}, D, m0), col = /^#[0-9a-f]{6}$/i.test(m.col || '') ? m.col : D.col;
    if (m.t === 'mui' || m.t === 'man' || m.t === 'lai') {
      const t = String(m.text || '').trim().slice(0, 40); if (!t) continue; const cap = clamp(N(m.h, 0.5), 0.05, 8), hh = cap * 1.89, w = cap * (0.86 * t.length + 0.6), dz = N(m.dz, 0.8);
      if (m.t === 'lai') { const x = H.xa, zt = H.zTop(x) - dz, w2 = Math.min(w, 2 * Math.max(0.2, H.yAt(x, zt, 1)) * 0.94); decals.push({ s: 0, text: t, col, plain: true, pos: [[-1, 0], [1, 0], [1, 1], [-1, 1]].flatMap(([a, b]) => [x - 0.03, a * w2 / 2, zt - hh / 2 + b * hh]), uv: [0, 0, 1, 0, 1, 1, 0, 1], idx: [0, 1, 2, 0, 2, 3], w: w2, h: hh }); continue; }
      const xc = xs(m.x, m.t === 'mui' ? H.xf - 0.1 * H.L - w / 2 : (H.xa + H.xf) / 2), x0 = xc - w / 2;
      // chữ chạy theo mép boong (cong theo boong), bám mặt vỏ
      for (const s of [1, -1]) { const pos = [], uv = [], idx = [], NX = 32, NZ = 5; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const x = clamp(x0 + w * i / NX, H.xa, H.xf), z = Math.min(H.zTop(x) - 0.02, H.zTop(x) - dz - hh / 2 + hh * j / NZ); pos.push(x, s * (H.yAt(x, z, s) + 0.035), z); uv.push(s > 0 ? i / NX : 1 - i / NX, j / NZ); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 2, d = a + NX + 1; idx.push(a, b, c, a, c, d); } decals.push({ s, text: t, col, plain: true, pos, uv, idx, w, h: hh }); }
      continue;
    }
    const acc = new Acc(parseInt(col.slice(1), 16), false, 'paint'), grid = (P, NX, NZ, s) => { const I = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const [x, z] = P(i / NX, j / NZ), zz = clamp(z, H.zBot(x) + 0.02, H.zTop(x) - 0.01); I.push(acc.v(x, s * (H.yAt(x, zz, s) + 0.028), zz)); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = I[j * (NX + 1) + i], b = I[j * (NX + 1) + i + 1], c = I[(j + 1) * (NX + 1) + i + 1], d = I[(j + 1) * (NX + 1) + i]; if (s > 0) acc.quad(a, b, c, d); else acc.quad(a, d, c, b); } };
    if (m.t === 'doc') { const a = clamp(xs(m.x0, H.xa), H.xa, H.xf), b = clamp(xs(m.x1, H.xf - 0.02), H.xa, H.xf), w = clamp(N(m.w, 0.35), 0.02, 20), dz = N(m.dz, 0.3); if (b - a > 0.1) for (const s of [1, -1]) grid((u, v) => { const x = a + (b - a) * u; return [x, m.wl ? H.T + dz + w * v : H.zTop(x) - dz - w + w * v]; }, 90, Math.max(2, Math.ceil(w / 0.35)), s); }
    else { const w = clamp(N(m.w, 2), 0.05, 40), k = Math.tan(clamp(N(m.ang, 25), -70, 70) * Math.PI / 180), n = clamp(Math.round(N(m.n, 1)), 1, 12), g = N(m.gap, 0.6); for (let i = 0; i < n; i++) { const xc = xs(m.x, 0) - i * (w + g), z0 = H.T + 0.36; for (const s of [1, -1]) grid((u, v) => { const xm = clamp(xc, H.xa, H.xf), zt = H.zTop(xm) + 0.6, z = z0 + (zt - z0) * v, x = clamp(xc + (z - (z0 + zt) / 2) * k + (u - 0.5) * w, H.xa + 0.01, H.xf - 0.02); return [x, z]; }, Math.max(4, Math.ceil(w / 0.4)), 18, s); } }
    if (acc.idx.length) bands.push(acc);
  }
  return { decals, bands };
}

// nét đã làm mượt của một chi tiết (mét): khối (thượng tầng…) ở hình mạn / mũi / lái thì các điểm sát chân khối tự giữ góc sắc
export function partShape(raw, p, vk, role) {
  if (p.kind === 'point' || !(p.curve || p.fillet > 0)) return raw;
  let sharp = p.sharp || [];
  if (['block', 'wing', 'bulwark'].includes(role) && vk !== 'top') { const zm = Math.min(...raw.map((q) => q[1])); sharp = [...new Set([...sharp, ...raw.map((q, i) => (q[1] <= zm + 0.05 ? i : -1)).filter((i) => i >= 0)])]; }
  return shapePts(raw, { curve: p.curve, sharp, fillet: p.fillet, closed: p.kind !== 'line' });
}
// các nét đã đổi sang mét (tọa độ tàu) của mọi hình chiếu có tỷ lệ; only: chỉ lấy vai trò bắt đầu bằng chữ này
function shipParts(model, ship, warn = [], only = '') {
  const cals = {}, P = []; for (const v of model.views || []) { const c = calibrate(v, ship); cals[v.id] = c; if (!c.ok) warn.push(v.name + ': ' + c.msg); }
  for (const p of model.parts || []) {
    const v = (model.views || []).find((q) => q.id === p.view), c = v && cals[v.id]; if (!c || !c.ok || !p.pts || !p.pts.length) continue;
    const r = resolve(p.type); if (!r.leaf || (only && !r.node.role.startsWith(only))) continue;
    const raw = p.pts.map((q) => c.toShip(q)), pts = partShape(raw, p, v.kind, r.node.role);
    P.push({ p, vk: v.kind, node: r.node, role: r.node.role, key: p.type.join('/'), pts, raw, bb: bbox(pts), closed: p.kind !== 'line' && p.kind !== 'point' });
  }
  return P;
}
// thân tàu từ hình mạn, mặt boong và các mặt cắt (mặt cắt được vẽ hở: nửa sườn từ ky lên mép boong; `sx` = vị trí dọc ÷ chiều dài, 0 ở giữa tàu)
function hullOf(P, ship) {
  const all = (role, kinds) => P.filter((q) => q.role === role && kinds.includes(q.vk) && q.closed && q.pts.length >= 3);
  const secs = P.filter((q) => q.role === 'hullSection' && (q.vk === 'front' || q.vk === 'back') && q.p.kind !== 'point' && q.pts.length >= (q.closed ? 3 : 2) && q.bb[3] - q.bb[1] > 0.1).map((q) => ({ x: (+q.p.sx || 0) * ship.L, pts: q.pts, closed: q.closed, id: q.p.id })).filter((q, i, A) => A.findIndex((o) => Math.abs(o.x - q.x) < 0.02) === i); // hai mặt cắt cùng chỗ: lấy cái vẽ trước
  return hullModel(ship, all('hullSide', ['side']).map((q) => q.pts), all('hullTop', ['top']).map((q) => q.pts), secs);
}
// chỉ dựng thân tàu (kéo điểm mặt cắt trên 3D): { H, items: [vỏ, boong] }
export function hullOnly(model, ship) { const H = hullOf(shipParts(model, ship, [], 'hull'), ship); return { H, items: buildHull(H, shipColors(model.opts || {})) }; }
// nửa sườn của thân tàu đang có tại x: [[y, z]…] từ ky lên mép boong (tạo mặt cắt để nắn)
export function hullSectionAt(H, x, n = 7) { const zb = H.zBot(x), zt = H.zTop(x), w = Math.max(H.hbs(x, 1), H.hbs(x, -1)), o = []; for (let k = 0; k < n; k++) { const f = [0, 0.07, 0.2, 0.4, 0.62, 0.82, 1][Math.round(k * 6 / (n - 1))]; o.push([w * H.S(x, f), zb + (zt - zb) * f]); } return o; }
// ---------- bộ gom theo màu ----------
function makeAccs(sh) {
  // super / hull: khối (nóc khối tô màu boong nếu chọn); fsuper: chi tiết cùng màu thượng tầng nhưng không tô nóc
  const accs = { hull: new Acc(sh.hull, true, 'roof'), super: new Acc(sh.super, true, 'roof'), fsuper: new Acc(sh.super, true), dark: new Acc(sh.dark, true), deck: new Acc(sh.deck, true), metal: new Acc(0x3a3f44, true), white: new Acc(0xd8dcdf, true), orange: new Acc(0xd9762b, true), yellow: new Acc(0xd9a62a, true), red: new Acc(0x9c3428, true), blue: new Acc(0x2c5684, true), green: new Acc(0x3c7350, true), cgrey: new Acc(0x8b9196, true), black: new Acc(0x1d1f21, true), wood: new Acc(0x6a3b22, true), bronze: new Acc(0xb08a3c, true), boot: new Acc(sh.anti, true) };
  // màu riêng «#rrggbb»: mỗi màu một bộ gom (roof: nóc nằm ngang vẫn sơn màu boong)
  const hexA = (hex, roof) => { const k = (roof ? 'R' : 'C') + hex.toLowerCase(); return accs[k] || (accs[k] = new Acc(parseInt(hex.slice(1), 16) || 0, true, roof ? 'roof' : '')); };
  const faccs = { ...accs, super: accs.fsuper }; Object.defineProperty(faccs, '$hex', { value: (c) => hexA(c, false) });
  return { accs, faccs, hexA };
}
// dựng riêng một chi tiết thư viện (kéo điểm nắm trên 3D: không phải dựng lại cả tàu) → các khối như `items` của buildModel
export function fitItems(model, f) {
  const { accs, faccs } = makeAccs(shipColors(model.opts || {})), mv = []; if (model.lib) registerLib(model.lib); buildFit(f, faccs, mv);
  const out = Object.values(accs).filter((a) => a.idx.length); for (const m of mv) if (m.acc.idx.length) { m.acc.pivot = m.pivot; out.push(m.acc); } return out;
}
// ---------- dựng toàn bộ ----------
// model: { views:[{ id, kind, refs, dims }], parts:[{ id, view, type, pts, kind, num:{h,w,l}, note, curve, sharp, fillet, win, grp }], fits:[…], opts:{ shade, colors, roofDeck, rails, roofRails, hullNo } }
// ship: { L, B, D, T, cb }
export function buildModel(model, ship) {
  const warn = [], opts = model.opts || {}, sh = shipColors(opts), P = shipParts(model, ship, warn);
  const H = hullOf(P, ship), items = [];
  items.push(...buildHull(H, sh));
  const deckZ = (x) => H.zTop(clamp(x, H.xa, H.xf)), hbAt = (x) => Math.max(0.3, H.hb(clamp(x, H.xa, H.xf)));
  const { accs, faccs, hexA } = makeAccs(sh);
  if (model.lib) registerLib(model.lib);
  const colOfGrp = (grp) => { const o = grp.find((q) => /^#[0-9a-f]{6}$/i.test(q.p.col || '')); return o ? { col: o.p.col, roof: !o.p.flat } : null; };
  const accFor = (node, grp) => { const c = grp && colOfGrp(grp); return c ? hexA(c.col, c.roof) : accs[node.color] || accs.super; };
  const match = (q, kind) => { let best = null, bo = 0; for (const o of P) { if (o === q || o.key !== q.key || o.vk !== kind || !o.closed) continue; const ov = Math.min(q.bb[2], o.bb[2]) - Math.max(q.bb[0], o.bb[0]); if (kind !== 'side' && kind !== 'top') return o; if (ov > bo) { bo = ov; best = o; } } return best; };
  const used = new Set(); const lights = [], blocks = [], solids = [], movers = [], anchs = [], fitInfo = {}; let eye = null; const links = {}, src = {}, rng = [];
  // ghi vùng tam giác mỗi chi tiết sinh ra (để sáng khối 3D khi chọn, bấm khối trên 3D để chọn chi tiết)
  const mark = (ids, fn) => { const s0 = new Map(Object.values(accs).map((a) => [a, a.idx.length])); fn(); for (const a of Object.values(accs)) { const n0 = s0.get(a) || 0; if (a.idx.length > n0) rng.push({ ids, acc: a, t0: n0 / 3, t1: a.idx.length / 3 }); } };
  // bề rộng mặc định khi không có mặt boong / hình nhìn từ mũi
  const defY = (q, x) => {
    const n = q.node, w = q.p.num && q.p.num.w > 0 ? q.p.num.w : null, hb = hbAt(x), len = q.bb[2] - q.bb[0];
    if (q.role === 'wing') { const s = n.side || 1, inner = Math.max(0.5, hb - 1.4), outer = hb + 0.6; return s < 0 ? [-outer, -inner] : [inner, outer]; }
    if (n.side && q.key.startsWith('khoi')) { const ww = w || clamp(len * 0.45, 0.6, hb * 0.6), c = n.side * hb * 0.4; return [c - ww / 2, c + ww / 2]; }
    let ww = w; if (!ww) { if (q.key.startsWith('khoi')) ww = clamp(len * 0.55, 1, hb); else if (q.key.startsWith('than/')) ww = 2 * hb; else if (q.key.startsWith('khac')) ww = 1.2 * hb; else ww = Math.max(1.5, 2 * hb - 1.8); }
    return [-ww / 2, ww / 2];
  };
  // ghép các hình chiếu của cùng một khối theo VỊ TRÍ (chồng lên nhau theo chiều dài / chiều cao) và nhóm loại; cùng loại đầy đủ thì ưu tiên.
  // Nét tạo từ hình tự sinh mang `grp` = chi tiết chính của khối: chỉ ghép vào đúng khối đó
  const SOLID = new Set(['block', 'wing', 'bulwark']), STRUCT = new Set(['tang', 'buong', 'khac']);
  const cat = (q) => q.p.type[0], compat = (a, b) => cat(a) === cat(b) || (STRUCT.has(cat(a)) && STRUCT.has(cat(b)));
  const ovl = (a0, a1, b0, b1) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0)) / Math.max(1e-6, Math.min(a1 - a0, b1 - b0));
  const pick = (q, kinds, score, gids) => {
    let best = null, bs = 0.3;
    for (const o of P) {
      if (o === q || !kinds.includes(o.vk) || !o.closed || !SOLID.has(o.role) || !compat(q, o) || o.pts.length < 3) continue;
      if (o.p.grp && gids && !gids.has(o.p.grp)) continue;
      // khối chép ra (`solo`): đứng riêng, chỉ ghép với nét mang `grp` của chính nó
      if (o.p.solo || (q.p.solo && o.p.grp !== q.p.id)) continue;
      const sc = o.p.grp && gids && gids.has(o.p.grp) ? 99 : score(o) * (o.key === q.key ? 1.6 : cat(o) === cat(q) ? 1.2 : 1);
      if (sc > bs) { bs = sc; best = o; }
    }
    return best;
  };
  const solid = (q) => {
    used.add(q);
    const side = q.vk === 'side' ? q : pick(q, ['side'], (o) => ovl(q.bb[0], q.bb[2], o.bb[0], o.bb[2]));
    if (side) used.add(side);
    const top = q.vk === 'top' ? q : side ? pick(side, ['top'], (o) => ovl(side.bb[0], side.bb[2], o.bb[0], o.bb[2]), new Set([side.p.id])) : null;
    if (top) used.add(top);
    const gids = new Set([side, top].filter(Boolean).map((o) => o.p.id));
    const fsc = (o) => { const zs = side ? ovl(side.bb[1], side.bb[3], o.bb[1], o.bb[3]) : 1, yo = top ? ovl(top.bb[1], top.bb[3], o.bb[0], o.bb[2]) : 1; if (top && !yo && q.node.side) return 0; const ys = top ? yo || (q.node.side ? 0 : 0.5) : 1; return zs * Math.max(0.35, ys); };
    const fp = pick(side || top, ['front'], fsc, gids); if (fp) used.add(fp);
    const bp = pick(side || top, ['back'], fsc, gids); if (bp) used.add(bp);
    const grp = [side, top, fp, bp].filter(Boolean), ids = grp.map((o) => o.p.id); for (const id of ids) links[id] = ids;
    const info = (side ? 'mạn' : '') + (top ? (side ? ' + ' : '') + 'boong' : '') + (fp ? ' + mũi' : '') + (bp ? ' + lái' : ''); for (const id of ids) src[id] = info + (!top && !fp && !bp ? ' — bề rộng mặc định' : '');
    const ref = side || top; if (!ref) return;
    const centered = !q.node.side && q.role !== 'wing';
    // hình nhìn từ mũi / lái (y, z): chi tiết giữa tàu vẽ một nửa vẫn đủ (lấy đối xứng); có cả hai thì lấy phần giao
    const Fof = (o) => { const r = o.pts.map((p) => [p[0], p[1]]); let F = [[[...r, r[0]]]]; if (centered && halfDrawn(o.bb[0], o.bb[2])) { const m = r.map((p) => [-p[0], p[1]]); try { F = pc.union(F, [[[...m, m[0]]]]); } catch (e) { /* đa giác lỗi: dùng nguyên bản */ } } return F; };
    let F = fp ? Fof(fp) : null; if (bp) { const Fb = Fof(bp); try { F = F ? pc.intersection(F, Fb) : Fb; } catch (e) { F = F || Fb; } }
    let fz = null; if (F) { let a = Infinity, b = -Infinity; for (const poly of F) for (const p of poly[0]) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); } fz = a < b ? [a, b] : null; if (!fz) F = null; }
    const mirY = centered && top && halfDrawn(top.bb[1], top.bb[3]);
    const curvy = [side, top].some((o) => o && (o.p.curve || o.p.fillet > 0));
    // khối theo góc 3D: luôn suy các vòng góc (điểm nắm trên 3D); khối người dùng đã kéo góc (c3) thì dựng theo c3
    let autoC = null;
    if (q.role === 'block' || q.role === 'wing') {
      const cx = (ref.bb[0] + ref.bb[2]) / 2, lv = q.node.level ? (q.node.level - 1) * 2.6 : 0, hg = (q.p.num && q.p.num.h > 0 && q.p.num.h) || q.node.defH || 2.6;
      const sIn = side ? { pts: side.p.curve || side.p.fillet > 0 ? simplifyPts(side.pts, 0.05, true) : side.raw } : null;
      autoC = deriveCorners({ side: sIn, top: top ? { pts: top.raw, mirror: mirY } : null, front: F ? F.map((poly) => poly[0].slice(0, -1)) : null, zDef: [deckZ(cx) + lv, deckZ(cx) + lv + hg], yDef: defY(q, cx) });
      if (autoC) { autoC.curve = !!(top && top.p.curve); autoC.fillet = top && top.p.fillet > 0 ? top.p.fillet : 0; autoC.sharp = top && !mirY && top.p.sharp ? top.p.sharp.slice() : []; }
      const c3o = grp.find((o) => o.p.c3 && o.p.c3.rings && o.p.c3.rings.length >= 2 && o.p.c3.rings[0].length >= 3);
      if (c3o) {
        const c3 = c3o.p.c3, R = c3Rings(c3, ship), D = smoothRings(R, { curve: c3.curve, fillet: c3.fillet, sharp: c3.sharp }).map((r) => r.map((p) => p.slice()));
        // đáy khối sát boong (vẽ hơi cao hơn boong) hạ ngập vào thân như cách dựng giao hình chiếu
        if (q.role === 'block') for (const p of D[0]) { const dz = deckZ(p[0]); if (p[2] > dz - 0.05 && p[2] < dz + 0.45) p[2] = dz - 0.15; }
        let x0c = Infinity, x1c = -Infinity, z1c = -Infinity, zlc = Infinity, ymc = 0; for (const r of D) for (const p of r) { x0c = Math.min(x0c, p[0]); x1c = Math.max(x1c, p[0]); z1c = Math.max(z1c, p[2]); zlc = Math.min(zlc, p[2]); ymc = Math.max(ymc, Math.abs(p[1])); }
        const wv = grp.map((o) => o.p.win).find((v) => v !== undefined), winOn = wv !== undefined ? !!wv : !!q.node.bridge, acc = accFor(q.node, grp), bh = z1c - zlc;
        if (winOn && bh >= 1.4) acc.wb = [z1c - Math.min(1.55, 0.62 * bh), z1c - Math.min(0.45, 0.18 * bh)];
        let res = null; mark(ids, () => { res = buildCornerSolid(acc, D); }); acc.wb = null;
        const xs = []; const stp = Math.max(0.25, (x1c - x0c) / 40); for (let x = x0c + 0.005; x < x1c; x += stp) xs.push(x); xs.push(x1c - 0.005);
        for (const r of R) for (const p of r) for (const e of [-0.006, 0.006]) if (p[0] + e > x0c && p[0] + e < x1c) xs.push(p[0] + e);
        // khối nhiều góc sát nhau: bỏ bớt lát cắt gần trùng (lát cắt chỉ dùng cho lan can nóc, hình tự sinh, điểm nắm)
        const xa0 = [...new Set(xs.map((v) => +v.toFixed(4)))].sort((a, b) => a - b), gap = xa0.length > 140 ? (x1c - x0c) / 140 : 0, xk = []; xa0.forEach((v, i) => { if (!xk.length || i === xa0.length - 1 || v - xk[xk.length - 1] >= gap) xk.push(v); });
        const slices = sliceTris(res ? res.T : [], xk);
        for (const id of ids) src[id] = (src[id] || '') + ' — đã chỉnh góc trên 3D';
        blocks.push({ q, x0: x0c, x1: x1c, z1: z1c, ym: ymc, bridge: !!q.node.bridge });
        solids.push({ ids, gid: ref.p.id, type: ref.p.type.slice(), cat: cat(ref), role: q.role, slices, corners: R, cornerOpts: { curve: !!c3.curve, fillet: c3.fillet || 0, sharp: (c3.sharp || []).slice() }, c3: c3o.p.id, sym: !!c3.sym, has: { side: !!side, top: !!top, front: !!fp, back: !!bp }, x0: x0c, x1: x1c, z0: zlc, z1: z1c });
        return;
      }
    }
    const bb = ref.bb, xs = new Set(), stp = Math.max(curvy ? 0.18 : 0.25, (bb[2] - bb[0]) / (curvy ? 64 : 40));
    for (let x = bb[0] + 0.005; x < bb[2]; x += stp) xs.add(+x.toFixed(4));
    for (const o of [side, top]) if (o) for (const p of o.raw.length < o.pts.length ? o.raw : o.pts) for (const e of [-0.006, 0.006]) if (p[0] + e > bb[0] && p[0] + e < bb[2]) xs.add(+(p[0] + e).toFixed(4));
    xs.add(+(bb[2] - 0.005).toFixed(4));
    const lev = q.node.level ? (q.node.level - 1) * 2.6 : 0, hgt = (q.p.num && q.p.num.h > 0 && q.p.num.h) || q.node.defH || 2.6;
    const slices = []; let x0 = Infinity, x1 = -Infinity, z1 = -Infinity, zlo = Infinity, ym = 0;
    for (const x of [...xs].sort((a, b) => a - b)) {
      let Z = side ? spans(side.pts, x) : F ? [fz.slice()] : [[deckZ(x) + lev, deckZ(x) + lev + hgt]];
      Z = Z.filter((z) => z[1] - z[0] > 0.02); if (!Z.length) continue;
      let Y = top ? spans(top.pts, x) : null; if (top && !Y.length) continue;
      if (Y && mirY) Y = merge([...Y, ...Y.map((y) => [-y[1], -y[0]])]);
      if (q.role === 'bulwark') { const hb = hbAt(x); for (const z of Z) for (const sg of [-1, 1]) slices.push({ x, rings: [[[sg > 0 ? hb - 0.08 : -hb, z[0]], [sg > 0 ? hb : -hb + 0.08, z[0]], [sg > 0 ? hb : -hb + 0.08, z[1]], [sg > 0 ? hb - 0.08 : -hb, z[1]]]] }); continue; }
      if (!Y) Y = F ? [[-1e3, 1e3]] : [defY(q, x)];
      let rings = [];
      for (const y of Y) for (const z of Z) rings.push([[y[0], z[0]], [y[1], z[0]], [y[1], z[1]], [y[0], z[1]]]);
      if (F) { try { const R = rings.map((r) => [[...r, r[0]]]), I = pc.intersection(F, ...R.map((r) => [r])); rings = I.map((poly) => poly[0].slice(0, -1)); } catch (e) { /* giữ hình chữ nhật */ } }
      rings = rings.filter((r) => r.length >= 3 && Math.abs(sArea(r)) > 1e-4); if (!rings.length) continue;
      // đáy khối sát boong (vẽ hơi cao hơn boong) thì hạ xuống ngập vào thân để không hở khe
      if (q.role === 'block') { const dz = deckZ(x); let zm = Infinity; for (const r of rings) for (const p of r) zm = Math.min(zm, p[1]); if (zm > dz - 0.05 && zm < dz + 0.45) for (const r of rings) for (const p of r) if (p[1] <= zm + 1e-6) p[1] = dz - 0.15; }
      slices.push({ x, rings });
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); for (const r of rings) for (const p of r) { z1 = Math.max(z1, p[1]); zlo = Math.min(zlo, p[1]); ym = Math.max(ym, Math.abs(p[0])); }
    }
    if (q.role === 'bulwark') { const sl = (sg) => slices.filter((s) => (s.rings[0][0][0] > 0) === (sg > 0)); const ba = colOfGrp(grp) ? accFor(q.node, grp) : accs.hull; mark(ids, () => { loftRings(ba, sl(1)); loftRings(ba, sl(-1)); }); return; }
    // cửa kính: buồng lái chính mặc định có; chi tiết nào cũng bật / tắt được
    const wv = grp.map((o) => o.p.win).find((v) => v !== undefined), winOn = wv !== undefined ? !!wv : !!q.node.bridge, acc = accFor(q.node, grp), bh = z1 - zlo;
    if (winOn && bh >= 1.4) acc.wb = [z1 - Math.min(1.55, 0.62 * bh), z1 - Math.min(0.45, 0.18 * bh)];
    mark(ids, () => loftRings(acc, slices)); acc.wb = null;
    if (slices.length) { blocks.push({ q, x0, x1, z1, ym, bridge: !!q.node.bridge }); solids.push({ ids, gid: ref.p.id, type: ref.p.type.slice(), cat: cat(ref), role: q.role, slices, corners: autoC ? autoC.rings : null, cornerOpts: autoC ? { curve: autoC.curve, fillet: autoC.fillet, sharp: autoC.sharp } : null, sym: autoC ? autoC.sym : false, c3: null, has: { side: !!side, top: !!top, front: !!fp, back: !!bp }, x0, x1, z0: zlo, z1 }); }
  };
  for (const q of P) {
    if (used.has(q)) continue; const n = q.node;
    switch (q.role) {
      case 'block': case 'wing': case 'bulwark': if (q.vk === 'side') solid(q); break;
      case 'light': {
        const c = q.pts[0]; if (q.vk === 'side') { const s = n.side || 0; lights.push({ key: n.key, x: c[0], y: s ? s * (hbAt(c[0]) + 0.1) : 0, z: c[1] }); }
        else if (q.vk === 'top') { const l = lights.find((o) => o.key === n.key && !o.yTop); if (l) { l.y = c[1]; l.yTop = true; } }
        break;
      }
      case 'eye': { const c = q.pts[0]; if (q.vk === 'side') eye = Object.assign(eye || { y: 0 }, { x: c[0], z: c[1] }); else if (q.vk === 'top') eye = Object.assign(eye || { x: c[0], z: deckZ(c[0]) + 6 }, { y: c[1] }); break; }
      default: if (!q.role.startsWith('hull')) mark([q.p.id], () => prim(q)); break;
    }
  }
  // quả neo: khối riêng có gốc ở chỗ nối xích (cảnh 3D cho rơi theo xích, thu về đúng chỗ cũ); miệng lỗ neo ở lại trên vỏ
  function anchorFit(f) {
    const acc = new Acc(0x3a3f44, true, 'anchor'), aa = { metal: acc, super: acc, dark: acc, white: acc, orange: acc, hull: acc, deck: acc, hawse: accs.metal };
    const I = buildFit(f, aa, movers); if (!I) return null;
    anchs.push({ id: f.id, acc, pivot: I.attach, side: Math.abs(I.attach[1]) < 0.3 ? 0 : Math.sign(I.attach[1]), bow: I.attach[0] >= 0 });
    return I;
  }
  // chi tiết vẽ theo hình mạn dạng cũ (radar, pháo, bè, neo, tời, xuồng): dựng bằng hình của thư viện chi tiết
  function prim(q) {
    const n = q.node, num = q.p.num || {}, id = q.p.id, cx = (q.bb[0] + q.bb[2]) / 2, len = q.bb[2] - q.bb[0], ht = q.bb[3] - q.bb[1];
    const F = (o) => buildFit(Object.assign({ id, rot: 0, col: q.p.col }, o), faccs, movers), W = /^#[0-9a-f]{6}$/i.test(q.p.col || '') ? hexA(q.p.col, false) : null;
    switch (q.role) {
      case 'mast': {
        if (q.vk !== 'side') break; const thin = !!n.thin;
        if (!q.closed || q.pts.length < 3) { const pts = q.pts.slice().sort((a, b) => a[1] - b[1]), r0 = num.w > 0 ? num.w / 2 : thin ? 0.08 : 0.22; tubeV((W || accs.white), pts.map((p, i) => ({ x: p[0], y: 0, z: p[1], r: r0 * (1 - 0.45 * i / Math.max(1, pts.length - 1)) })), 12); break; }
        const rings = []; for (let k = 0; k <= 10; k++) { const z = q.bb[1] + (q.bb[3] - q.bb[1]) * clamp(k / 10, 0.01, 0.99), r = atV(q.pts, z); if (r) rings.push({ x: (r[0] + r[1]) / 2, y: 0, z, r: Math.max(0.05, Math.min(thin ? 0.1 : 2, (r[1] - r[0]) / 2)) }); }
        if (rings.length >= 2) { rings[0].z = q.bb[1]; rings[rings.length - 1].z = q.bb[3]; tubeV((W || accs.white), rings, 12); } break;
      }
      case 'yard': { if (q.vk !== 'side') break; const z = (q.bb[1] + q.bb[3]) / 2, top = match(q, 'top'), w = num.w > 0 ? num.w : top ? top.bb[3] - top.bb[1] : 0.45 * 2 * hbAt(cx); cyl((W || accs.white), [cx, -w / 2, z], [cx, w / 2, z], 0.06, 0.06, 8); break; }
      case 'radar': { if (q.vk !== 'side') break; const w = num.w > 0 ? num.w : clamp(len, 1.2, 4.5); F({ kind: 'radar', x: cx, y: 0, z: q.bb[1], l: w, w: 0.5, h: Math.max(0.6, ht - 0.15) }); break; }
      case 'gun': {
        if (q.vk !== 'side') break; const s = n.face === 'T' ? -1 : n.face === 'P' ? 1 : 0, rot = { mui: 0, lai: 180, T: -90, P: 90 }[n.face] || 0, l = Math.max(0.8, len);
        F({ kind: 'turret', x: cx, y: s * hbAt(cx) * 0.55, z: q.bb[1], rot, l, w: Math.min(l * 0.9, Math.max(0.8, 2 * hbAt(cx) * 0.7)), h: Math.max(0.6, ht * 0.9), n: 1, bl: num.l > 0 ? num.l : n.barrel }); break;
      }
      case 'boat': { if (q.vk !== 'side') break; const w = num.w > 0 ? num.w : len * 0.36; F({ kind: 'boat', x: cx, y: (n.side || 1) * Math.max(w / 2, hbAt(cx) - w / 2 - 0.25), z: q.bb[1], l: len, w, h: Math.max(0.5, ht) }); break; }
      case 'raft': { if (q.vk !== 'side') break; const r = ht / 2; F({ kind: 'raft', x: cx, y: (n.side || 1) * Math.max(r, hbAt(cx) - r - 0.2), z: q.bb[1], l: Math.max(0.6, len), w: ht, h: ht }); break; }
      case 'anchor': { if (q.vk !== 'side') break; const z = (q.bb[1] + q.bb[3]) / 2, s = n.side || 1; anchorFit({ id, kind: 'anchor', x: cx, y: s * H.yAt(clamp(cx, H.xa, H.xf), z, s), z, rot: s > 0 ? 0 : 180, l: Math.max(0.5, len), w: 0.5, h: Math.max(0.6, ht) }); break; }
      case 'winch': { if (q.vk !== 'side') break; F({ kind: 'windlass', x: cx, y: 0, z: q.bb[1], l: Math.max(0.5, len), w: num.w > 0 ? num.w : 1.4, h: Math.max(0.4, ht) }); break; }
      case 'cyl': { if (q.vk !== 'side') break; tubeV((W || accs.fsuper), [{ x: cx, y: 0, z: q.bb[1], r: len / 2 }, { x: cx, y: 0, z: q.bb[3], r: len / 2 }], 20); break; }
      case 'tube': { if (q.vk !== 'side') break; const r = ht / 2; cyl((W || accs.fsuper), [q.bb[0], 0, q.bb[1] + r], [q.bb[2], 0, q.bb[1] + r], r, r, 16); break; }
      default: break;
    }
  }

  // chi tiết chỉ vẽ ở mặt boong (không có hình mạn): dựng sau cùng; chỉ có ở hình mũi / lái thì báo
  for (const q of P) { if (used.has(q) || !SOLID.has(q.role) || !q.closed) continue; if (q.vk === 'top') solid(q); else if (q.vk === 'front' || q.vk === 'back') { used.add(q); src[q.p.id] = 'chưa dựng — cần thêm hình mạn hoặc mặt boong'; warn.push('Có chi tiết chỉ vẽ ở hình nhìn từ ' + (q.vk === 'back' ? 'lái' : 'mũi') + ' — vẽ thêm ở hình mạn hoặc mặt boong để app biết nằm ở đâu dọc tàu'); } }
  // chi tiết đặt sẵn từ thư viện
  for (const f of model.fits || []) { if (!FIT_KINDS[f.kind] || f.hide) continue; mark([f.id], () => { const I = f.kind === 'anchor' ? anchorFit(f) : buildFit(f, faccs, movers); if (I) fitInfo[f.id] = I; }); }
  // đèn hàng hải đặt từ thư viện thay đèn cùng loại vẽ ở cây chi tiết; đèn cột / đèn neo xếp từ mũi về lái (trước nhất = đèn cột trước / đèn neo trước)
  { const lib = [];
    for (const f of model.fits || []) if (!f.hide) for (const p of navPoints(f)) lib.push({ nav: p.nav, x: (+f.x || 0) + p.u, y: (+f.y || 0) + p.v, z: (+f.z || 0) + p.w, lib: f.id });
    const by = (n) => lib.filter((l) => l.nav === n).sort((a, b) => b.x - a.x), keyed = [];
    by('mast').slice(0, 2).forEach((l, i) => keyed.push(Object.assign(l, { key: i ? 'mast2' : 'mast1' })));
    by('anchor').slice(0, 2).forEach((l, i) => keyed.push(Object.assign(l, { key: i ? 'anchA' : 'anchF' })));
    for (const n of ['sideP', 'sideS', 'stern']) { const l = by(n)[0]; if (l) keyed.push(Object.assign(l, { key: n })); }
    for (const l of by('nuc')) keyed.push(Object.assign(l, { key: 'nuc' }));
    const ks = new Set(keyed.map((l) => l.key)); for (let i = lights.length - 1; i >= 0; i--) if (ks.has(lights[i].key)) lights.splice(i, 1);
    for (const l of keyed) { delete l.nav; lights.push(l); } }
  // lan can mép boong
  if (opts.rails !== false) {
    // một vòng lan can khép kín: mạn phải từ lái tới mũi, hai bên gặp nhau ở sống mũi, mạn trái về lái, ngang qua lái; 2 thanh (cao 1 m và 0,5 m)
    const st = Math.max(1.5, H.L / 40), wAt = (x, s) => H.hbs(x, s) * H.S(x, 1) - 0.06, x0 = H.xa + 0.5;
    const blunt = Math.min(wAt(H.xf - 0.3, 1), wAt(H.xf - 0.3, -1)) > 0.6; // mũi bằng (tàu đổ bộ…)
    let xb = H.xf - (blunt ? 0.3 : 0.15); if (!blunt) while (xb > x0 + 2 && Math.min(wAt(xb, 1), wAt(xb, -1)) < 0.12) xb -= 0.05;
    const tipX = Math.min(H.xf - 0.12, xb + Math.min(0.6, 0.3 + Math.max(wAt(xb, 1), wAt(xb, -1)))), xsR = [];
    for (let x = x0; x < xb - 0.01;) { xsR.push(x); x += x > xb - H.L * 0.12 ? Math.min(st / 2, 0.5) : st / 2; } xsR.push(xb);
    const side = (s) => xsR.map((x) => [x, s * Math.max(0.05, wAt(x, s))]), openBow = blunt && opts.bowRail === false;
    // mũi nhọn: hai mạn gặp nhau ở sống mũi; mũi bằng: nối thẳng ngang; có cầu dẫn mũi: để hở (đi từ mũi mạn trái về lái rồi lên mũi mạn phải)
    const path = openBow ? [...side(-1).reverse(), ...side(1)] : [...side(1), ...(blunt ? [] : [[tipX, 0]]), ...side(-1).reverse()];
    if (!openBow && wAt(x0, 1) + wAt(x0, -1) > 1) path.push(path[0]); // khép ngang qua lái
    const zA = (q, k) => [q[0], q[1], deckZ(Math.min(H.xf - 0.05, q[0])) + k];
    for (let i = 0; i + 1 < path.length; i++) for (const k of [1, 0.5]) cyl(accs.white, zA(path[i], k), zA(path[i + 1], k), k === 1 ? 0.028 : 0.02, k === 1 ? 0.028 : 0.02, 4);
    let acc = 0; for (let i = 0; i < path.length; i++) { if (i) acc += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (i === 0 || acc >= st * 0.98 || i === path.length - 1 || (path[i][1] === 0)) { const q = zA(path[i], 0), t = zA(path[i], 1); cyl(accs.white, q, t, 0.025, 0.025, 4); acc = 0; } }
    if (opts.roofRails !== false) roofRails(solids, accs.white);
  }
  // cửa mũi hai cánh (tàu đổ bộ): đường ghép cánh cửa vẽ nổi trên mặt vỏ — mép sau, mép dưới, mép trên, đường giữa ở sống mũi, bản lề
  if (opts.bowDoors) {
    const { x0, z0, z1 } = opts.bowDoors, D = accs.dark, r = 0.05, on = (x, z, s) => [x, s * (H.yAt(clamp(x, H.xa, H.xf), z, s) + 0.035), z];
    const stem = (z) => { let x = H.xf - 0.05; while (x > x0 && H.yAt(x, z, 1) < 0.12) x -= 0.05; return x; };
    for (const s of [-1, 1]) {
      const line = (pts) => { for (let i = 0; i + 1 < pts.length; i++) cyl(D, pts[i], pts[i + 1], r, r, 5); };
      const nz = 10, nx = 14, xe0 = stem(z0), xe1 = stem(z1);
      line(Array.from({ length: nz + 1 }, (_, i) => on(x0, z0 + (z1 - z0) * i / nz, s)));
      line(Array.from({ length: nx + 1 }, (_, i) => on(x0 + (xe0 - x0) * i / nx, z0, s)));
      line(Array.from({ length: nx + 1 }, (_, i) => on(x0 + (xe1 - x0) * i / nx, z1, s)));
      for (const zh of [z0 + (z1 - z0) * 0.25, z0 + (z1 - z0) * 0.75]) { const p = on(x0 + 0.15, zh, s); box(D, p[0], p[1], p[2], 0.5, 0.18, 0.4); }
    }
    { const pts = Array.from({ length: 11 }, (_, i) => { const z = z0 + (z1 - z0) * i / 10, x = stem(z); return [x + 0.05, 0, z]; }); for (let i = 0; i + 1 < pts.length; i++) cyl(D, pts[i], pts[i + 1], r, r, 5); }
  }
  // tự đặt những gì chưa có: mắt người điều động, đèn hàng hải tối thiểu
  const br = blocks.filter((b) => b.bridge)[0] || blocks.filter((b) => b.q.node.color === 'super').sort((a, b) => b.z1 - a.z1)[0];
  if (!eye) { eye = br ? { x: br.x1 - 1.2, y: 0, z: br.z1 - 1.0, auto: true } : { x: H.xa + H.L * 0.3, y: 0, z: deckZ(0) + 5, auto: true }; warn.push('Chưa đặt «Vị trí người điều động» — app tự đặt ở buồng lái'); }
  const has = (k) => lights.some((l) => l.key === k), mid = br ? (br.x0 + br.x1) / 2 : 0;
  const mast = P.filter((q) => q.role === 'mast' && q.vk === 'side').sort((a, b) => b.bb[3] - a.bb[3])[0];
  // cột dàn lưới cao hơn cột vẽ thì đèn cột / cờ theo cột dàn
  const lm = (model.fits || []).filter((f) => (f.kind === 'latmast' || f.kind === 'mast') && fitInfo[f.id]).map((f) => ({ f, I: fitInfo[f.id] })).sort((a, b) => b.I.top - a.I.top)[0];
  const lmTop = lm && (!mast || lm.I.top > mast.bb[3]) ? lm : null;
  if (!has('sideP')) lights.push({ key: 'sideP', x: br ? br.x1 - 1 : mid, y: -(hbAt(mid) + 0.1), z: br ? br.z1 - 1.2 : deckZ(mid) + 3, auto: true });
  if (!has('sideS')) lights.push({ key: 'sideS', x: br ? br.x1 - 1 : mid, y: hbAt(mid) + 0.1, z: br ? br.z1 - 1.2 : deckZ(mid) + 3, auto: true });
  if (!has('stern')) lights.push({ key: 'stern', x: H.xa + 0.3, y: 0, z: deckZ(H.xa) + 1.5, auto: true });
  if (!has('mast1')) { if (lmTop) lights.push({ key: 'mast1', x: lmTop.f.x, y: lmTop.f.y, z: lmTop.I.top + 0.3, auto: true }); else lights.push({ key: 'mast1', x: mast ? (mast.bb[0] + mast.bb[2]) / 2 : mid, y: 0, z: mast ? mast.bb[3] + 0.3 : (br ? br.z1 : deckZ(mid)) + 6, auto: true }); }
  if (!has('anchF')) lights.push({ key: 'anchF', x: H.xf - 1.5, y: 0, z: deckZ(H.xf - 1.5) + 4, auto: true });
  if (!has('anchA')) lights.push({ key: 'anchA', x: H.xa + 1, y: 0, z: deckZ(H.xa) + 3, auto: true });
  const nuc = lights.filter((l) => l.key === 'nuc'); if (nuc.length === 1) lights.push({ key: 'nuc', x: nuc[0].x, y: nuc[0].y, z: nuc[0].z - (H.L >= 20 ? 2 : 1) });
  // đèn mạn chỉ vẽ ở hình mạn (chưa có vị trí ngang) và đèn tự đặt: gắn vào vách thượng tầng / cánh gà ở đúng độ cao, không có thì sát mạn tàu
  const structY = (x, z, sg) => { let best = 0;
    for (const so of solids) { if (!so.slices || !so.slices.length || so.role === 'bulwark') continue; let sl = null, d = Infinity; for (const q of so.slices) { const dd = Math.abs(q.x - x); if (dd < d) { d = dd; sl = q; } }
      if (!sl || d > 1) continue;
      for (const r of sl.rings) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (a[1] === b[1] || (a[1] - z) * (b[1] - z) > 0) continue; const y = a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]); if (y * sg > best) best = y * sg; } }
    return best; };
  for (const l of lights) { if ((l.key !== 'sideP' && l.key !== 'sideS') || l.yTop || l.lib) continue; const sg = l.key === 'sideS' ? 1 : -1, sy = structY(l.x, l.z - 0.25, sg); if (sy > 0.3) l.y = sg * (sy + 0.14); }
  // chỗ đỡ cao nhất ngay dưới (x, y) không quá zl: boong, nóc / mặt khối, đỉnh chi tiết thư viện, đỉnh cột vẽ ở hình mạn
  const supportZ = (x, y, zl) => { let z = deckZ(x);
    for (const so of solids) { if (!so.slices || !so.slices.length) continue; let sl = null, d = Infinity; for (const q of so.slices) { const dd = Math.abs(q.x - x); if (dd < d) { d = dd; sl = q; } }
      if (!sl || d > 0.6) continue;
      for (const r of sl.rings) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if ((a[0] - y) * (b[0] - y) > 0 || a[0] === b[0]) continue; const zz = a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); if (zz <= zl + 0.05 && zz > z) z = zz; } }
    for (const I of Object.values(fitInfo)) { const b = I && I.bb; if (b && x >= b[0] - 0.15 && x <= b[3] + 0.15 && y >= b[1] - 0.15 && y <= b[4] + 0.15 && b[5] <= zl + 0.05 && b[5] > z) z = b[5]; }
    for (const q of P) if (q.role === 'mast' && q.vk === 'side' && Math.abs(y) < 0.6 && x >= q.bb[0] - 0.3 && x <= q.bb[2] + 0.3 && q.bb[3] <= zl + 0.05 && q.bb[3] > z) z = q.bb[3];
    return z; };
  // thân đèn (kính màu, vỏ che, tấm chắn đèn mạn) cho đèn không đặt từ thư viện; đèn lái / neo / đỏ có cột mảnh từ boong lên
  // thân đèn để riêng (khối `nav`): kính sáng màu, không lẫn với chi tiết khác khi đo / chọn
  const nacc = { dark: new Acc(0x1d1f21, true, 'nav'), white: new Acc(0xf3efe2, true, 'nav'), red: new Acc(0xd2261c, true, 'nav'), green: new Acc(0x1fae55, true, 'nav') };
  Object.assign(nacc, { super: nacc.dark, metal: nacc.dark, yellow: nacc.white, black: nacc.dark });
  const LK = { mast1: 'navmast', mast2: 'navmast', sideP: 'navport', sideS: 'navstbd', stern: 'navstern', anchF: 'navanchor', anchA: 'navanchor', nuc: 'navanchor' };
  for (const l of lights) {
    if (l.lib || !LK[l.key]) continue; const kind = LK[l.key], d = fitDefaults(kind, 60), zb = l.z - d.h * (FIT_KINDS[kind].lz || 0.5);
    buildFit(Object.assign(d, { id: 'nav_' + l.key, x: l.x, y: l.y, z: zb, col: l.key === 'nuc' ? 'red' : undefined }), nacc, movers);
    if (l.key === 'sideP' || l.key === 'sideS') continue;
    const zs = supportZ(l.x, l.y, zb); if (zb - zs > 0.08) cyl(nacc.dark, [l.x, l.y, zs - 0.05], [l.x, l.y, zb + 0.02], 0.04, 0.04, 6); // cột đèn mảnh từ chỗ đỡ lên
  }
  // kiểm tra vị trí đèn theo COLREG (hiện ở thông tin mô hình của bàn vẽ)
  for (const v of checkLights(lights, { xa: H.xa, xf: H.xf, deckZ, hb: hbAt }, { L: H.L, B: +ship.B || 2 * hbAt(0) })) warn.push('Đèn (COLREG): ' + v.msg);
  // chỗ treo cờ: xà cao nhất trên cột cao nhất; cột không có xà thì treo sát đỉnh cột
  let flag;
  if (lmTop) flag = { x: lmTop.f.x, z: lmTop.I.yard.z - 0.05, span: Math.max(0.4, lmTop.I.yard.span * 0.85) };
  else if (mast) {
    const zt = mast.bb[3]; let xt = (mast.bb[0] + mast.bb[2]) / 2;
    if (!mast.closed || mast.pts.length < 3) xt = mast.pts.reduce((a, p) => (p[1] > a[1] ? p : a))[0];
    else { const r = atV(mast.pts, zt - Math.min(0.3, (zt - mast.bb[1]) * 0.05)); if (r) xt = (r[0] + r[1]) / 2; }
    const yd = P.filter((q) => q.role === 'yard' && q.vk === 'side' && q.bb[2] >= mast.bb[0] - 1.5 && q.bb[0] <= mast.bb[2] + 1.5 && (q.bb[1] + q.bb[3]) / 2 > mast.bb[1]).sort((a, b) => b.bb[3] - a.bb[3])[0];
    if (yd) { const nm = yd.p.num || {}, top = match(yd, 'top'), w = nm.w > 0 ? nm.w : top ? top.bb[3] - top.bb[1] : 0.45 * 2 * hbAt(xt); flag = { x: xt, z: (yd.bb[1] + yd.bb[3]) / 2 - 0.05, span: Math.max(0.4, w / 2 * 0.85) }; }
    else flag = { x: xt, z: zt - 0.5, span: 0.45 };
  } else { const m1 = lights.find((l) => l.key === 'mast1'); flag = { x: m1.x, z: m1.z - 1, span: 0.45, auto: true }; }
  for (const a of Object.values(accs)) if (a.idx.length) items.push(a);
  for (const a of new Set(Object.values(nacc))) if (a.idx.length) items.push(a);
  const ranges = {}; for (const r of rng) { const it = items.indexOf(r.acc); for (const id of r.ids) (ranges[id] || (ranges[id] = [])).push({ it, t0: r.t0, t1: r.t1 }); }
  // phần quay (radar): mỗi cái một khối riêng có tâm quay
  for (const m of movers) { if (!m.acc.idx.length) continue; m.acc.pivot = m.pivot; m.acc.spin = m.rpm; if (m.steer) m.acc.steer = true; items.push(m.acc); (ranges[m.id] || (ranges[m.id] = [])).push({ it: items.length - 1, t0: 0, t1: m.acc.idx.length / 3 }); }
  for (const a of anchs) { if (!a.acc.idx.length) continue; a.acc.pivot = a.pivot; a.acc.anchor = { side: a.side, bow: a.bow }; items.push(a.acc); (ranges[a.id] || (ranges[a.id] = [])).push({ it: items.length - 1, t0: 0, t1: a.acc.idx.length / 3 }); }
  const marks = hullMarks(H, opts.marks), hx = [0, 1]; for (const b of marks.bands) { hx.push(items.length); items.push(b); }
  for (const q of P) if (q.role.startsWith('hull')) ranges[q.p.id] = hx.map((it) => ({ it, t0: 0, t1: items[it].idx.length / 3 }));
  const fitBB = {}; for (const [id, I] of Object.entries(fitInfo)) fitBB[id] = I.bb;
  return { items, lights, eye, flag, links, src, ranges, solids, auto: autoViews(solids), fitBB, colors: sh, roofDeck: opts.roofDeck !== false, decals: [...hullDecals(H, opts.hullNo), ...marks.decals], hullNoCol: opts.hullNoCol || (((sh.hull >> 16 & 255) * 0.3 + (sh.hull >> 8 & 255) * 0.59 + (sh.hull & 255) * 0.11) > 150 ? 'k' : 'w'), bridge: br ? { xf: br.x1, hb: br.ym, z1: br.z1 } : null, hull: H, areas: areas(items, ship.T), warn: [...new Set(warn)], dims: { L: H.L, B: 2 * Math.max(...Array.from({ length: 41 }, (_, i) => H.hb(H.xa + H.L * i / 40))), xa: H.xa, xf: H.xf, fb: deckZ(0) - ship.T, T: ship.T } };
}

// ---------- hình chiếu tự sinh từ khối đã dựng ----------
// nhìn từ mũi / lái (y, z): hợp các mặt cắt; mặt boong (x, y) / hình mạn (x, z): biên theo từng lát
export function silYZ(slices) {
  const seen = new Set(), polys = [];
  for (const s of slices) for (const r of s.rings) { const k = r.map((p) => Math.round(p[0] * 50) + ',' + Math.round(p[1] * 50)).join(';'); if (seen.has(k)) continue; seen.add(k); polys.push([[...r.map((p) => [p[0], p[1]]), [r[0][0], r[0][1]]]]); }
  if (!polys.length) return [];
  let U; try { U = pc.union(...polys); } catch (e) { return []; }
  return U.map((poly) => simplifyPts(poly[0].slice(0, -1), 0.02, true)).filter((r) => r.length >= 3);
}
function silAlong(slices, ax) {
  const lo = [], hi = [];
  for (const s of slices) { let a = Infinity, b = -Infinity; for (const r of s.rings) for (const p of r) { a = Math.min(a, p[ax]); b = Math.max(b, p[ax]); } if (a < b) { lo.push([s.x, a]); hi.push([s.x, b]); } }
  if (lo.length < 2) return null;
  return simplifyPts([...hi, ...lo.reverse()], 0.02, true);
}
export function autoViews(solids) {
  const out = [];
  for (const s of solids) {
    if (s.role === 'bulwark') continue; const base = { gid: s.gid, ids: s.ids, type: s.type };
    if (!s.has.front || !s.has.back) for (const poly of silYZ(s.slices)) out.push({ ...base, view: 'fb', need: { front: !s.has.front, back: !s.has.back }, poly });
    if (!s.has.top) { const p = silAlong(s.slices, 0); if (p) out.push({ ...base, view: 'top', poly: p }); }
    if (!s.has.side) { const p = silAlong(s.slices, 1); if (p) out.push({ ...base, view: 'side', poly: p }); }
  }
  return out;
}
// lan can quanh nóc các tầng (thượng tầng, buồng lái): bỏ đoạn nằm dưới tầng trên đặt lên nóc đó
function roofRails(solids, acc) {
  const roofs = solids.filter((s) => (s.cat === 'tang' || s.cat === 'buong') && (s.role === 'block' || s.role === 'wing') && s.x1 - s.x0 >= 1.5);
  const ext = (s, x) => { let best = null, bd = Infinity; for (const sl of s.slices) { const d = Math.abs(sl.x - x); if (d < bd) { bd = d; best = sl; } } if (!best || x < s.x0 - 0.05 || x > s.x1 + 0.05) return null; let a = Infinity, b = -Infinity, zt = -Infinity; for (const r of best.rings) for (const p of r) zt = Math.max(zt, p[1]); for (const r of best.rings) { const q = atV(r, zt - 0.03); if (q) { a = Math.min(a, q[0]); b = Math.max(b, q[1]); } } return a < b ? { a, b, zt } : null; };
  const covered = (s, x, y, z) => roofs.some((t) => t !== s && t.z0 > z - 0.4 && t.z0 < z + 0.6 && t.z1 > z + 0.1 && (() => { const e = ext(t, x); if (!e) return false; let a = Infinity, b = -Infinity; const sl = t.slices.reduce((m, q) => (Math.abs(q.x - x) < Math.abs(m.x - x) ? q : m)); for (const r of sl.rings) for (const p of r) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); } return y > a - 0.1 && y < b + 0.1; })());
  for (const s of roofs) {
    const up = [], dn = [];
    for (const sl of s.slices) { const e = ext(s, sl.x); if (!e || e.b - e.a < 1.2) continue; up.push([sl.x, e.b - 0.08, e.zt]); dn.push([sl.x, e.a + 0.08, e.zt]); }
    if (up.length < 2) continue;
    up[0][0] += 0.08; dn[0][0] += 0.08; up[up.length - 1][0] -= 0.08; dn[dn.length - 1][0] -= 0.08;
    const ring = [...up, ...dn.reverse()], per = []; let L = 0; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; per.push(L); L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
    const n = Math.max(4, Math.round(L / 1.4)), posts = [];
    for (let k = 0; k < n; k++) { const t = L * k / n; let i = 0; while (i + 1 < ring.length && per[i + 1] <= t) i++; const a = ring[i], b = ring[(i + 1) % ring.length], sl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, f = (t - per[i]) / sl; const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; posts.push({ p, ok: !covered(s, p[0], p[1], p[2]) }); }
    for (let k = 0; k < posts.length; k++) { const A = posts[k], Bq = posts[(k + 1) % posts.length]; if (A.ok) cyl(acc, A.p, [A.p[0], A.p[1], A.p[2] + 1], 0.025, 0.025, 4); if (A.ok && Bq.ok) cyl(acc, [A.p[0], A.p[1], A.p[2] + 1], [Bq.p[0], Bq.p[1], Bq.p[2] + 1], 0.025, 0.025, 4); }
  }
}

// diện tích hứng gió (phần trên đường nước): chiếu các tam giác lên mặt mạn (x, z) và mặt trước (y, z), đếm ô lưới
export function areas(items, T) {
  const cell = 0.2, side = new Map(), front = new Map(); let zTop = T;
  const ras = (map, a, b, c) => {
    const x0 = Math.floor(Math.min(a[0], b[0], c[0]) / cell), x1 = Math.ceil(Math.max(a[0], b[0], c[0]) / cell), z0 = Math.floor(Math.max(T, Math.min(a[1], b[1], c[1])) / cell), z1 = Math.ceil(Math.max(a[1], b[1], c[1]) / cell);
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(den) < 1e-12) return;
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const px = (i + 0.5) * cell, pz = (j + 0.5) * cell; if (pz < T) continue;
      const l1 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (pz - c[1])) / den, l2 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (pz - c[1])) / den;
      if (l1 >= -1e-9 && l2 >= -1e-9 && l1 + l2 <= 1 + 1e-9) map.set(i * 100003 + j, i);
    }
  };
  for (const it of items) { const p = it.pos, I = it.idx; for (let t = 0; t < I.length; t += 3) { const v = [I[t], I[t + 1], I[t + 2]].map((k) => [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]); zTop = Math.max(zTop, v[0][2], v[1][2], v[2][2]); ras(side, [v[0][0], v[0][2]], [v[1][0], v[1][2]], [v[2][0], v[2][2]]); ras(front, [v[0][1], v[0][2]], [v[1][1], v[1][2]], [v[2][1], v[2][2]]); } }
  let sx = 0; for (const i of side.values()) sx += (i + 0.5) * cell;
  return { AL: side.size * cell * cell, AF: front.size * cell * cell, xc: side.size ? sx / side.size : 0, air: zTop - T };
}
// cho kiểm thử: các khối cơ bản
export const _prim = { Acc, loft, tubeV, cyl, box, ellipsoid };
export { inPoly };
