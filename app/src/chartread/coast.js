// Đường bộ, kè, bờ đá trên ảnh hải đồ → dựng cảnh ven bờ trong 3D (không dùng cho độ sâu, va chạm).
// Đường bộ: hai nét mảnh song song, lòng trắng / vàng. Kè, mép cảng: nét đậm nằm giữa đất và nước. Bờ đá: dải bãi hẹp sát đất có viền đen (răng cưa).
import { label, open, close, edt, thin } from './img.js';

export const SH = 16; // điểm ảnh tờ cho một ô lưới loại bờ (sh: 1 = bờ đá)

// khung xương 1 điểm ảnh → các nhánh [[x, y], …] giữa đầu mút / chỗ giao
function traceSkeleton(S, W, H) {
  // bỏ điểm góc bậc thang (khung xương chéo dày 4 hướng) để điểm giữa nhánh chỉ còn đúng hai điểm kề
  const RG = [1, W + 1, W, W - 1, -1, -W - 1, -W, -W + 1];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!S[i]) continue; let n = 0, runs = 0; for (let q = 0; q < 8; q++) { const v = S[i + RG[q]], w = S[i + RG[(q + 1) & 7]]; n += v; if (!v && w) { if (!(q & 1) || !S[i + RG[(q + 7) & 7]]) runs++; } }
    if (n >= 2 && n < 8 && runs === 1) S[i] = 0; }
  const nb = (i) => { const o = []; for (const d of [1, W, -1, -W, W + 1, W - 1, -W - 1, -W + 1]) if (S[i + d]) o.push(i + d); return o; };
  const deg = new Map(), pts = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (S[i]) { pts.push(i); deg.set(i, nb(i).length); } }
  const used = new Set(), out = [], node = (i) => deg.get(i) !== 2, key = (a, b) => (a < b ? a + ',' + b : b + ',' + a);
  const walk = (a, b) => { const L = [a, b]; used.add(key(a, b)); let p = a, c = b; while (!node(c)) { let q = -1; for (const j of nb(c)) if (j !== p && !used.has(key(c, j))) { q = j; break; } if (q < 0) break; used.add(key(c, q)); L.push(q); p = c; c = q; if (c === a) break; } return L; };
  for (const i of pts) if (node(i)) for (const j of nb(i)) if (!used.has(key(i, j))) out.push(walk(i, j));
  for (const i of pts) for (const j of nb(i)) if (!used.has(key(i, j)) && !node(i)) out.push(walk(i, j)); // vòng kín
  return out.map((L) => L.map((i) => [i % W, (i / W) | 0]));
}
// bỏ nhánh cụt ngắn (gai ở chỗ đường sát nét khác) rồi dò lại
function pruned(S, W, H, min) {
  const D = new Map(), add = (p) => { const i = p[1] * W + p[0]; D.set(i, (D.get(i) || 0) + 1); }; const B = traceSkeleton(S, W, H); for (const L of B) { add(L[0]); add(L[L.length - 1]); }
  let cut = 0; for (const L of B) { const a = D.get(L[0][1] * W + L[0][0]), b = D.get(L[L.length - 1][1] * W + L[L.length - 1][0]); if ((a === 1) === (b === 1) || lenOf(L) >= min) continue; for (const [x, y] of a === 1 ? L.slice(0, -1) : L.slice(1)) S[y * W + x] = 0; cut++; }
  return cut ? traceSkeleton(S, W, H) : B;
}
// rút gọn Douglas–Peucker
export function simplify(L, eps) {
  if (L.length < 3) return L; const keep = new Uint8Array(L.length); keep[0] = keep[L.length - 1] = 1; const st = [[0, L.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = -1, md = eps; const dx = L[b][0] - L[a][0], dy = L[b][1] - L[a][1], n = Math.hypot(dx, dy); for (let i = a + 1; i < b; i++) { const d = n < 1e-6 ? Math.hypot(L[i][0] - L[a][0], L[i][1] - L[a][1]) : Math.abs(dx * (L[i][1] - L[a][1]) - dy * (L[i][0] - L[a][0])) / n; if (d > md) { md = d; m = i; } } if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  return L.filter((_, i) => keep[i]);
}
const lenOf = (L) => { let s = 0; for (let i = 1; i < L.length; i++) s += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return s; };
// nối các nhánh có đầu mút gần nhau, cùng hướng (đường bị chữ / nét khác cắt): xét mọi cặp đầu mút gần nhau, cặp sát nhất nối trước, mỗi đầu mút nối một lần
function joinEnds(Ls, gap) {
  const E = [], dir = (L, end) => { const n = L.length, a = end ? L[Math.max(0, n - 8)] : L[Math.min(n - 1, 7)], p = end ? L[n - 1] : L[0], dx = p[0] - a[0], dy = p[1] - a[1], m = Math.hypot(dx, dy) || 1; return [dx / m, dy / m]; };
  Ls.forEach((L, l) => { for (const e of [0, 1]) { const p = e ? L[L.length - 1] : L[0]; E.push({ l, e, x: p[0], y: p[1], u: dir(L, e) }); } });
  const G = new Map(), key = (x, y) => Math.floor(x / gap) + ',' + Math.floor(y / gap); E.forEach((q, i) => { const k = key(q.x, q.y); if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  const C = []; E.forEach((p, i) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of G.get(key(p.x + a * gap, p.y + b * gap)) || []) { if (j <= i) continue; const q = E[j], d = Math.hypot(p.x - q.x, p.y - q.y); if (d > gap || q.l === p.l) continue;
    const c = -(p.u[0] * q.u[0] + p.u[1] * q.u[1]); if (c < (d < 6 ? 0.2 : 0.5)) continue; if (d > 3 && (p.u[0] * (q.x - p.x) + p.u[1] * (q.y - p.y)) / d < 0.7) continue; C.push([d + (1 - c) * 10, i, j]); } });
  C.sort((a, b) => a[0] - b[0]); const link = new Int32Array(E.length).fill(-1), par = Ls.map((_, i) => i), root = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (const [, i, j] of C) { if (link[i] >= 0 || link[j] >= 0 || root(E[i].l) === root(E[j].l)) continue; link[i] = j; link[j] = i; par[root(E[i].l)] = root(E[j].l); }
  const seen = new Uint8Array(Ls.length), out = [];
  for (let e = 0; e < E.length; e++) { if (link[e] >= 0 || seen[E[e].l]) continue; let o = [], c = e; for (;;) { const { l, e: s } = E[c]; seen[l] = 1; o = o.concat(s ? [...Ls[l]].reverse() : Ls[l]); const far = c ^ 1; if (link[far] < 0) break; c = link[far]; } out.push(o); }
  return out;
}

// cl: lớp ô lưới z (1 nước, 2 bãi, 3 đất), cell điểm ảnh một ô → { roads, walls: [[x0, y0, x1, y1, …]] (điểm ảnh tờ), sh, shw, shh }
export function readCoast(idx, W, H, P, k, cl, gw, gh, cell, log = () => {}) {
  const t0 = Date.now(), roads = [], walls = [], T = 1280, OV = 160, at = (x, y) => cl[Math.min(gh - 1, Math.max(0, (y / cell) | 0)) * gw + Math.min(gw - 1, Math.max(0, (x / cell) | 0))];
  const dark = P.soft, gmin = 3 * k, gmax = 11.5 * k; // khoảng giữa tim hai nét
  const near = (x, y, r) => { let l = 0, w = 0; for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]]) { const c = at(x + a, y + b); if (c === 3) l++; else w++; } return [l, w]; };
  for (let ty = 0; ty < H; ty += T) for (let tx = 0; tx < W; tx += T) {
    // khối không có đất thì bỏ qua
    let land = false; for (let y = ty; y < Math.min(H, ty + T) && !land; y += cell * 4) for (let x = tx; x < Math.min(W, tx + T); x += cell * 4) if (at(x, y) === 3) { land = true; break; } if (!land) continue;
    const x0 = Math.max(0, tx - OV), y0 = Math.max(0, ty - OV), x1 = Math.min(W, tx + T + OV), y1 = Math.min(H, ty + T + OV), w = x1 - x0, h = y1 - y0, n = w * h, D = new Uint8Array(n), core = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = idx[(y + y0) * W + x + x0]; D[y * w + x] = dark[c]; core[y * w + x] = P.cls[c] === 3 || P.white[c] ? 1 : 0; }
    // tâm lòng đường: nét tối gần nhất ở một phía (véc-tơ v), nét kia ở phía ngược lại, còn dọc đường (vuông góc với v) thì trống — đúng cho mọi hướng
    const E = edt(D, w, h, true), C = new Uint8Array(n), hit = (x, y) => { const a = Math.round(x), b = Math.round(y); if (a < 1 || b < 1 || a >= w - 1 || b >= h - 1) return false; const i = b * w + a; return D[i] || (D[i - 1] && D[i + w]) || (D[i + 1] && D[i + w]) || (D[i - 1] && D[i - w]) || (D[i + 1] && D[i - w]); };
    const ray = (x, y, ux, uy, m) => { for (let r = 1; r <= m; r += 0.7) if (hit(x + ux * r, y + uy * r)) return r; return m + 1; };
    for (let i = 0; i < n; i++) { const r = E.D[i]; if (!core[i] || r < 1.2 || r > gmax / 2 + 0.7) continue; const x = i % w, y = (i / w) | 0, q = E.I[i], ux = ((q % w) - x) / r, uy = (((q / w) | 0) - y) / r, r2 = ray(x, y, -ux, -uy, gmax); if (r2 > r + 3.6 || r + r2 < gmin || r + r2 > gmax) continue;
      const m = Math.max(8 * k, 1.25 * (r + r2)), a = ray(x, y, -uy, ux, 2 * m), b = ray(x, y, uy, -ux, 2 * m); if (Math.min(a, b) > 0.6 * m && a + b > 2 * m) C[i] = 1; }
    const C2 = close(C, w, h, 9), { lab, n: nl, st } = label(C2, w, h, true), ok = new Uint8Array(nl); for (let c = 1; c < nl; c++) { const a = st[c * 5 + 4], L = Math.hypot(st[c * 5 + 2] - st[c * 5], st[c * 5 + 3] - st[c * 5 + 1]); if (L >= 20 * k && a <= L * 14 * k) ok[c] = 1; }
    for (let i = 0; i < n; i++) C2[i] = C2[i] && ok[lab[i]] ? 1 : 0; // nét dính nhau sau khi đóng vẫn mảnh nên khung xương đi giữa lòng đường
    const keep = (L, out, min) => { if (lenOf(L) < min) return; const m = L[(L.length / 2) | 0], mx = m[0] + x0, my = m[1] + y0; if (mx < tx || my < ty || mx >= tx + T || my >= ty + T) return; out.push(L.map(([a, b]) => [a + x0, b + y0])); };
    for (const L of pruned(thin(C2, w, h), w, h, 11 * k)) { let l = 0; for (let i = 0; i < L.length; i += 3) if (at(L[i][0] + x0, L[i][1] + y0) === 3) l++; if (l * 3 >= L.length * 0.7) keep(L, roads, 9 * k); }
    // kè / mép cảng: nét đậm ≥ 4 điểm ảnh, dài, một bên đất một bên nước / bãi
    const B = open(D, w, h, Math.max(3, 2 * Math.round(2 * k) - 1)), lb = label(B, w, h, true), kb = new Uint8Array(lb.n); for (let c = 1; c < lb.n; c++) { const L = Math.hypot(lb.st[c * 5 + 2] - lb.st[c * 5], lb.st[c * 5 + 3] - lb.st[c * 5 + 1]); if (L >= 45 * k && lb.st[c * 5 + 4] < L * 14 * k) kb[c] = 1; }
    for (let i = 0; i < n; i++) B[i] = B[i] && kb[lb.lab[i]] ? 1 : 0;
    for (const L of pruned(thin(B, w, h), w, h, 14 * k)) { if (lenOf(L) < 12 * k) continue; let g = 0, t = 0; for (let i = 0; i < L.length; i += 4) { const [l, v] = near(L[i][0] + x0, L[i][1] + y0, 14 * k); t++; if (l >= 2 && v >= 2) g++; } if (g < 0.6 * t) continue;
      // chỉ giữ đoạn sát đất (cầu bắc qua luồng không phải kè)
      let run = []; for (const q of [...L, null]) { if (q && near(q[0] + x0, q[1] + y0, 9 * k)[0] >= 1 && near(q[0] + x0, q[1] + y0, 26 * k)[0] >= 2) run.push(q); else { if (run.length > 8) keep(run, walls, 11 * k); run = []; } } }
  }
  const fin = (Ls, min, eps) => joinEnds(Ls.map((L) => (L.length > 40 ? L.filter((_, i) => i % 3 === 0 || i === L.length - 1) : L)), 36 * k).filter((L) => { const n = lenOf(L); if (n < min) return false; if (n > 400 * k) return true; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of L) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return Math.hypot(c - a, d - b) > 0.45 * n; }).map((L) => simplify(L, eps).flat().map((v) => Math.round(v)));
  const R = fin(roads, 85 * k, 1.6 * k), Q = fin(walls, 45 * k, 1.6 * k);
  // bờ đá: ô bãi cách đất ≤ 28 điểm ảnh có nét viền đen phía nước
  const shw = Math.ceil(W / SH), shh = Math.ceil(H / SH), sh = new Uint8Array(shw * shh), wd = Math.round(28 * k / cell);
  for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) { const i = y * gw + x; if (cl[i] !== 2 || !(cl[i - 1] === 1 || cl[i + 1] === 1 || cl[i - gw] === 1 || cl[i + gw] === 1)) continue;
    let l = false; for (let r = 2; r <= wd && !l; r += 2) for (const [a, b] of [[r, 0], [-r, 0], [0, r], [0, -r], [r, r], [-r, r], [r, -r], [-r, -r]]) { const xx = x + a, yy = y + b; if (xx >= 0 && yy >= 0 && xx < gw && yy < gh && cl[yy * gw + xx] === 3) { l = true; break; } } if (!l) continue;
    let d = 0; for (let yy = y * cell - 3; yy < y * cell + cell + 3; yy++) for (let xx = x * cell - 3; xx < x * cell + cell + 3; xx++) if (xx >= 0 && yy >= 0 && xx < W && yy < H && P.lum[idx[yy * W + xx]] < 110) d++; if (d >= 8) sh[((y * cell / SH) | 0) * shw + ((x * cell / SH) | 0)] = 1; }
  log('đường bộ ' + R.length + ' đoạn, kè ' + Q.length + ' đoạn, ô bờ đá ' + sh.reduce((a, b) => a + b, 0) + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  return { roads: R, walls: Q, sh, shw, shh };
}
