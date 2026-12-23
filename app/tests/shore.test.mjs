// Đảo là rào chắn cứng (shore.js): tàu không vào được đất dù máy, dòng chảy đẩy; lùi máy thì ra; đặt trong đảo thì biết
import test from 'node:test';
import assert from 'node:assert/strict';
import { hullRing, landHits, shoreStep, buried } from '../src/shore.js';

const DT = 0.1, L = 57, B = 10, ring = hullRing(L, B);
// chạy tàu đơn giản: gia tốc máy a (m/s², + tới), dòng chảy (cE, cN); trả lịch sử va
function run(S, land, sec, { a = 0, cE = 0, cN = 0, st = { on: false, t: -99, v: 0 }, t0 = 0, r = 0 } = {}) {
  const hits = [];
  for (let t = t0; t < t0 + sec; t += DT) {
    const p = { x: S.x, y: S.y, psi: S.psi }; S.u += (a - 0.01 * S.u) * DT; S.r += (r - 0.2 * S.r) * DT; S.cE = cE; S.cN = cN; S.psi += S.r * DT;
    S.x += (S.u * Math.sin(S.psi) + S.v * Math.cos(S.psi) + cE) * DT; S.y += (S.u * Math.cos(S.psi) - S.v * Math.sin(S.psi) + cN) * DT;
    const v = shoreStep(land, ring, p, S, st, t, DT); if (v) hits.push([t, v]);
    assert.equal(landHits(land, ring, S), 0, 'thân tàu không lấn vào đất lúc ' + t.toFixed(1) + ' s');
  }
  return { hits, st };
}
const ship = (o) => Object.assign({ x: 0, y: 0, psi: 0, u: 0, v: 0, r: 0, cE: 0, cN: 0 }, o);
const isle = (x, y) => Math.abs(x) < 200 && y > 100 && y < 300; // đảo rộng chắn trước mũi

test('đâm thẳng vào đảo: dừng hẳn ở mép, không xuyên qua, máy vẫn tiến cũng không vào thêm', () => {
  const S = ship({ u: 6 }), { hits, st } = run(S, isle, 400, { a: 0.06 });
  assert.ok(hits.length === 1 && hits[0][1] > 4, 'chạm một lần, ghi tốc độ lúc chạm: ' + JSON.stringify(hits));
  assert.ok(S.y + L / 2 > 99 && S.y + L / 2 <= 100.01, 'mũi nằm sát mép đảo: ' + (S.y + L / 2).toFixed(2)); assert.ok(Math.abs(S.u) < 0.05); assert.ok(st.on);
});

test('dòng chảy, tàu tắt máy: dạt tới đảo thì nằm lại, không trôi vào trong', () => {
  const S = ship({ psi: Math.PI / 2 }); run(S, isle, 900, { cN: 0.7 }); // nằm ngang, dòng đẩy mạn vào đảo
  assert.ok(S.y + B / 2 <= 100.01 && S.y > 85, 'mạn tựa mép đảo: y = ' + S.y.toFixed(1)); assert.equal(S.cN, 0, 'đang tựa đảo thì tốc độ so với đất bằng 0');
});

test('sau khi va: lùi máy ra được, kể cả khi dòng đang ép vào', () => {
  const S = ship({ u: 5 }), a = run(S, isle, 120, { a: 0.05, cN: 0.4 }), y0 = S.y, b = run(S, isle, 120, { a: -0.06, cN: 0.4, st: a.st, t0: 120 });
  assert.ok(S.y < y0 - 60, 'đã rời đảo: ' + (y0 - S.y).toFixed(0) + ' m'); assert.equal(b.st.on, false, 'rời ra vài giây thì hết báo');
});

test('hòn nhỏ 8 m sát mạn (không nằm trên trục tàu) vẫn chặn được', () => {
  const rock = (x, y) => Math.hypot(x - 4.2, y - 90) < 4, S = ship({ u: 4 }), { hits } = run(S, rock, 60, { a: 0.02 });
  assert.ok(hits.length >= 1 && S.y < 90, 'dừng trước hòn: y = ' + S.y.toFixed(1));
});

test('khoảng cách giữa các điểm dò không quá 4 m; đặt giữa đảo thì nhận ra, sát mép thì không', () => {
  for (const [l, b] of [[18, 5.4], [57, 10], [120, 20]]) { const R = hullRing(l, b); for (const p of R) assert.ok(R.some((q) => q !== p && Math.hypot(q[0] - p[0], q[1] - p[1]) < 5.2), 'điểm dò lẻ loi ở ' + p); }
  assert.equal(buried(isle, ring, ship({ y: 200 })), true); assert.equal(buried(isle, ring, ship({ y: 110, psi: 0 })), false); assert.equal(buried(isle, ring, ship({})), false);
});

test('đang lấn sẵn một phần (đặt sát bờ): đi ra được, không vào sâu thêm', () => {
  const S = ship({ y: 76 }), st = { on: false, t: -99, v: 0 }, n0 = landHits(isle, ring, S); assert.ok(n0 > 0);
  const step = (a) => { const p = { x: S.x, y: S.y, psi: 0 }; S.u += a * DT; S.y += S.u * DT; shoreStep(isle, ring, p, S, st, 0, DT); };
  for (let i = 0; i < 300; i++) step(0.05); assert.ok(landHits(isle, ring, S) <= n0, 'máy tiến không làm lấn thêm');
  for (let i = 0; i < 600; i++) step(-0.05); assert.equal(landHits(isle, ring, S), 0); assert.ok(S.y < 60);
});
