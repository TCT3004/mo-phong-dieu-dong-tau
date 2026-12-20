// Thủy triều theo bảng (tide.js): số liệu tự tạo (không dùng bảng thật — bảng thật là file riêng của người dùng)
import test from 'node:test';
import assert from 'node:assert/strict';
import { validTide, mergeTide, tideMonths, mainHeight, convHeight, portHeight, portMix, tideHeight, tideState, eventsBetween, mixEvents, localMin, hhmm, cleanTide } from '../src/tide.js';

// triều nhật triều giả: chu kỳ 24,8 giờ, biên độ 1,8 m quanh 2 m; nước lớn / ròng lấy đúng đỉnh / đáy của hàm
const P = 24.8 * 60, PH = 300; // phút
const f = (t) => 2 + 1.8 * Math.cos(2 * Math.PI * (t - PH) / P);
function month(y, mo) {
  const nd = new Date(Date.UTC(y, mo, 0)).getUTCDate(), gio = [], nlnr = [];
  for (let d = 1; d <= nd; d++) {
    const t0 = localMin(y, mo, d); gio.push(Array.from({ length: 24 }, (_, h) => Math.round(f(t0 + h * 60) * 10) / 10));
    const ev = []; for (let k = Math.ceil((t0 - PH) / (P / 2)); PH + k * P / 2 < t0 + 1440; k++) { const t = PH + k * P / 2; if (t >= t0) ev.push({ k: k % 2 === 0 ? 'NL' : 'NR', t: hhmm(t), h: Math.round(f(t) * 10) / 10 }); }
    nlnr.push(ev);
  }
  return { gio, nlnr };
}
const lin = (a, b) => Array.from({ length: 41 }, (_, i) => Math.round((a * (4 - i * 0.1) + b) * 10) / 10);
const file = (months) => ({ app: 'mo-phong-dieu-dong-tau', loai: 'thuy-trieu', v: 1, tram: { ten: 'Trạm A', lat: 20.67, lon: 106.82 },
  thang: Object.fromEntries(months.map(([y, m]) => [y + '-' + String(m).padStart(2, '0'), month(y, m)])),
  cang: [{ ten: 'Cảng B', lat: 21.2, lon: 107.55, mtb: 2.3, dNL: -5, dNR: 34, doi: lin(0.85, 0.1) }, { ten: 'Cảng C', lat: 21.13, lon: 107.62, mtb: 2, dNL: 20, dNR: -70, doi: lin(1.1, 0) }] });

test('kiểm tra file, gộp tháng (tháng trùng thì thay)', () => {
  const T = file([[2026, 11]]);
  assert.equal(validTide(T), '');
  assert.match(validTide({ loai: 'doi-tuong-hai-do' }), /Không phải file thủy triều/);
  const bad = file([[2026, 11]]); bad.thang['2026-11'].gio.pop(); assert.match(validTide(bad), /30 ngày × 24 giờ/);
  const U = file([[2026, 12]]); U.thang['2026-12'].gio[0][0] = 9;
  let M = mergeTide(T, U); assert.deepEqual(tideMonths(M), ['2026-11', '2026-12']);
  const V = file([[2026, 12]]); M = mergeTide(M, V); assert.equal(M.thang['2026-12'].gio[0][0], V.thang['2026-12'].gio[0][0]);
  mainHeight(M, localMin(2026, 12, 3)); assert.ok(!('_pts' in cleanTide(M)));
});

test('trạm chính: qua đúng số từng giờ, đỉnh đúng giờ nước lớn, ngoài số liệu = null, liền qua tháng', () => {
  const T = file([[2026, 11], [2026, 12]]), d0 = localMin(2026, 12, 5);
  for (let h = 0; h < 24; h++) assert.ok(Math.abs(mainHeight(T, d0 + h * 60) - T.thang['2026-12'].gio[4][h]) < 0.051);
  for (const e of T.thang['2026-12'].nlnr[9]) {
    const [hh, mm] = e.t.split(':').map(Number), t = localMin(2026, 12, 10, hh, mm), v = mainHeight(T, t);
    assert.ok(Math.abs(v - e.h) < 1e-9);
    const s = e.k === 'NL' ? 1 : -1; assert.ok(s * (v - mainHeight(T, t - 20)) >= -1e-9 && s * (v - mainHeight(T, t + 20)) >= -1e-9, 'không vượt đỉnh / đáy');
  }
  assert.equal(mainHeight(T, localMin(2027, 1, 2)), null);
  const a = mainHeight(T, localMin(2026, 11, 30, 23, 59)), b = mainHeight(T, localMin(2026, 12, 1, 0, 1)); assert.ok(Math.abs(a - b) < 0.02);
});

test('cảng phụ: đổi độ cao theo bảng, dời giờ nước lớn / ròng', () => {
  const T = file([[2026, 12]]), B = T.cang[0];
  assert.ok(Math.abs(convHeight(B.doi, 3.0) - (0.85 * 3 + 0.1)) < 0.06);
  assert.ok(Math.abs(convHeight(B.doi, 4.6) - (0.85 * 4.6 + 0.1)) < 0.08, 'ngoài bảng kéo dài theo độ dốc');
  const ev = eventsBetween(T, localMin(2026, 12, 8), localMin(2026, 12, 9), 21.2, 107.55);
  const evA = eventsBetween(T, localMin(2026, 12, 8) - 200, localMin(2026, 12, 9) + 200, 20.67, 106.82);
  for (const q of ev) {
    const m = evA.find((x) => x.k === q.k && Math.abs(x.t + (q.k === 'NL' ? -5 : 34) - q.t) < 1e-6); assert.ok(m, 'giờ dời đúng ' + q.k);
    assert.ok(Math.abs(q.h - convHeight(B.doi, m.h)) < 1e-9);
    const v = portHeight(T, B, q.t), s = q.k === 'NL' ? 1 : -1; assert.ok(Math.abs(v - q.h) < 1e-6);
    assert.ok(s * (v - portHeight(T, B, q.t - 15)) >= -1e-9 && s * (v - portHeight(T, B, q.t + 15)) >= -1e-9);
  }
});

test('pha hai cảng gần nhất: trọng số, không nhảy khi đổi cặp cảng, trạng thái lên / xuống', () => {
  const T = file([[2026, 12]]);
  assert.deepEqual(portMix(T, 21.2, 107.55).map((q) => [q.p.ten, q.w]), [['Cảng B', 1]]);
  const m = portMix(T, 21.165, 107.585); assert.equal(m.length, 2); assert.ok(Math.abs(m[0].w + m[1].w - 1) < 1e-9 && m[0].w >= m[1].w);
  const t = localMin(2026, 12, 12, 10); let prev = null, mj = 0;
  for (let lon = 106.6; lon < 107.9; lon += 0.0005) { const h = tideHeight(T, t, 20.95, lon); if (prev !== null) mj = Math.max(mj, Math.abs(h - prev)); prev = h; }
  assert.ok(mj < 0.01, 'mực nước liền khi đi qua vùng giữa các cảng: ' + mj);
  const ev = mixEvents(T, portMix(T, 21.165, 107.585));
  for (let i = 3; i < 8; i++) {
    const a = ev[i], b = ev[i + 1], mid = (a.t + b.t) / 2, st = tideState(T, mid, 21.165, 107.585);
    assert.equal(st.rising, b.k === 'NL'); assert.ok(Math.abs(Math.abs(st.s) - 1) < 1e-6); assert.equal(st.next.t, b.t);
    assert.ok(Math.abs(tideState(T, a.t + 1, 21.165, 107.585).s) < 0.01, 'dòng yếu nhất lúc nước lớn / ròng');
  }
  assert.equal(tideState(T, localMin(2027, 3, 1), 21.2, 107.55), null);
});
