// Radar: tia chạm mặt nào thì mặt đó dội lại, phía sau khuất; tàu khác, tàu đậu, phao đúng chỗ ở mọi phương vị và mọi thang (radar.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import { Radar, RANGES, target } from '../src/radar.js';

const NB = 1024, NR = 300, NM = 1852, D2R = Math.PI / 180, S = { x: 1000, y: -500, psi: 240 * D2R };
const at = (brg, nm, o) => Object.assign({ x: S.x + Math.sin(brg * D2R) * nm * NM, y: S.y + Math.cos(brg * D2R) * nm * NM, L: 60, B: 10, T: 3, D: 5, psi: 0 }, o);
// quét đủ một vòng, không nhiễu (Math.random = 0,9)
function scan(ri, o = {}) {
  const rnd = Math.random; Math.random = () => 0.9;
  try { const r = new Radar({ getContext: () => ({}) }); r.ri = ri; if (o.solids) r.targets = () => o.solids; const W = { radarAt: o.ground, classAt: () => 3, segs: o.segs || [], objs: { lights: o.lights || [], ships: o.moored || [] } }; for (let i = 0; i < 12; i++) r.step(0.25, W, S, 0, 0, o.ships || [], { hA: 15, tide: o.tide || 0 }); return r; } finally { Math.random = rnd; }
}
const rays = (r, v = 180) => { const o = []; for (let b = 0; b < NB; b++) for (let j = 0; j < NR; j++) if (r.buf[b * NR + j] >= v) { o.push(b * 360 / NB); break; } return o; };
const off = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
// các điểm sáng, tọa độ mét so với radar
const lit = (r) => { const o = [], dr = r.range * NM / NR; for (let b = 0; b < NB; b++) for (let j = 0; j < NR; j++) if (r.buf[b * NR + j] >= 180) { const a = b / NB * 2 * Math.PI, d = (j + 0.5) * dr; o.push([Math.sin(a) * d, Math.cos(a) * d]); } return o; };
// số điểm ảnh sáng trên màn bán kính R (lấy mẫu như Radar.draw)
function pixels(r, R) { let n = 0; const N = 2 * (R + 14); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const dx = x - N / 2 + 0.5, dy = N / 2 - y - 0.5, q = Math.hypot(dx, dy); if (q >= R) continue; let a = Math.atan2(dx, dy); if (a < 0) a += 2 * Math.PI; const b = Math.floor(a / (2 * Math.PI) * NB) % NB, j = Math.min(NR - 1, Math.floor(q / R * NR)); if (Math.max(r.buf[b * NR + j], r.buf[((b + 1) % NB) * NR + j] * 0.9, r.buf[((b + NB - 1) % NB) * NR + j] * 0.9) >= 160) n++; } return n; }
// khoảng cách từ điểm tới đoạn AB
const seg = (p, a, b) => { const e = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2))); return Math.hypot(p[0] - a[0] - e[0] * t, p[1] - a[1] - e[1] * t); };
const solid = (cx, cy, pts) => [target(cx, cy, pts.flat(), 10, 3, 2.4, 255)];

test('hộp vuông quay một cạnh về radar: chỉ thấy đúng cạnh đó', () => {
  const h = 40, c = -250, Q = [[c - h, -h], [c + h, -h], [c + h, h], [c - h, h]], P = lit(scan(0, { solids: solid(c, 0, Q) })); // hộp ở phía Tây
  assert.ok(P.length > 30); for (const p of P) assert.ok(seg(p, Q[1], Q[2]) < 14, 'có tín hiệu ngoài cạnh trước: ' + p.map(Math.round)); assert.ok(Math.max(...P.map((p) => p[1])) > h - 4 && Math.min(...P.map((p) => p[1])) < -h + 4, 'thấy hết cạnh trước');
});

test('hộp vuông quay góc về radar: thấy hai cạnh và góc vuông, không thấy hai cạnh sau', () => {
  const k = 55, c = -250, Q = [[c + k, 0], [c, k], [c - k, 0], [c, -k]], P = lit(scan(0, { solids: solid(c, 0, Q) })); // góc Q0 chĩa về radar
  for (const p of P) assert.ok(Math.min(seg(p, Q[0], Q[1]), seg(p, Q[0], Q[3])) < 14, 'có tín hiệu ngoài hai cạnh trước: ' + p.map(Math.round));
  assert.ok(P.some((p) => Math.hypot(p[0] - Q[0][0], p[1]) < 8), 'thấy góc'); assert.ok(P.some((p) => p[1] > k - 8) && P.some((p) => p[1] < -k + 8), 'thấy hết hai cạnh'); assert.ok(!P.some((p) => Math.hypot(p[0] - Q[2][0], p[1]) < 30), 'góc sau khuất');
});

test('vật tròn: thấy một cung ở nửa quay về radar', () => {
  const R = 50, c = -250, Q = Array.from({ length: 48 }, (_, i) => [c + R * Math.cos(i / 48 * 2 * Math.PI), R * Math.sin(i / 48 * 2 * Math.PI)]), P = lit(scan(0, { solids: solid(c, 0, Q) }));
  for (const p of P) { const d = Math.hypot(p[0] - c, p[1]); assert.ok(d > R - 14 && d < R + 5, 'nằm trên mặt tròn'); assert.ok(p[0] > c - 8, 'nửa sau khuất'); } assert.ok(P.some((p) => p[1] > R * 0.8) && P.some((p) => p[1] < -R * 0.8));
});

test('tàu, tàu đậu, phao ở mọi phương vị: vệt gọn quanh đúng hướng, không kéo thành cung (kể cả nửa phía Tây)', () => {
  for (let brg = 0; brg < 360; brg += 15) for (const [k, w] of [['ships', 5], ['moored', 5], ['lights', 3]]) { const R = rays(scan(4, { [k]: [at(brg + 0.5, 1.2, { kind: 'buoy', hdg: 40 })] })); assert.ok(R.length > 0, k + ' ' + brg + '° không hiện'); for (const a of R) assert.ok(off(a, brg + 0.5) < w, `${k} ở ${brg}°: có vệt ở ${a.toFixed(0)}°`); }
});

test('tàu nào trong vòng quét cũng hiện rõ trên màn ở mọi thang, dù nhỏ và ở đâu', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let ri = 0; ri < RANGES.length; ri++) for (let i = 0; i < 14; i++) { const brg = 360 * rnd(), d = RANGES[ri] * (0.08 + 0.9 * rnd()), L = 16 + 40 * rnd(), n = pixels(scan(ri, { ships: [at(brg, d, { L, B: L / 5, psi: 6 * rnd() })] }), 150); assert.ok(n >= 6, `thang ${RANGES[ri]} Hl, tàu ${L.toFixed(0)} m ở ${brg.toFixed(0)}° ${d.toFixed(2)} Hl: chỉ ${n} điểm ảnh`); }
});

test('nhiều tàu thì đủ từng ấy vệt; ngoài thang thì không hiện', () => {
  const B = [20, 100, 190, 235, 300, 345], R = rays(scan(4, { ships: B.map((b, i) => at(b, 0.6 + 0.4 * i)) })); for (const b of B) assert.ok(R.some((a) => off(a, b) < 3), 'thiếu tàu ở ' + b + '°'); for (const a of R) assert.ok(B.some((b) => off(a, b) < 8)); assert.equal(rays(scan(4, { ships: [at(200, 3.2)] })).length, 0);
});

test('núi: sườn quay về radar hiện, sau đỉnh khuất; tàu sau núi không thấy, tàu trước núi thấy', () => {
  // dải núi phía Tây cách 800–1.400 m, đỉnh 120 m ở 1.100 m; ngoài ra là nước sâu
  const ground = (x) => { const w = S.x - x; return w > 800 && w < 1400 ? { c: 0, z: 3 + 117 * (1 - Math.abs(w - 1100) / 300) } : { c: 4, z: -20 }; }, P = lit(scan(3, { ground })).filter((p) => Math.abs(p[1]) < 60).map((p) => -p[0]);
  assert.ok(P.some((d) => d < 830) && P.some((d) => d > 1000 && d < 1100), 'thấy sườn trước'); assert.ok(!P.some((d) => d > 1150), 'sườn sau khuất');
  assert.equal(rays(scan(3, { ground, ships: [at(270, 0.9)] })).filter((a) => off(a, 270) < 1).length, rays(scan(3, { ground })).filter((a) => off(a, 270) < 1).length); const f = lit(scan(3, { ground, ships: [at(270, 0.3)] })); assert.ok(f.some((p) => Math.abs(-p[0] - 0.3 * NM) < 30 && Math.abs(p[1]) < 40), 'tàu trước núi thấy rõ');
});

test('bãi cạn: nước ròng thì lộ, triều lên ngập thì không còn dội sóng', () => { const ground = (x) => { const w = S.x - x; return w > 300 && w < 500 ? { c: 1, z: 1 } : { c: 4, z: -10 }; }, n = (tide) => { const r = scan(2, { ground, tide }); let k = 0; for (const v of r.buf) if (v >= 90) k++; return k; }; assert.ok(n(0) > 50); assert.equal(n(2), 0); });

test('đổi thang: quét nhanh, có đủ hình trong vòng nửa giây', () => {
  const rnd = Math.random; Math.random = () => 0.9; try { const r = new Radar({ getContext: () => ({}) }), W = { classAt: () => 3, segs: [], objs: { lights: [], ships: [] } }, T = [at(95, 2), at(275, 2)]; for (let i = 0; i < 200; i++) r.step(1 / 60, W, S, 0, 0, T); r.setRange(4); for (let i = 0; i < 30; i++) r.step(1 / 60, W, S, 0, 0, T); const R = rays(r); for (const b of [95, 275]) assert.ok(R.some((a) => off(a, b) < 2), 'thiếu ' + b); } finally { Math.random = rnd; }
});

test('ít nhiễu: trời quang thì ngoài vùng sát tàu không có chấm nào, mưa to cũng chỉ lấm tấm và mờ', () => {
  const run = (ri, wave, rain) => { const r = new Radar({ getContext: () => ({}) }); r.ri = ri; const W = { radarAt: () => ({ c: 4, z: -30 }), segs: [], objs: { lights: [], ships: [] } }; r.fast = 0; for (let i = 0; i < 12; i++) r.step(0.25, W, S, wave, rain, [], { hA: 15, tide: 0 }); const dr = RANGES[ri] * NM / NR; let near = 0, far = 0, mx = 0; for (let b = 0; b < NB; b++) for (let j = 0; j < NR; j++) { const v = r.buf[b * NR + j]; if (!v) continue; mx = Math.max(mx, v); if ((j - 0.5) * dr < 420) near++; else far++; } return { near, far, mx, p: far / NB / NR }; };
  for (let ri = 0; ri < RANGES.length; ri++) { const q = run(ri, 2.5, 0); assert.equal(q.far, 0, RANGES[ri] + ' Hl: ' + q.far + ' chấm lạ'); assert.ok(q.near < 0.02 * NB * NR, 'nhiễu sóng sát tàu ' + q.near); }
  for (const ri of [3, 5, 7]) { const q = run(ri, 1, 1); assert.ok(q.p < 0.015, RANGES[ri] + ' Hl, mưa to: ' + (q.p * 100).toFixed(1) + '%'); assert.ok(q.p > 0.0003, 'mưa vẫn thấy tí'); assert.ok(q.mx < 110, 'mờ hơn mục tiêu'); }
});
