// Đèn hàng hải theo COLREG: góc chiếu + mép mờ, vị trí đèn của mọi tàu mẫu, đèn từ thư viện bàn vẽ
import test from 'node:test';
import assert from 'node:assert/strict';
import { sectIntensity, navIntensity, checkLights, colregPlan } from '../src/navlights.js';
import { TPL } from '../src/fleet_tpl.js';
import { templateShip } from '../src/fleet.js';
import { buildModel } from '../src/shipdraw/model.js';
import { makeTemplate } from '../src/shipdraw/template.js';
import { FIT_KINDS, mirrorFit, navPoints } from '../src/shipdraw/fittings.js';

test('góc chiếu: thẳng mũi thấy đèn cột + hai đèn mạn, thẳng lái chỉ thấy đèn lái', () => {
  for (const k of ['mast1', 'sideP', 'sideS']) assert.equal(navIntensity(k, 0), 1, k + ' thẳng mũi');
  assert.equal(navIntensity('stern', 0), 0);
  for (const k of ['mast1', 'mast2', 'sideP', 'sideS']) assert.equal(navIntensity(k, 180), 0, k + ' thẳng lái phải tắt');
  assert.equal(navIntensity('stern', 180), 1);
  assert.equal(navIntensity('sideS', -90), 0, 'đèn xanh không thấy từ mạn trái');
  assert.equal(navIntensity('sideP', 90), 0, 'đèn đỏ không thấy từ mạn phải');
  assert.equal(navIntensity('sideS', 90), 1); assert.equal(navIntensity('sideP', -90), 1);
  for (const k of ['anchF', 'anchA', 'nuc']) for (const b of [0, 90, 180, -135]) assert.equal(navIntensity(k, b), 1);
});
test('mép góc chiếu theo Phụ lục I §9: 22,5° sau chính ngang còn 50 %, quá 5° thì tắt; đèn mạn qua mũi tắt trong 2°', () => {
  assert.equal(sectIntensity('mast', 112.5), 0.5); assert.equal(sectIntensity('mast', -112.5), 0.5);
  assert.equal(sectIntensity('mast', 117.6), 0); assert.equal(sectIntensity('mast', 100), 1);
  assert.equal(sectIntensity('stbd', 112.5), 0.5); assert.equal(sectIntensity('stbd', 118), 0);
  assert.equal(sectIntensity('stbd', -2.5), 0); assert.ok(sectIntensity('stbd', -1) > 0);
  assert.equal(sectIntensity('stern', 180 - 67.5), 0.5); assert.equal(sectIntensity('stern', 105), 0);
  // đèn cột và đèn lái nối nhau quanh 112,5° (không có khoảng tối ở giữa)
  for (let b = 100; b <= 125; b += 0.5) assert.ok(sectIntensity('mast', b) + sectIntensity('stern', b) >= 0.5 - 1e-9, 'hở ở ' + b);
});

const dimsOf = (p) => { const T = ((+p.tf || 3) + (+p.ta || 3)) / 2; return { L: +p.loa, B: +p.B, D: +p.D || T * 1.6, T, cb: +p.cb || 0.6 }; };
test('mọi tàu mẫu trong kho đặt đèn đúng COLREG (đủ đèn, độ cao, khoảng cách, đèn mạn không trước đèn cột…)', () => {
  for (const t of TPL) {
    const p = templateShip('tpl:' + t.id) || templateShip(t.id); assert.ok(p, t.id);
    const g = buildModel(p.model, dimsOf(p)), w = g.warn.filter((s) => s.startsWith('Đèn'));
    assert.deepEqual(w, [], t.id + ': ' + w.join(' | '));
    const L = +p.loa, n1 = g.lights.filter((l) => l.key === 'mast1').length, n2 = g.lights.filter((l) => l.key === 'mast2').length;
    assert.equal(n1, 1, t.id); if (L >= 50) assert.equal(n2, 1, t.id + ' ≥ 50 m có đèn cột sau');
  }
  const m = makeTemplate(), g = buildModel(m, { L: 62, B: 9.5, D: 5, T: 3, cb: 0.5 });
  assert.deepEqual(g.warn.filter((s) => s.startsWith('Đèn')), []);
});
test('kiểm tra vị trí đèn bắt lỗi: đèn mạn trước đèn cột, thiếu đèn cột sau, hai đèn cột gần nhau', () => {
  const hull = { xa: -30, xf: 30, deckZ: () => 5, hb: () => 4.5 }, dims = { L: 60, B: 9 };
  const base = [{ key: 'mast1', x: 25, y: 0, z: 15 }, { key: 'mast2', x: -6, y: 0, z: 20 }, { key: 'sideP', x: 5, y: -4.6, z: 11 }, { key: 'sideS', x: 5, y: 4.6, z: 11 }, { key: 'stern', x: -29.5, y: 0, z: 6.5 }, { key: 'anchF', x: 26, y: 0, z: 12 }, { key: 'anchA', x: -29, y: 0, z: 7 }];
  assert.deepEqual(checkLights(base, hull, dims), []);
  const msg = (ls) => checkLights(ls, hull, dims).map((v) => v.msg).join(' | ');
  assert.match(msg(base.filter((l) => l.key !== 'mast2')), /đèn cột sau/);
  assert.match(msg(base.map((l) => (l.key === 'mast1' ? Object.assign({}, l, { x: 2 }) : l))), /trước đèn cột trước/);
  assert.match(msg(base.map((l) => (l.key === 'mast2' ? Object.assign({}, l, { x: 10 }) : l))), /nửa chiều dài/);
  assert.match(msg(base.map((l) => (l.key === 'sideS' ? Object.assign({}, l, { z: 14 }) : l))), /¾/);
});
test('kế hoạch đặt đèn tàu mẫu: tàu ≥ 50 m có hai đèn cột đúng khoảng cách, tàu nhỏ đèn cột ngay trên đèn mạn', () => {
  const deck = () => 5;
  const a = colregPlan({ mast1: [0, 18], side: [4, 11], stern: [-30, 6], anchF: [29, 8], nuc: [0, 15] }, deck, 62, 9.5);
  assert.ok(31 - a.mast1[0] <= 62 / 4 && a.mast1[0] - a.mast2[0] >= 31 && a.mast2[1] - a.mast1[1] >= 4.5 && a.anchF[1] - a.anchA[1] >= 4.5);
  const b = colregPlan({ mast1: [-1, 14], side: [6, 8] }, deck, 40, 8);
  assert.ok(b.mast1[0] >= b.side[0] && b.mast1[1] - 5 >= 8);
});
test('thư viện có đủ đèn hàng hải; nhân bản đèn mạn sang mạn kia đổi màu; đèn từ thư viện thay đèn vẽ ở cây chi tiết', () => {
  for (const k of ['navmast', 'navport', 'navstbd', 'navstern', 'navanchor', 'navnuc']) assert.equal(FIT_KINDS[k].g, 'Đèn, còi', k);
  assert.equal(mirrorFit({ id: 'a', kind: 'navport', x: 3, y: -4, z: 10 }).kind, 'navstbd');
  const nn = navPoints({ kind: 'navnuc', h: 2.4 }); assert.equal(nn.length, 2); assert.ok(Math.abs(nn[0].w - nn[1].w - 2) < 1e-9);
  const m = makeTemplate(); m.fits = (m.fits || []).concat([{ id: 'L1', kind: 'navport', x: 3.2, y: -5.2, z: 10.5, l: 0.32, w: 0.24, h: 0.42 }, { id: 'L2', kind: 'navstbd', x: 3.2, y: 5.2, z: 10.5, l: 0.32, w: 0.24, h: 0.42 }]);
  const g = buildModel(m, { L: 62, B: 9.5, D: 5, T: 3, cb: 0.5 }), sp = g.lights.filter((l) => l.key === 'sideP');
  assert.equal(sp.length, 1); assert.equal(sp[0].lib, 'L1'); assert.ok(Math.abs(sp[0].y + 5.2) < 1e-9 && Math.abs(sp[0].z - 10.71) < 0.01);
});
