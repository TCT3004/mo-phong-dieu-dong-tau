// Chiếu cảnh 3D sang TV / Pad (cast.js): đóng gói, mở gói, nội suy — thuần JS
import test from 'node:test';
import assert from 'node:assert/strict';
import { packState, openState, castShip, packObjs, castWorld, packTerr, openTerr, CastBuffer, resWidth, CAST_VIEWS } from '../src/cast.js';

const near = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m || ''} ${a} ≠ ${b}`);
const frame = (o = {}) => ({
  c: 1000, sim: 3, org: 2, ver: { ship: 1, terr: 4, objs: 5 }, st: { x: 1234.5678, y: -987.6543, psi: 1.234567, delta: -0.2 },
  e: { wt: 20, t: 10, awTo: 1, awKn: 12, sunEl: 0.5, sunAz: 2, vis: 9000, tide: 1.25, waveH: 2, waveD: 90, waveT: 12, rain: 0, cloud: 0.3, flash: 0, wDir: 45, wKn: 16, daySec: 23400, spd: 5.1, prop: 0.6, lights: { mast: true, port: true, tow: false }, bolt: null },
  segs: [[0, 0, 1, 2, 3, 4, 'nylon', 0.5]], tr: [{ id: 7, tpl: 'tpl:ca18', x: 50, y: 60, psi: 3, u: 2, fishing: true }],
  anchors: [{ id: 'BC', st: 'stow', chain: 0, ax: null, ay: null, bx: 2, by: 25 }, { id: 'BP', st: 'hold', chain: 80.4, ax: 12, ay: 34, bx: -2, by: 25 }], h: 14.2, dev: { tv: { v: 'bridge' } }, bn: 'MẮC CẠN', ...o
});

test('gói số liệu: đóng rồi mở ra như cũ, dưới 1,5 KB, đi qua JSON được', () => {
  const s = JSON.stringify(packState(frame())); assert.ok(s.length < 1500, s.length + ' ký tự');
  const m = openState(JSON.parse(s)); near(m.st.x, 1234.5678, 1e-3); near(m.st.psi, 1.234567, 1e-5); near(m.st.delta, -0.2, 1e-5); near(m.e.tide, 1.25, 1e-5); near(m.e.vis, 9000, 1e-3);
  assert.deepEqual(m.e.lights, { mast: true, port: true }); assert.equal(m.e.bolt, null); assert.deepEqual(m.segs[0], [0, 0, 1, 2, 3, 4, 'nylon', 0.5]);
  assert.deepEqual(m.tr[0], { id: 7, tpl: 'tpl:ca18', x: 50, y: 60, psi: 3, u: 2, fishing: true });
  assert.equal(m.an[0].ax, null); assert.equal(m.an[1].ax, 12); near(m.an[1].chain, 80.4, 1e-3); assert.equal(m.bn, 'MẮC CẠN'); assert.deepEqual(m.v, { ship: 1, terr: 4, objs: 5 }); assert.equal(m.n, 3); assert.equal(m.o, 2);
});

test('gói tàu: bỏ ảnh bản vẽ, giữ mô hình', () => {
  const d = JSON.parse(castShip({ L: 62, model: { parts: [{ k: 'hull' }], img: 'data:image/png;base64,' + 'A'.repeat(5000) } }, 'high'));
  assert.equal(d.q, 'high'); assert.equal(d.p.L, 62); assert.equal(d.p.model.parts.length, 1); assert.equal(d.p.model.img, undefined);
});

test('địa hình: đóng / mở đúng độ cao (sai ≤ 5 cm), lớp đáy, chỗ đọc từ hải đồ và chỗ không', () => {
  const n = 9, N = n * n, raw = { n, cx: 100, cy: -200, Df: 700, ax: new Float32Array(n).map((_, i) => (i - 4) * 12.5), cls: new Uint8Array(N), dep: new Float32Array(N), zz: new Float32Array(N).fill(NaN), rk: new Uint8Array(N).map((_, i) => (i % 5 === 0 ? 1 : 0)), lines: { roads: [[[101.23, -205.5], [140, -180]]], walls: [] } };
  for (let i = 0; i < N; i++) { const k = i % 3; raw.cls[i] = k; if (k === 0) { raw.dep[i] = -5; if (i % 2) raw.zz[i] = 163.27 - i; } else raw.dep[i] = 12.34 + i / 7; }
  const b = packTerr(raw, 6), o = openTerr(b.buffer), r = o.raw; assert.equal(o.o, 6); assert.equal(r.n, n); assert.equal(r.cx, 100); assert.equal(r.cy, -200); assert.equal(r.Df, 700); assert.deepEqual([...r.ax], [...raw.ax]); assert.deepEqual([...r.rk], [...raw.rk]); near(r.lines.roads[0][0][0], 101.23, 0.051); near(r.lines.roads[0][0][1], -205.5, 0.051); assert.equal(r.lines.walls.length, 0);
  for (let i = 0; i < N; i++) { assert.equal(r.cls[i], raw.cls[i]); if (Number.isNaN(raw.zz[i])) { assert.ok(Number.isNaN(r.zz[i])); near(r.dep[i], raw.dep[i], 0.0501); } else near(r.zz[i], raw.zz[i], 0.0501); }
  const lech = new Uint8Array(b.length + 3); lech.set(b, 3); assert.deepEqual([...openTerr(lech.subarray(3)).raw.cls], [...raw.cls], 'vùng nhớ lệch 4 byte vẫn mở được');
  assert.deepEqual(openTerr(packTerr(null, 8)), { o: 8, raw: null });
});

test('cầu bến, đèn, tàu đậu: mở ra có độ sâu đúng ở chân đèn và chỗ neo, bỏ cạnh va chạm của tàu đậu', () => {
  const W = { segs: [{ ax: 0, ay: 0, bx: 100, by: 0, tx: 1, ty: 0, nx: 0, ny: 1, len: 100, depth: 8, top: 4, bi: 0, s0: 0 }, { ship: 'a', ax: 1, ay: 1, bx: 2, by: 2 }], bollards: [{ x: 5, y: 0, top: 4, n: 1, bi: 0, s: 5 }],
    objs: { lights: [{ kind: 'light', x: 30.04, y: 40 }, { kind: 'buoyR', x: 9, y: 9 }], berths: [{ name: 'Cầu 1', id: 1, pts: [[0, 0], [100, 0]], rieng: 'x' }], ships: [{ id: 's1', ref: 'tpl:x', anchors: [{ side: 'P', x: 200, y: 300, chain: 60 }, { side: 'S', x: null, y: null, chain: 0 }] }] }, depthAt: (x) => x / 10 };
  const w = castWorld(JSON.parse(packObjs(W, { 'tpl:x': { L: 50 } }, 2))); assert.equal(w.segs.length, 1); assert.equal(w.objs.berths[0].name, 'Cầu 1'); assert.equal(w.objs.berths[0].rieng, undefined); assert.equal(w.objs.ships.length, 1);
  near(w.depthAt(30.04, 40), 3.004, 1e-3); near(w.depthAt(200, 300), 20, 1e-3); assert.equal(w.depthAt(1, 2), 30, 'chỗ khác: coi như sâu 30 m');
});

// tàu chạy đều 5 m/s, laptop gửi 30 gói / giây, mạng trễ jit(i) ms, đồng hồ hai máy lệch off
function run({ jit, off = 5e6, sec = 6, x = (t) => 5 * t }) {
  const B = new CastBuffer(), Q = []; for (let i = 0; i < sec * 30; i++) { const c = i * 1000 / 30; Q.push([c + off + jit(i), openState(packState(frame({ c, st: { x: x(c / 1000), y: 0, psi: 6.2 + c / 1e4, delta: 0 }, e: { ...frame().e, t: c / 1000, wt: c / 500 } })))]); }
  for (let i = 1; i < Q.length; i++) Q[i][0] = Math.max(Q[i][0], Q[i - 1][0]); // đường truyền TCP: tới trễ nhưng không đảo thứ tự
  let k = 0, last = null, back = 0, big = 0, n = 0; const out = [];
  for (let now = off; now < off + sec * 1000; now += 1000 / 60) { while (k < Q.length && Q[k][0] <= now) { B.push(Q[k][1], Q[k][0]); k++; } const m = B.sample(now); if (!m || now < off + 2500) continue; if (last !== null) { const d = m.st.x - last; if (d < -1e-3) back++; big = Math.max(big, d); n++; } last = m.st.x; out.push({ now: now - off, x: m.st.x, t: m.e.t, wt: m.e.wt }); }
  return { B, back, big, n, out };
}

test('nội suy: mạng trồi sụt 40 ms thì tàu vẫn trôi đều, không giật lùi, trễ dưới 0,2 s', () => {
  let s = 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, r = run({ jit: () => 5 + rnd() * 40 }), step = 5 / 60;
  assert.equal(r.back, 0, 'giật lùi'); assert.ok(r.big < step * 1.6, `bước lớn nhất ${r.big.toFixed(3)} m, đều là ${step.toFixed(3)} m`); const e = r.out[r.out.length - 1]; assert.ok(e.now / 1000 - e.t < 0.2, 'trễ ' + (e.now / 1000 - e.t).toFixed(3) + ' s'); near(e.wt / e.t, 2, 0.01);
});

test('rớt vài gói thì nối tiếp ngắn, mất hẳn thì đứng lại chứ không trôi mãi', () => {
  const B = new CastBuffer(); for (let i = 0; i < 90; i++) { const c = i * 1000 / 30; B.push(openState(packState(frame({ c, st: { x: c / 200, y: 0, psi: 0, delta: 0 }, e: { ...frame().e, t: c / 1000 } }))), c + 10); }
  const end = 89 * 1000 / 30, a = B.sample(end + 200).st.x, b = B.sample(end + 5000).st.x; assert.ok(b - end / 200 < 0.8, 'nối tiếp tối đa 0,15 s'); near(b, B.sample(end + 9000).st.x, 1e-9); assert.ok(a <= b);
});

test('bài mới / dời gốc tọa độ thì bỏ gói cũ, không kéo tàu bay từ chỗ cũ sang', () => {
  const B = new CastBuffer(), P = (c, x, org, t) => openState(packState(frame({ c, org, st: { x, y: 0, psi: 0, delta: 0 }, e: { ...frame().e, t } })));
  for (let i = 0; i < 30; i++) B.push(P(i * 33, 100, 1, i / 30), i * 33 + 5); B.push(P(1000, 9000, 2, 1), 1005);
  assert.equal(B.b.length, 1); assert.equal(B.sample(1010).st.x, 9000);
  B.push(P(1033, 9000, 2, 0), 1040); assert.equal(B.b.length, 1, 'giờ bài lùi về đầu cũng bỏ gói cũ');
});

test('góc mũi tàu nội suy qua 360° theo đường ngắn; tàu khác mới xuất hiện đứng đúng chỗ', () => {
  const B = new CastBuffer(), a = openState(packState(frame({ c: 0, st: { x: 0, y: 0, psi: 6.27, delta: 0 }, tr: [] }))), b = openState(packState(frame({ c: 100, st: { x: 0, y: 0, psi: 0.01, delta: 0 } })));
  const m = B.mix(a, b, 0.5); near(Math.sin(m.st.psi), Math.sin(-0.0016), 2e-3); assert.equal(m.tr[0].x, 50);
});

test('độ nét và góc nhìn', () => { assert.equal(resWidth('nhe'), 1280); assert.equal(resWidth('la'), 2200); assert.ok(CAST_VIEWS.includes('bridge') && CAST_VIEWS.includes('follow')); });
