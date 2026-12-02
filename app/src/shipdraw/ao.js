// Bóng góc khuất (ambient occlusion) nướng sẵn cho mô hình tàu, dạng khối ô 3D (voxel).
// Cách làm: đổ mọi tam giác vào lưới ô vuông 3D; mỗi ô trống sát mặt tàu bắn một chùm tia đều mọi hướng,
// tia chạm vật gần thì ô đó tối đi (chân vách thượng tầng, gầm cánh gà, kẽ giữa các chi tiết…).
// Shader của sơn tàu lấy mẫu khối này tại điểm lệch khỏi mặt theo pháp tuyến → bóng mịn theo từng điểm ảnh,
// không phải chia nhỏ lưới tam giác. Mặt phẳng trống trải được chuẩn về 1 (không tối).
// Tọa độ: hệ three.js của mô hình (X = y, Y = z − T, Z = −x), đơn vị mét.

// hướng tia đều trên mặt cầu (xoắn Fibonacci)
function sphereDirs(n) { const o = []; for (let k = 0; k < n; k++) { const z = 1 - 2 * (k + 0.5) / n, r = Math.sqrt(1 - z * z), ph = k * 2.399963229728653; o.push([r * Math.cos(ph), r * Math.sin(ph), z]); } return o; }

// parts: [{ pos: Float32Array (3 đỉnh / tam giác), off: [x, y, z] dời thêm (chi tiết quay quanh trục) }]
// L: chiều dài tàu (m). Trả { data: Uint8Array (nx·ny·nz, 255 = sáng hẳn), nx, ny, nz, o: [x0, y0, z0], s: [sx, sy, sz], cell, off } hoặc null
export function bakeAOVolume(parts, L, opt = {}) {
  const cell = opt.cell || Math.max(0.12, Math.min(0.35, L / 200)), maxD = opt.maxD || Math.max(1.2, Math.min(3, L / 25)), D = sphereDirs(opt.rays || 24), off = 1.6 * cell;
  let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  for (const q of parts) { const P = q.pos, o = q.off || [0, 0, 0]; for (let i = 0; i < P.length; i += 3) { const x = P[i] + o[0], y = P[i + 1] + o[1], z = P[i + 2] + o[2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } }
  if (!isFinite(x0)) return null;
  const pad = 3 * cell; x0 -= pad; y0 -= pad; z0 -= pad; x1 += pad; y1 += pad; z1 += pad;
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, nz = Math.ceil((z1 - z0) / cell) + 1, N = nx * ny * nz;
  if (N > 6e6) return null;
  const occ = new Uint8Array(N), ic = 1 / cell, id = (i, j, k) => (k * ny + j) * nx + i;
  const mark = (x, y, z) => { occ[id(((x - x0) * ic) | 0, ((y - y0) * ic) | 0, ((z - z0) * ic) | 0)] = 1; };
  // đổ tam giác vào lưới: lấy mẫu theo cạnh dài nhất và chiều cao, bước < 0,6 ô
  const s = cell * 0.6;
  for (const q of parts) {
    const P = q.pos, o = q.off || [0, 0, 0];
    for (let t = 0; t + 8 < P.length; t += 9) {
      let a = [P[t] + o[0], P[t + 1] + o[1], P[t + 2] + o[2]], b = [P[t + 3] + o[0], P[t + 4] + o[1], P[t + 5] + o[2]], c = [P[t + 6] + o[0], P[t + 7] + o[1], P[t + 8] + o[2]];
      const lab = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), lbc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), lca = Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2]);
      if (lbc >= lab && lbc >= lca) [a, b, c] = [b, c, a]; else if (lca >= lab && lca >= lbc) [a, b, c] = [c, a, b];
      const base = Math.max(lab, lbc, lca); if (base < 1e-6) { mark(a[0], a[1], a[2]); continue; }
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const h = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / base, nh = Math.max(1, Math.ceil(h / s));
      for (let i = 0; i <= nh; i++) {
        const f = i / nh, px = a[0] + vx * f, py = a[1] + vy * f, pz = a[2] + vz * f, qx = b[0] + (c[0] - b[0]) * f, qy = b[1] + (c[1] - b[1]) * f, qz = b[2] + (c[2] - b[2]) * f, m = Math.max(1, Math.ceil(base * (1 - f) / s));
        for (let j = 0; j <= m; j++) { const g = j / m; mark(px + (qx - px) * g, py + (qy - py) * g, pz + (qz - pz) * g); }
      }
    }
  }
  const f = field(occ, nx, ny, nz, cell, D, maxD), ref = flatRef(cell, D, maxD, off), data = new Uint8Array(N);
  for (let c = 0; c < N; c++) data[c] = Math.round(255 * Math.max(0, Math.min(1, f[c] / ref)));
  return { data, nx, ny, nz, o: [x0, y0, z0], s: [nx * cell, ny * cell, nz * cell], cell, off };
}

// trường độ thoáng trên lưới ô: ô kín bên trong coi như đặc; ô trống nối ra ngoài trong 3 ô quanh mặt tàu bắn tia;
// làm mịn [1 2 1] theo 3 trục (bớt răng cưa của mặt nghiêng / cong); ô đặc lấy trung bình ô trống kề
function field(occ, nx, ny, nz, cell, D, maxD) {
  const N = nx * ny * nz, id = (i, j, k) => (k * ny + j) * nx + i, ic = 1 / cell;
  // ô trống nối ra ngoài (loang từ mép lưới qua các ô trống)
  const out = new Uint8Array(N), qu = new Int32Array(N); let qh = 0, qt = 0;
  const seed = (c) => { if (!occ[c] && !out[c]) { out[c] = 1; qu[qt++] = c; } };
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (i === 0 || j === 0 || k === 0 || i === nx - 1 || j === ny - 1 || k === nz - 1) seed(id(i, j, k));
  while (qh < qt) { const c = qu[qh++], i = c % nx, j = ((c / nx) | 0) % ny, k = (c / (nx * ny)) | 0; if (i > 0) seed(c - 1); if (i < nx - 1) seed(c + 1); if (j > 0) seed(c - nx); if (j < ny - 1) seed(c + nx); if (k > 0) seed(c - nx * ny); if (k < nz - 1) seed(c + nx * ny); }
  const blk = new Uint8Array(N); for (let c = 0; c < N; c++) blk[c] = out[c] ? 0 : 1;
  // ô trống trong 3 ô quanh mặt tàu (khoảng cách Chebyshev): đánh dấu bằng cách nở ô đặc
  const nearM = new Uint8Array(N);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!blk[id(i, j, k)]) continue; let surf = false;
    for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const ii = i + a, jj = j + b, kk = k + c; if (ii >= 0 && jj >= 0 && kk >= 0 && ii < nx && jj < ny && kk < nz && !blk[id(ii, jj, kk)]) { surf = true; break; } }
    if (!surf) continue;
    for (let c = Math.max(0, k - 3); c <= Math.min(nz - 1, k + 3); c++) for (let b = Math.max(0, j - 3); b <= Math.min(ny - 1, j + 3); b++) for (let a = Math.max(0, i - 3); a <= Math.min(nx - 1, i + 3); a++) nearM[id(a, b, c)] = 1;
  }
  const v = new Float32Array(N).fill(-1), step = cell * 0.85, nD = D.length;
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const c0 = id(i, j, k); if (blk[c0] || !nearM[c0]) continue;
    const sx = (i + 0.5) * cell, sy = (j + 0.5) * cell, sz = (k + 0.5) * cell; let oc = 0;
    for (let r = 0; r < nD; r++) {
      const d = D[r];
      for (let t = step; t < maxD; t += step) {
        const a = ((sx + d[0] * t) * ic) | 0, b = ((sy + d[1] * t) * ic) | 0, c = ((sz + d[2] * t) * ic) | 0;
        if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) break;
        if (blk[id(a, b, c)]) { oc += 1 - t / maxD; break; }
      }
    }
    v[c0] = 1 - oc / nD;
  }
  // làm mịn theo 3 trục, chỉ trong các ô đã tính
  let A = v, B = new Float32Array(N);
  for (const st of [1, nx, nx * ny]) {
    for (let c = 0; c < N; c++) { if (A[c] < 0) { B[c] = A[c]; continue; } let s = 2 * A[c], w = 2; const l = c - st, r = c + st; if (l >= 0 && A[l] >= 0) { s += A[l]; w++; } if (r < N && A[r] >= 0) { s += A[r]; w++; } B[c] = s / w; }
    const T = A; A = B; B = T;
  }
  // ô đặc: trung bình ô trống kề; ô chưa tính: sáng hẳn (1)
  const F = new Float32Array(N);
  for (let c = 0; c < N; c++) {
    if (A[c] >= 0) { F[c] = A[c]; continue; }
    if (!blk[c]) { F[c] = 1e9; continue; }
    let s = 0, n = 0; for (const q of [c - 1, c + 1, c - nx, c + nx, c - nx * ny, c + nx * ny]) if (q >= 0 && q < N && A[q] >= 0) { s += A[q]; n++; }
    F[c] = n ? s / n : 1e9;
  }
  return F;
}
// độ thoáng mà shader đọc được trên một mặt phẳng trống trải (chạy đúng quy trình trên lưới nhỏ) → chuẩn mặt phẳng về 1
const refCache = new Map();
function flatRef(cell, D, maxD, off) {
  const key = cell.toFixed(4) + '|' + maxD.toFixed(3) + '|' + D.length + '|' + off.toFixed(4); if (refCache.has(key)) return refCache.get(key);
  const n = Math.ceil(maxD / cell) * 2 + 8, nz = Math.ceil(maxD / cell) + 8, k0 = 3, occ = new Uint8Array(n * n * nz);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) occ[(k0 * n + j) * n + i] = 1;
  // mặt phẳng ở giữa lớp ô đặc; lưới kín hai bên để không thấy mép (lấy mẫu ở giữa)
  const F = field(occ, n, n, nz, cell, D, maxD), c = n / 2;
  const at = (i, j, k) => { const q = F[(k * n + j) * n + i]; return q > 1e8 ? 1 : q; };
  // mặt thật nằm đâu đó trong ô đặc: lấy trung bình theo vị trí mặt trong ô
  let val = 0; for (let u = 0.05; u < 1; u += 0.1) { const fk = (k0 + u) + off / cell - 0.5, k = Math.floor(fk), t = fk - k; val += (at(c, c, k) * (1 - t) + at(c, c, k + 1) * t) / 10; }
  refCache.set(key, val); return val;
}
