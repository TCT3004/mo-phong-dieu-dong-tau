// Khối theo GÓC 3D (thượng tầng, buồng lái, khối khác, cánh gà): khối = các vòng góc chồng từ dưới lên, vòng nào cũng n góc,
// góc thứ j của các vòng nối với nhau thành mặt bên (hộp: 2 vòng × 4 góc = 8 điểm; lục giác: 2 × 6 = 12 điểm).
// - deriveCorners: suy các vòng góc từ mặt boong (các góc theo chiều dài / bề rộng), hình mạn (khoảng dọc theo từng độ cao)
//   và hình mũi / lái (khoảng ngang theo từng độ cao); hình mạn / mũi có chỗ gãy thì thêm vòng ở độ cao đó, chỗ bậc thì 2 vòng cùng độ cao
// - người dùng kéo góc trên 3D → khối lưu `c3` (mét, kèm kích thước tàu lúc lưu) trên một nét của khối; dựng theo c3 thay cho giao 3 hình chiếu
// - hai góc trùng nhau (A kéo dính vào B) → mặt bên thành tam giác AA1B1, mặt trên bớt một góc; tam giác suy biến bị bỏ
// - mặt bên 4 góc không phẳng thì chia 2 tam giác theo đường chéo ngắn; nét cong / bo góc của mặt boong áp lên từng vòng (số điểm như nhau)
// Thuần JS: dùng trong model.js (dựng) và ui_shipdraw.js (điểm nắm, kéo, đường bao trên bàn vẽ)
import earcut from 'earcut';
import pc from 'polygon-clipping';

const EPS = 1e-9;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// khoảng [min, max] theo trục ngang của đa giác (h, v) cắt bởi đường v = const (mọi giao điểm)
function hspan(polys, v) {
  let a = Infinity, b = -Infinity;
  for (const P of polys) for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; if ((p[1] <= v) !== (q[1] <= v)) { const h = p[0] + (q[0] - p[0]) * (v - p[1]) / (q[1] - p[1]); a = Math.min(a, h); b = Math.max(b, h); } }
  return a <= b ? [a, b] : null;
}
const rng = (pts, i) => { let a = Infinity, b = -Infinity; for (const p of pts) { a = Math.min(a, p[i]); b = Math.max(b, p[i]); } return [a, b]; };
const area2 = (r) => { let s = 0; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };

// side: { pts: [[x, z]…] } | null; top: { pts: [[x, y]…], mirror } | null (mirror: nét một nửa → lấy đối xứng);
// front: [[[y, z]…]…] | null (đã đối xứng / giao mũi–lái); zDef: [z0, z1] khi thiếu hình mạn + mũi; yDef: [y0, y1] khi thiếu mặt boong + mũi
// → { rings: [[[x, y, z]…]…] (dưới → trên), sym }
export function deriveCorners({ side, top, front, zDef, yDef }) {
  // các góc theo mặt boong (thứ tự vòng quanh, ngược chiều kim đồng hồ nhìn từ trên)
  let plan = null;
  if (top && top.pts.length >= 3) {
    plan = top.pts.map((p) => [p[0], p[1]]);
    if (top.mirror) { const m = plan.map((p) => [p[0], -p[1]]); try { const u = pc.union([[[...plan, plan[0]]]], [[[...m, m[0]]]]); if (u.length) plan = u.sort((A, B) => Math.abs(area2(B[0])) - Math.abs(area2(A[0])))[0][0].slice(0, -1); } catch (e) { /* giữ nửa */ } }
    // bỏ điểm trùng liền nhau
    plan = plan.filter((p, i) => { const q = plan[(i + plan.length - 1) % plan.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
    if (area2(plan) < 0) plan.reverse();
  }
  const sp = side && side.pts.length >= 3 ? [side.pts] : null, fp = front && front.length ? front : null;
  const xr0 = sp ? rng(sp[0], 0) : plan ? rng(plan, 0) : null; if (!xr0) return null;
  const yr0 = plan ? rng(plan, 1) : fp ? rng(fp.flat(), 0) : yDef;
  if (!plan) plan = [[xr0[0], yr0[0]], [xr0[1], yr0[0]], [xr0[1], yr0[1]], [xr0[0], yr0[1]]];
  const PX = rng(plan, 0), PY = rng(plan, 1);
  // các độ cao: đỉnh của hình mạn / hình mũi (chỗ gãy), không có thì theo mặc định
  const zr = sp ? rng(sp[0], 1) : fp ? rng(fp.flat(), 1) : zDef; if (!zr || zr[1] - zr[0] < 0.05) return null;
  let zs = [zr[0], zr[1]]; for (const P of [...(sp || []), ...(fp || [])]) for (const p of P) zs.push(p[1]);
  zs = [...new Set(zs.map((z) => Math.round(z * 100) / 100))].filter((z) => z >= zr[0] - 1e-6 && z <= zr[1] + 1e-6).sort((a, b) => a - b);
  zs = zs.filter((z, i) => i === 0 || z - zs[i - 1] > 0.04);
  const e = 0.004, xrAt = (z) => (sp ? hspan(sp, z) : PX), yrAt = (z) => (fp ? hspan(fp, z) : PY);
  const ring = (z, xr, yr) => plan.map(([x, y]) => [xr[0] + (x - PX[0]) / ((PX[1] - PX[0]) || 1) * (xr[1] - xr[0]), yr[0] + (y - PY[0]) / ((PY[1] - PY[0]) || 1) * (yr[1] - yr[0]), z]);
  const rings = [];
  for (let i = 0; i < zs.length; i++) {
    const z = zs[i], lo = i > 0 ? [xrAt(z - e), yrAt(z - e)] : null, hi = i < zs.length - 1 ? [xrAt(z + e), yrAt(z + e)] : null;
    const ok = (r) => r && r[0] && r[1];
    if (ok(lo) && ok(hi)) { const d = Math.max(Math.abs(lo[0][0] - hi[0][0]), Math.abs(lo[0][1] - hi[0][1]), Math.abs(lo[1][0] - hi[1][0]), Math.abs(lo[1][1] - hi[1][1])); if (d > 0.02) { rings.push(ring(z, ...lo)); rings.push(ring(z, ...hi)); } else rings.push(ring(z, ...hi)); }
    else if (ok(hi)) rings.push(ring(z, ...hi)); else if (ok(lo)) rings.push(ring(z, ...lo));
  }
  if (rings.length < 2) return null;
  return { rings, sym: isSym(rings) };
}
// đối xứng qua đường tâm: góc nào cũng có góc đối xứng (cả góc nằm trên đường tâm)
export function isSym(rings, tol = 0.02) {
  const all = rings.flat();
  return all.every((p) => all.some((q) => Math.abs(q[0] - p[0]) < tol && Math.abs(q[1] + p[1]) < tol && Math.abs(q[2] - p[2]) < tol));
}
// c3 lưu theo kích thước tàu lúc lưu: đổi L / B / D ở tab 1 thì co giãn theo
export function c3Rings(c3, ship) {
  const d = c3.dims || {}, kx = d.L ? ship.L / d.L : 1, ky = d.B ? ship.B / d.B : 1, kz = d.D && ship.D ? ship.D / d.D : 1;
  return c3.rings.map((r) => r.map((p) => [p[0] * kx, p[1] * ky, p[2] * kz]));
}
export function toC3(rings, ship, extra = {}) { return Object.assign({ v: 1, rings: rings.map((r) => r.map((p) => p.map((v) => Math.round(v * 1000) / 1000))), dims: { L: ship.L, B: ship.B, D: ship.D } }, extra); }

// ---------- làm mượt từng vòng với cùng số điểm (để vòng nào cũng nối được với nhau) ----------
function catmull(p0, p1, p2, p3, t) {
  const tj = (a, b, ti) => ti + Math.max(1e-4, Math.sqrt(len(sub(b, a))));
  const t0 = 0, t1 = tj(p0, p1, t0), t2 = tj(p1, p2, t1), t3 = tj(p2, p3, t2), u = t1 + (t2 - t1) * t;
  const L = (a, b, ta, tb) => lerp3(a, b, (u - ta) / ((tb - ta) || 1));
  const A1 = L(p0, p1, t0, t1), A2 = L(p1, p2, t1, t2), A3 = L(p2, p3, t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3);
  return L(B1, B2, t1, t2);
}
export function smoothRings(R, { curve, fillet, sharp } = {}) {
  if (!curve && !(fillet > 0)) return R;
  const n = R[0].length, S = new Set(sharp || []);
  if (curve) { const SEG = 8; return R.map((r) => { const out = []; for (let j = 0; j < n; j++) { const p1 = r[j], p2 = r[(j + 1) % n], p0 = S.has(j) ? p1 : r[(j + n - 1) % n], p3 = S.has((j + 1) % n) ? p2 : r[(j + 2) % n]; for (let k = 0; k < SEG; k++) out.push(k ? catmull(p0, p1, p2, p3, k / SEG) : p1.slice()); } return out; }); }
  const K = 6;
  return R.map((r) => { const out = []; for (let j = 0; j < n; j++) {
    const p = r[j], a = r[(j + n - 1) % n], b = r[(j + 1) % n], la = len(sub(a, p)), lb = len(sub(b, p));
    if (S.has(j) || la < 1e-6 || lb < 1e-6) { for (let k = 0; k < K; k++) out.push(p.slice()); continue; }
    const P1 = lerp3(p, a, Math.min(fillet, la * 0.45) / la), P2 = lerp3(p, b, Math.min(fillet, lb * 0.45) / lb);
    for (let k = 0; k < K; k++) { const s = k / (K - 1), q = lerp3(lerp3(P1, p, s), lerp3(p, P2, s), s); out.push(q); }
  } return out; });
}

// ---------- dựng mặt ----------
// acc: bộ gom của model.js (v, tri); tạo tam giác hướng ra ngoài (kiểm bằng thể tích có dấu sau phép đổi trục của mesh3: X = y, Y = z, Z = −x)
export function buildCornerSolid(acc, R) {
  const m = R.length, n = R[0].length, T = [];
  const add = (a, b, c) => { const ar = len(cross(sub(b, a), sub(c, a))); if (ar > 1e-7) T.push([a, b, c]); };
  for (let i = 0; i + 1 < m; i++) for (let j = 0; j < n; j++) {
    const a = R[i][j], b = R[i][(j + 1) % n], c = R[i + 1][(j + 1) % n], d = R[i + 1][j];
    if (len(sub(a, c)) <= len(sub(b, d))) { add(a, b, c); add(a, c, d); } else { add(a, b, d); add(b, c, d); }
  }
  // mặt đáy / mặt trên: cùng chiều với mặt bên theo cạnh chung — mặt trên theo thứ tự vòng, mặt đáy ngược lại
  for (const [r, top] of [[R[0], false], [R[m - 1], true]]) {
    // chiếu lên mặt phẳng có diện tích lớn nhất (pháp tuyến Newell)
    let nx = 0, ny = 0, nz = 0; for (let j = 0; j < n; j++) { const p = r[j], q = r[(j + 1) % n]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); }
    const ax = Math.abs(nx) > Math.abs(ny) && Math.abs(nx) > Math.abs(nz) ? 0 : Math.abs(ny) > Math.abs(nz) ? 1 : 2, uu = ax === 0 ? 1 : 0, vv = ax === 2 ? 1 : 2;
    const flat = []; for (const p of r) flat.push(p[uu], p[vv]); const tri = earcut(flat), sr = Math.sign(area2(r.map((p) => [p[uu], p[vv]])));
    for (let t = 0; t < tri.length; t += 3) { const A = r[tri[t]], B = r[tri[t + 1]], C = r[tri[t + 2]], st = Math.sign((B[uu] - A[uu]) * (C[vv] - A[vv]) - (B[vv] - A[vv]) * (C[uu] - A[uu])); if ((st === sr) === top) add(A, B, C); else add(A, C, B); }
  }
  // thể tích có dấu trong hệ three.js; âm thì lật mọi tam giác
  let V = 0; const W = (p) => [p[1], p[2], -p[0]];
  for (const [a, b, c] of T) { const A = W(a), B = W(b), C = W(c), cr = cross(B, C); V += (A[0] * cr[0] + A[1] * cr[1] + A[2] * cr[2]) / 6; }
  const flip = V < 0;
  for (const [a, b, c] of T) { const ia = acc.v(a[0], a[1], a[2]), ib = acc.v(b[0], b[1], b[2]), ic = acc.v(c[0], c[1], c[2]); if (flip) acc.tri(ia, ic, ib); else acc.tri(ia, ib, ic); }
  return { V: Math.abs(V), nt: T.length, T };
}
// lát cắt khối (tam giác T) bằng các mặt x = const → [{ x, rings: [[[y, z]…]…] }] như lát cắt của cách dựng giao hình chiếu
// (cho lan can nóc, hình chiếu tự sinh, điểm nắm cũ)
export function sliceTris(T, xs) {
  // quét theo x: chỉ xét các tam giác đang vắt qua x (khối nhiều góc có hàng nghìn tam giác)
  const out = [], Q = T.map((t) => ({ t, a: Math.min(t[0][0], t[1][0], t[2][0]), b: Math.max(t[0][0], t[1][0], t[2][0]) })).sort((p, q) => p.a - q.a); let act = [], qi = 0, last = -Infinity;
  for (const x of xs) {
    if (x < last) { act = []; qi = 0; } last = x; const seg = [];
    while (qi < Q.length && Q[qi].a < x) act.push(Q[qi++]); let w = 0; for (const q of act) if (q.b >= x) act[w++] = q; act.length = w;
    for (const { t } of act) {
      const pts = []; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if ((a[0] < x) !== (b[0] < x)) { const f = (x - a[0]) / (b[0] - a[0]); pts.push([a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]); } }
      if (pts.length === 2) seg.push(pts);
    }
    if (!seg.length) continue;
    // nối các đoạn thành vòng kín theo đầu mút trùng nhau
    const key = (p) => Math.round(p[0] * 1e4) + ',' + Math.round(p[1] * 1e4), map = new Map();
    seg.forEach((s, i) => { for (const e of [0, 1]) { const k = key(s[e]); if (!map.has(k)) map.set(k, []); map.get(k).push([i, e]); } });
    const used = new Uint8Array(seg.length), rings = [];
    for (let i = 0; i < seg.length; i++) {
      if (used[i]) continue; used[i] = 1; const r = [seg[i][0], seg[i][1]]; let cur = seg[i][1];
      for (let g = 0; g < seg.length; g++) { const nx = (map.get(key(cur)) || []).find(([j]) => !used[j]); if (!nx) break; used[nx[0]] = 1; cur = seg[nx[0]][1 - nx[1]]; if (key(cur) === key(r[0])) break; r.push(cur); }
      if (r.length >= 3 && Math.abs(area2(r)) > 1e-5) rings.push(r);
    }
    if (rings.length) out.push({ x, rings });
  }
  return out;
}

// ---------- tiện ích cho giao diện ----------
// các góc phân biệt (gộp góc trùng nhau ≤ tol): [{ p: [x, y, z], at: [[i, j]…] }]
export function cornerGroups(rings, tol = 1e-3) {
  const out = [];
  rings.forEach((r, i) => r.forEach((p, j) => { const g = out.find((q) => Math.abs(q.p[0] - p[0]) < tol && Math.abs(q.p[1] - p[1]) < tol && Math.abs(q.p[2] - p[2]) < tol); if (g) g.at.push([i, j]); else out.push({ p: p.slice(), at: [[i, j]] }); }));
  return out;
}
// góc đối xứng (x, −y, z) của một góc
export function mirrorOf(rings, i, j, tol = 0.02) {
  const p = rings[i][j]; let best = null, bd = tol;
  rings.forEach((r, a) => r.forEach((q, b) => { if (a === i && b === j) return; const d = Math.max(Math.abs(q[0] - p[0]), Math.abs(q[1] + p[1]), Math.abs(q[2] - p[2])); if (d < bd) { bd = d; best = [a, b]; } }));
  return best;
}
// thêm một cột góc (mọi vòng) tại tham số t của cạnh j → j+1; thêm một vòng giữa vòng i và i+1 tại tham số t
export function insertColumn(rings, j, t) { const n = rings[0].length; return rings.map((r) => { const q = r.slice(); q.splice(j + 1, 0, lerp3(r[j], r[(j + 1) % n], t)); return q; }); }
export function insertRing(rings, i, t) { const q = rings.slice(); q.splice(i + 1, 0, rings[i].map((p, j) => lerp3(p, rings[i + 1][j], t))); return q; }
export function deleteColumn(rings, j) { if (rings[0].length <= 3) return rings; return rings.map((r) => r.filter((_, k) => k !== j)); }
export function deleteRing(rings, i) { if (rings.length <= 2) return rings; return rings.filter((_, k) => k !== i); }
// khoảng cách từ điểm tới tam giác (điểm gần nhất trên tam giác)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function dTri(p, a, b, c) {
  const ab = sub(b, a), ac = sub(c, a), ap = sub(p, a), d1 = dot(ab, ap), d2 = dot(ac, ap); if (d1 <= 0 && d2 <= 0) return len(ap);
  const bp = sub(p, b), d3 = dot(ab, bp), d4 = dot(ac, bp); if (d3 >= 0 && d4 <= d3) return len(bp);
  const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return len(sub(p, lerp3(a, b, d1 / (d1 - d3))));
  const cp = sub(p, c), d5 = dot(ab, cp), d6 = dot(ac, cp); if (d6 >= 0 && d5 <= d6) return len(cp);
  const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return len(sub(p, lerp3(a, c, d2 / (d2 - d6))));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) return len(sub(p, lerp3(b, c, (d4 - d3) / ((d4 - d3) + (d5 - d6)))));
  const den = 1 / (va + vb + vc), v = vb * den, w = vc * den; return len(sub(p, [a[0] + ab[0] * v + ac[0] * w, a[1] + ab[1] * v + ac[1] * w, a[2] + ab[2] * v + ac[2] * w]));
}
// mặt của khối gần điểm p nhất: mặt bên { i, j } (giữa vòng i, i+1 và góc j, j+1) hoặc mặt đáy / mặt trên { cap: chỉ số vòng }
export function nearestFace(rings, p) {
  const m = rings.length, n = rings[0].length; let best = null;
  const cand = (d, f) => { if (!best || d < best.d) best = { d, f }; };
  for (let i = 0; i + 1 < m; i++) for (let j = 0; j < n; j++) { const a = rings[i][j], b = rings[i][(j + 1) % n], c = rings[i + 1][(j + 1) % n], e = rings[i + 1][j]; cand(Math.min(dTri(p, a, b, c), dTri(p, a, c, e)), { i, j }); }
  for (const i of [0, m - 1]) { const r = rings[i], o = r[0]; let d = Infinity; for (let k = 1; k + 1 < n; k++) d = Math.min(d, dTri(p, o, r[k], r[k + 1])); cand(d * 0.999, { cap: i }); }
  return best ? best.f : null;
}
// làm phẳng mặt đáy / mặt trên: chiếu các góc của vòng lên mặt phẳng trung bình (pháp tuyến Newell qua trọng tâm)
export function flattenCap(rings, i) {
  const r = rings[i], n = r.length; let nx = 0, ny = 0, nz = 0, cx = 0, cy = 0, cz = 0;
  for (let j = 0; j < n; j++) { const p = r[j], q = r[(j + 1) % n]; nx += (p[1] - q[1]) * (p[2] + q[2]); ny += (p[2] - q[2]) * (p[0] + q[0]); nz += (p[0] - q[0]) * (p[1] + q[1]); cx += p[0] / n; cy += p[1] / n; cz += p[2] / n; }
  const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return null; const u = [nx / l, ny / l, nz / l];
  let moved = false; const out = r.map((p) => { const d = (p[0] - cx) * u[0] + (p[1] - cy) * u[1] + (p[2] - cz) * u[2]; if (Math.abs(d) > 1e-4) moved = true; return [p[0] - u[0] * d, p[1] - u[1] * d, p[2] - u[2] * d]; });
  return moved ? out : null;
}
// làm phẳng mặt bên (i, j): góc xa mặt phẳng của ba góc kia nhất được dời lên mặt phẳng đó. Trả [i, j, điểm mới] hoặc null
export function flattenFace(rings, i, j) {
  const n = rings[0].length, Q = [[i, j], [i, (j + 1) % n], [i + 1, (j + 1) % n], [i + 1, j]], P = Q.map(([a, b]) => rings[a][b]);
  let best = null;
  for (let k = 0; k < 4; k++) {
    const o = [0, 1, 2, 3].filter((q) => q !== k).map((q) => P[q]), nn = cross(sub(o[1], o[0]), sub(o[2], o[0])), l = len(nn); if (l < 1e-6) continue;
    const u = nn.map((v) => v / l), d = (P[k][0] - o[0][0]) * u[0] + (P[k][1] - o[0][1]) * u[1] + (P[k][2] - o[0][2]) * u[2];
    if (!best || Math.abs(d) > Math.abs(best.d)) best = { k, d, u };
  }
  if (!best || Math.abs(best.d) < 1e-4) return null;
  const p = P[best.k]; return [Q[best.k][0], Q[best.k][1], [p[0] - best.u[0] * best.d, p[1] - best.u[1] * best.d, p[2] - best.u[2] * best.d]];
}
// đường bao hình chiếu của khối (kind: side → (x, z), top → (x, y), front / back → (y, z)): hợp các mặt chiếu, lấy vòng ngoài lớn nhất
export function projOutline(rings, kind) {
  const pr = (p) => (kind === 'side' ? [p[0], p[2]] : kind === 'top' ? [p[0], p[1]] : [p[1], p[2]]), m = rings.length, n = rings[0].length, polys = [];
  const push = (pts) => { const q = pts.map(pr); if (Math.abs(area2(q)) < 1e-6) return; polys.push([[...q, q[0]]]); };
  for (let i = 0; i + 1 < m; i++) for (let j = 0; j < n; j++) push([rings[i][j], rings[i][(j + 1) % n], rings[i + 1][(j + 1) % n], rings[i + 1][j]]);
  push(rings[0]); push(rings[m - 1]);
  if (!polys.length) return null;
  let U; try { U = pc.union(...polys); } catch (e) { return null; }
  if (!U.length) return null;
  const outer = U.map((P) => P[0].slice(0, -1)).sort((a, b) => Math.abs(area2(b)) - Math.abs(area2(a)))[0];
  // bỏ điểm thẳng hàng
  const out = outer.filter((p, i) => { const a = outer[(i + outer.length - 1) % outer.length], b = outer[(i + 1) % outer.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-5; });
  return out.length >= 3 ? out : null;
}
export const _c3 = { hspan, EPS };
