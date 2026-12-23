// Tàu lắc theo sóng (motion.js) và nước tràn boong (deckflow.js) — phần hình ảnh, thuần JS
import test from 'node:test';
import assert from 'node:assert/strict';
import { ShipMotion, waveFit, waveK, pitchPeriod } from '../src/motion.js';
import { DeckFlow } from '../src/deckflow.js';

const G = 9.81;
// sóng đều chạy ngược mũi tàu, tàu chạy kn hl/h; K: nhịp sóng
function heave({ L, B, A, lam, kn, K, sec = 200 }) {
  const k = 2 * Math.PI / lam, om = Math.sqrt(G * k), m = new ShipMotion(); let mp = 0, ms = 0, dive = 0, cross = 0, pp = 0;
  for (let t = 0; t < sec; t += 1 / 30) {
    const y = kn * 0.5144 * t, h = (bx) => A * Math.sin(-k * (y + bx) - om * K * t), q = waveFit(h, L, B); m.step(q, L, B, t);
    if (t > 40) { mp = Math.max(mp, Math.abs(m.p)); ms = Math.max(ms, Math.abs(q.p)); dive = Math.max(dive, h(L / 2) - (m.z + L / 2 * Math.sin(m.p))); if (pp < 0 && m.p >= 0) cross++; } pp = m.p;
  }
  return { mp, ms, dive, per: (sec - 40) / cross };
}

test('nhịp sóng mặc định ×2, chỉnh ×1…×4', () => { assert.equal(waveK({}), 2); assert.equal(waveK(undefined), 2); assert.equal(waveK({ waveK: 1 }), 1); assert.equal(waveK({ waveK: 9 }), 4); });

test('mặt phẳng khớp mặt sóng: đúng độ cao, độ dốc dọc và ngang', () => {
  const q = waveFit((x, y) => 1.5 + 0.03 * x + 0.05 * y, 60, 10);
  assert.ok(Math.abs(q.z - 1.5) < 1e-9); assert.ok(Math.abs(q.p - Math.atan(0.03)) < 1e-9); assert.ok(Math.abs(q.r - Math.atan(0.05)) < 1e-9);
});

test('lắc dọc có quán tính: mũi chúi sâu hơn mặt sóng, nhịp ×2 thì lắc nhanh gần gấp đôi', () => {
  const a = heave({ L: 57, B: 10, A: 1.6, lam: 225, kn: 12, K: 1 }), b = heave({ L: 57, B: 10, A: 1.6, lam: 225, kn: 12, K: 2 });
  assert.ok(b.mp > b.ms * 1.4, `lắc dọc vượt độ dốc sóng: ${b.mp} / ${b.ms}`); assert.ok(b.dive > 1.6, 'nước dâng ở mũi ' + b.dive.toFixed(1) + ' m'); assert.ok(a.per / b.per > 1.4 && a.per / b.per < 2, `chu kỳ ${a.per.toFixed(1)} → ${b.per.toFixed(1)} s`);
});

test('không nổ số khi khung hình thưa (×8) và tua lại thì đứng ngay theo sóng', () => {
  const m = new ShipMotion(); for (let t = 0; t < 300; t += 0.8) m.step({ z: 2 * Math.sin(t), p: 0.2 * Math.sin(t * 1.3), r: 0.3 * Math.cos(t) }, 18, 5, t);
  assert.ok(Number.isFinite(m.z + m.p + m.r) && Math.abs(m.p) <= 0.5 && Math.abs(m.r) <= 0.6 && Math.abs(m.z) < 8);
  m.step({ z: 1, p: 0.1, r: 0 }, 18, 5, 5); assert.equal(m.z, 1); assert.equal(m.p, 0.1); assert.ok(pitchPeriod(102) > pitchPeriod(57));
});

const flat = (p = 0, z0 = 0) => (x, y, z) => z0 + z * Math.cos(p) + x * Math.sin(p); // tàu chúi / ngóc góc p
function deck(zAt) { return new DeckFlow({ xa: -28, xf: 28 }, () => 3, (x) => (x > 15 ? 5 * Math.sqrt(Math.max(0, 1 - ((x - 15) / 13.5) ** 2)) : 5), zAt); }
const seaOf = (F, f) => { const s = new Float32Array(F.NX * 2); for (let i = 0; i < F.NX; i++) s[i * 2] = s[i * 2 + 1] = f(F.xs[i]); return s; };
const at = (F, x) => { let m = 0; for (let i = 0; i < F.NX; i++) if (Math.abs(F.xs[i] - x) < 1.5) for (let j = 0; j < F.NY; j++) m = Math.max(m, F.h[i * F.NY + j]); return m; };

test('biển thấp hơn mép boong: boong khô, khỏi tính', () => { const F = deck(); assert.equal(F.step(0.1, flat(), seaOf(F, () => 1)), false); assert.equal(F.vol, 0); });

test('sóng cao hơn mũi: nước ùa lên boong mũi, chảy về phía lái, rồi đổ ra mạn và khô', () => {
  const F = deck(), up = seaOf(F, (x) => (x > 18 ? 4.2 : 0)), low = seaOf(F, () => 0);
  for (let i = 0; i < 25; i++) F.step(0.04, flat(), up, 3); assert.ok(at(F, 24) > 0.3, 'mũi ngập ' + at(F, 24).toFixed(2)); const v0 = F.vol;
  let mid = 0, side = 0; for (let i = 0; i < 100; i++) { F.step(0.04, flat(0.06), low, 0); mid = Math.max(mid, at(F, 8)); side = Math.max(side, ...F.out); }
  assert.ok(mid > 0.02, 'nước chảy về giữa tàu khi mũi ngóc lên: ' + mid.toFixed(3)); assert.ok(side > 0.05, 'có nước đổ qua mép mạn'); assert.ok(F.vol < v0 * 0.45, `thoát dần ${v0.toFixed(0)} → ${F.vol.toFixed(0)}`);
  for (let i = 0; i < 400; i++) F.step(0.04, flat(), low, 0); assert.ok(at(F, 24) < 0.03, 'sau vài chục giây gần khô');
  for (const h of F.h) assert.ok(h >= 0 && h < 2.6 && Number.isFinite(h));
});

test('nước vòng qua thượng tầng, không trèo lên nóc', () => {
  const F = deck((x, y) => (x > -5 && x < 5 && Math.abs(y) < 3.2 ? 5.6 : 3)), up = seaOf(F, (x) => (x > 14 ? 4.4 : 0));
  let roof = 0, aft = 0; for (let n = 0; n < 300; n++) { F.step(0.04, flat(0.05), up, 3); for (let i = 0; i < F.NX; i++) for (let j = 0; j < F.NY; j++) { const k = i * F.NY + j; if (F.Z[k] > 5) roof = Math.max(roof, F.h[k]); else if (F.xs[i] < -5.5) aft = Math.max(aft, F.h[k]); } }
  assert.equal(roof, 0, 'nóc nhà khô'); assert.ok(aft > 0.005, 'nước lách hai bên ra sau: ' + aft.toFixed(3));
});
