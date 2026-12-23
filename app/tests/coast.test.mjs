// Bờ biển: đọc đường bộ / kè / bờ đá (chartread/coast.js), độ cao hòn hợp lý + số trong ngoặc (chartread/terrain.js), mặt đường ven biển (shorescape.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { paletteInfo } from '../src/chartread/img.js';
import { readCoast, simplify } from '../src/chartread/coast.js';
import { halfMasks, landElevation } from '../src/chartread/terrain.js';
import { cellClasses } from '../src/chartread/surface.js';
import { layRoads, relief } from '../src/shorescape.js';

// 0 trắng (nước), 1 đen, 2 vàng (đất), 3 cam (bình độ), 4 xanh lơ, 5 xanh lá (bãi)
const PAL = new Uint8Array(768); [[255, 255, 255], [0, 0, 0], [255, 255, 168], [250, 176, 46], [200, 255, 255], [200, 255, 184]].forEach((c, i) => PAL.set(c, i * 3));
const P = paletteInfo(PAL);
const canvas = (W, H, c = 0) => { const a = new Uint8Array(W * H).fill(c); return { a, W, H, set: (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < W && y < H) a[y * W + x] = v; }, line(x0, y0, x1, y1, w, v) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let i = 0; i <= n; i++) for (let u = -w; u <= w; u += 0.5) for (let t = -w; t <= w; t += 0.5) if (u * u + t * t <= w * w + 0.01) this.set(x0 + (x1 - x0) * i / n + u, y0 + (y1 - y0) * i / n + t, v); }, disc(cx, cy, r, v) { for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) if (x * x + y * y <= r * r) this.set(cx + x, cy + y, v); } }; };
const cells = (c) => { const M = halfMasks(c.a, c.W, c.H, P, 1), gw = Math.ceil(c.W / 4), gh = Math.ceil(c.H / 4); return [cellClasses(M.cls2, M.W2, M.H2, gw, gh, 4), gw, gh]; };
const dist = (x, y, L) => { let b = 1e9; for (let i = 2; i < L.length; i += 2) { const ax = L[i - 2], ay = L[i - 1], dx = L[i] - ax, dy = L[i + 1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); b = Math.min(b, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return b; };

test('đường bộ (nét đôi, uốn mọi hướng) ra một đường liền giữa lòng; đường kinh vĩ, đường bình độ, chữ không phải đường', () => {
  const c = canvas(1000, 900, 2), pts = []; for (let i = 0; i <= 60; i++) pts.push([80 + i * 13, 500 + 220 * Math.sin(i / 11)]);
  for (const o of [-4, 4]) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / n * o, ny = (b[0] - a[0]) / n * o; c.line(a[0] + nx, a[1] + ny, b[0] + nx, b[1] + ny, 0.7, 1); }
  c.line(0, 120, 999, 120, 0.7, 1); c.line(500, 0, 500, 140, 0.7, 1); for (const o of [-5, 5]) c.line(100, 60 + o, 700, 60 + o, 1, 3); // kinh vĩ, hai đường bình độ sát nhau
  for (let i = 0; i < 6; i++) { c.line(720 + i * 22, 180, 720 + i * 22, 205, 1.2, 1); c.line(728 + i * 22, 180, 728 + i * 22, 205, 1.2, 1); } // chữ
  const [cl, gw, gh] = cells(c), r = readCoast(c.a, c.W, c.H, P, 1, cl, gw, gh, 4); assert.equal(r.roads.length, 1, 'một đường: ' + r.roads.length); let s = 0; for (const [x, y] of pts.slice(2, -2)) { const d = dist(x, y, r.roads[0]); assert.ok(d < 4, `lệch ${d.toFixed(1)} điểm ở ${x},${y | 0}`); s++; } assert.ok(s > 50); assert.equal(r.walls.length, 0);
});

test('kè: nét đậm giữa đất và nước; nét đậm trong đất thì không; viền đen của bãi sát đất là bờ đá, bãi rộng viền trơn thì không', () => {
  const c = canvas(1000, 900, 0); for (let y = 450; y < 900; y++) for (let x = 0; x < 1000; x++) c.set(x, y, 2); c.line(100, 450, 460, 450, 2.6, 1); c.line(200, 700, 600, 700, 2.6, 1);
  for (let x = 560; x < 960; x++) { for (let y = 434; y < 450; y++) c.set(x, y, 5); } for (let i = 0; i < 40; i++) { const x = 565 + i * 10; for (let a = 0; a <= 180; a += 8) c.disc(x + 5 * Math.cos(a / 57.3), 434 - 5 * Math.sin(a / 57.3), 1, 1); }
  const [cl, gw, gh] = cells(c), r = readCoast(c.a, c.W, c.H, P, 1, cl, gw, gh, 4); assert.equal(r.walls.length, 1); const w = r.walls[0]; assert.ok(Math.abs(w[1] - 450) < 6 && Math.abs(Math.abs(w[w.length - 2] - w[0]) - 360) < 40, w.join());
  const sh = (x, y) => { let n = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) n += r.sh[((y >> 4) + b) * r.shw + (x >> 4) + a] || 0; return n; }; assert.ok(sh(760, 436) > 0, 'bờ đá'); assert.equal(sh(300, 440), 0);
  assert.equal(simplify([[0, 0], [5, 0.2], [10, 0]], 1).length, 2);
});

// hòn elip bán trục a × b (điểm ảnh), n vòng bình độ, có viền đen
function isle(c, cx, cy, a, b, rings = [], dot = false) { for (let y = -b - 3; y <= b + 3; y++) for (let x = -a - 3; x <= a + 3; x++) { const q = Math.hypot(x / a, y / b); if (q <= 1) c.set(cx + x, cy + y, 2); else if (q <= 1 + 2.4 / Math.min(a, b)) c.set(cx + x, cy + y, 1); } for (const f of rings) for (let t = 0; t < 360; t += 0.5) c.disc(cx + a * f * Math.cos(t / 57.3), cy + b * f * Math.sin(t / 57.3), 1, 3); if (dot) c.disc(cx, cy, 2.6, 1); }
const build = (c, hts, mpp) => { const M = halfMasks(c.a, c.W, c.H, P, 1), r = landElevation(M, hts, mpp, 3, 1), at = (x, y) => r.E[(y >> 1) * M.W2 + (x >> 1)], top = (cx, cy, R) => { let m = 0; for (let y = cy - R; y <= cy + R; y += 2) for (let x = cx - R; x <= cx + R; x += 2) { const v = at(x, y); if (v > m) m = v; } return m; }; return { r, at, top }; };

test('hòn hẹp có vòng bình độ: không thành cột — đỉnh theo số ghi, hòn không số theo bề ngang; tại chấm đúng số', () => {
  const c = canvas(1400, 900), hts = []; const add = (cx, cy, a, b, rings, v) => { isle(c, cx, cy, a, b, rings); if (v) hts.push({ x: cx, y: cy, v, kind: 0 }); };
  add(300, 300, 120, 100, [0.75, 0.45], 230); add(700, 300, 110, 110, [0.7, 0.4], 240); add(1100, 300, 120, 90, [0.7], 150); add(300, 700, 90, 90, [0.6], 130); add(700, 700, 28, 24, [0.6]); add(1000, 700, 26, 40, [0.7, 0.4]); // hai hòn cuối: bán kính ~200 m, không số
  const { at, top } = build(c, hts, 8); for (const h of hts) { assert.ok(Math.abs(at(h.x, h.y) - h.v) < 0.06 * h.v, `tại chấm ${h.v}: ${at(h.x, h.y).toFixed(0)}`); assert.ok(top(h.x, h.y, 100) < h.v * 1.06, 'không vọt quá số ghi'); }
  for (const [x, y] of [[700, 700], [1000, 700]]) { const t = top(x, y, 40); assert.ok(t > 40 && t < 230, 'hòn không số cao ' + t.toFixed(0) + ' m, bán kính ~200 m'); }
});

test('số trong ngoặc: của hòn có chấm đỉnh dù xa 400 m, đỉnh đúng chấm; hai hòn ngang nhau thì để nghi, không đoán', () => {
  const c = canvas(1400, 700); isle(c, 420, 300, 30, 24, [], true); isle(c, 250, 380, 14, 10); isle(c, 960, 300, 26, 26); isle(c, 1240, 300, 26, 26);
  const hts = [{ x: 310, y: 330, v: 60, kind: 1 }, { x: 1100, y: 300, v: 50, kind: 1 }, { x: 700, y: 620, v: 40, kind: 1 }], { at } = build(c, hts, 8);
  assert.ok(!hts[0].sus, 'gắn được: ' + hts[0].why); assert.ok(Math.abs(at(420, 300) - 60) < 6, 'đỉnh ở chấm ' + at(420, 300)); assert.equal(hts[1].why, 'không rõ của hòn nào'); assert.equal(hts[2].why, 'xa đất');
});

test('đường ven biển nằm thấp, đất phía biển không cao hơn đường, ta-luy phía núi; gồ ghề không lấn xuống mép nước', () => {
  const n = 81, st = 10, xs = Array.from({ length: n }, (_, i) => i * st), ys = xs.slice(), cls = new Uint8Array(n * n), pos = new Float32Array(n * n * 3), dist = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * n + i, d = ys[j] - 200; cls[o] = d >= 0 ? 0 : 4; dist[o] = Math.max(0, d); pos[o * 3 + 1] = d >= 0 ? 3 + d * 0.8 : -5; } // bờ thẳng y = 200, sườn dốc 0,8
  const T = { xs, ys, n, cls, pos, dist, cx: 400, cy: 400, D: 400 }, R = layRoads(T, [[[60, 240], [740, 240]]], 400), h = (x, y) => pos[(Math.round(y / st) * n + Math.round(x / st)) * 3 + 1];
  assert.equal(R.length, 1); for (const [, , z] of R[0].p) assert.ok(z >= 3.8 && z < 8, 'mặt đường cao ' + z); assert.ok(h(400, 220) < 8, 'phía biển thấp: ' + h(400, 220)); assert.ok(h(400, 240) < 8); assert.ok(h(400, 300) > 20, 'phía núi vẫn lên dốc'); assert.ok(Math.abs(h(400, 700) - 403) < 1, 'xa đường thì giữ nguyên');
  assert.ok(relief(10, 20, 50, 0, 10) === 0); for (let i = 0; i < 200; i++) assert.ok(Math.abs(relief(i * 37, i * 91, 100, 500, 10)) < 14);
});
