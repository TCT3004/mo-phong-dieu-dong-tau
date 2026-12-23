// 0.5.6: vỏ nhiều mặt cắt, chi tiết tự vẽ trên 3D (tròn xoay, ống / dây, lan can, khối đùn), chữ và vạch sơn trên vỏ
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildModel, hullOnly, hullSectionAt, pchip, fitItems, MARK_DEF } from '../src/shipdraw/model.js';
import { calibrate } from '../src/shipdraw/calib.js';
import { makeTemplate, TEMPLATE_SHIP } from '../src/shipdraw/template.js';
import { fitDefaults, buildFit, FIT_KINDS } from '../src/shipdraw/fittings.js';
import { blockFrom } from '../src/shipdraw/cluster.js';
import { modelGroup, farModel } from '../src/shipdraw/mesh3.js';
import { Acc } from '../src/shipdraw/prims.js';

const P = TEMPLATE_SHIP, ship = { L: P.loa, B: P.B, D: P.D, T: (P.tf + P.ta) / 2, cb: P.cb };
const near = (a, b, e = 0.02) => assert.ok(Math.abs(a - b) <= e, a + ' ≈ ' + b);
const vol = (it) => { let V = 0; for (let t = 0; t < it.idx.length; t += 3) { const p = [0, 1, 2].map((k) => { const v = it.idx[t + k] * 3; return new THREE.Vector3(it.pos[v + 1], it.pos[v + 2], -it.pos[v]); }); V += p[0].dot(p[1].clone().cross(p[2])) / 6; } return V; };
// thay mặt cắt của mẫu bằng n mặt cắt lấy từ chính vỏ đang có
function withSections(ks, edit) {
  const model = makeTemplate(); model.guides = []; const H = hullOnly(model, ship).H, v = model.views.find((q) => q.kind === 'front'), c = calibrate(v, ship); model.parts = model.parts.filter((p) => p.type.join('/') !== 'than/matcat');
  ks.forEach((k, i) => { const x = H.xa + H.L * k; let s = hullSectionAt(H, x); if (edit) s = edit(s, i, x) || s; model.parts.push({ id: 'sec' + i, view: v.id, type: ['than', 'matcat'], kind: 'line', pts: s.map((q) => c.toPx(q)), num: {}, sx: x / ship.L }); }); return { model, H0: H };
}

test('nội suy PCHIP: qua đúng điểm, không vượt đỉnh', () => { const f = pchip([0, 1, 2, 4], [0, 3, 3, 1]); for (const [x, y] of [[0, 0], [1, 3], [2, 3], [4, 1], [-1, 0], [9, 1]]) near(f(x), y, 1e-9); for (let x = 0; x <= 4; x += 0.05) assert.ok(f(x) <= 3 + 1e-9 && f(x) >= -1e-9); });

test('tạo 5 mặt cắt từ vỏ đang có: vỏ gần như không đổi', () => {
  const { model, H0 } = withSections([0.02, 0.2, 0.5, 0.78, 0.93]), H = hullOnly(model, ship).H; assert.equal(H.secX.length, 5); let worst = 0;
  for (let i = 1; i < 40; i++) for (const f of [0.1, 0.3, 0.6, 0.9]) { const x = H0.xa + H0.L * i / 40, z = H0.zBot(x) + (H0.zTop(x) - H0.zBot(x)) * f; worst = Math.max(worst, Math.abs(H0.yAt(x, z, 1) - H.yAt(x, z, 1))); }
  assert.ok(worst < 0.45, 'lệch lớn nhất ' + worst.toFixed(2) + ' m');
});

test('nắn một mặt cắt: vỏ đi đúng qua các điểm của mặt cắt đó, hai mạn như nhau, chỗ xa không đổi', () => {
  let S = null, X = 0; const { model, H0 } = withSections([0.02, 0.2, 0.5, 0.78, 0.93], (s, i, x) => { if (i !== 2) return null; S = s.map((q, k) => [k === 3 ? q[0] + 0.9 : q[0], q[1]]); X = x; return S; }), g = buildModel(model, ship), H = g.hull;
  for (const [y, z] of S.slice(1, -1)) { near(H.yAt(X, z, 1), y, 0.12); near(H.yAt(X, z, -1), y, 0.12); } near(H.yAt(H0.xa + H0.L * 0.05, 3, 1), H0.yAt(H0.xa + H0.L * 0.05, 3, 1), 0.3);
  for (const it of g.items.slice(0, 1)) { assert.ok(it.idx.every((k) => k < it.pos.length / 3)); assert.ok(it.pos.every(Number.isFinite)); }
});

test('hai mặt cắt cùng chỗ (bản cũ vẽ mũi + lái, không ghi vị trí) thì chỉ dùng cái vẽ trước, vỏ như trước', () => {
  const model = makeTemplate(), H0 = hullOnly(model, ship).H, s = model.parts.find((p) => p.type.join('/') === 'than/matcat'); model.parts.push(Object.assign(JSON.parse(JSON.stringify(s)), { id: 'dup' })); const H = hullOnly(model, ship).H; assert.equal(H.secX.length, 0); for (const x of [-20, 0, 20]) near(H.yAt(x, 2, 1), H0.yAt(x, 2, 1), 1e-9);
});

test('khối tròn xoay: đúng bán kính và độ cao theo biên dạng, vẽ biên dạng ngược chiều vẫn hướng ra ngoài, ngả trục được', () => {
  const run = (o) => { const f = Object.assign(fitDefaults('revolve', 60), { id: 'r', x: 0, y: 0, z: 5 }, o), a = fitItems({}, f); return { a, I: buildFit(f, { super: new Acc(0, true) }, []) }; };
  const pr = [[1, 0], [1, 2], [0.5, 3], [0, 3.2]]; let r = run({ pr }); near(r.I.bb[3] - r.I.bb[0], 2, 0.05); near(r.I.bb[5], 8.2, 0.02); assert.ok(r.a.every((it) => vol(it) > 0)); const v = vol(r.a[0]); r = run({ pr: pr.slice().reverse() }); near(vol(r.a[0]), v, 1e-6); r = run({ pr, el: 90 }); near(r.I.bb[3], 3.2, 0.05); near(r.I.bb[5] - r.I.bb[2], 2, 0.05); assert.ok(vol(run({ pr, soft: true }).a[0]) > 0);
});

test('ống / dây, lan can theo nhiều điểm: đi qua mọi điểm, võng đúng, khép kín, lưới', () => {
  const bb = (k, o) => buildFit(Object.assign(fitDefaults(k, 60), { id: 'q', x: 0, y: 0, z: 0 }, o), { super: new Acc(0, true) }, []).bb, q = [[0, 0, 0], [6, 0, 0], [6, 4, 1]];
  let b = bb('pipe', { q, d: 0.2 }); near(b[3], 6.1, 0.02); near(b[4], 4.05, 0.06); b = bb('pipe', { q: [[0, 0, 5], [10, 0, 5]], d: 0.05, sag: 1 }); near(b[2], 3.97, 0.05); b = bb('railp', { q, h: 1.1 }); near(b[5], 2.1, 0.06); const n = (o) => { const a = new Acc(0, true); buildFit(Object.assign(fitDefaults('railp', 60), { id: 'q', x: 0, y: 0, z: 0, q }, o), { super: a, white: a, cgrey: a }, []); return a.idx.length; }; assert.ok(n({ closed: true }) > n({}) && n({ net: true }) > n({}));
  assert.equal(farModel({ fits: [Object.assign(fitDefaults('pipe', 60), { q }), Object.assign(fitDefaults('bin', 60), {})] }).fits.length, 1, 'bản xa giữ đường ống dài, bỏ món nhỏ');
});

test('khối đùn từ đường bao: thành khối góc 3D đứng riêng, đúng số góc và độ cao', () => {
  const model = makeTemplate(); model.guides = []; let k = 0; const ctx = { model, ship, cal: (v) => calibrate(v, ship), uid: (p) => p + 'x' + (++k), geom: null }, n0 = buildModel(model, ship).solids.length, id = blockFrom(ctx, [[-26, -2, 5], [-20, -2, 5], [-18, 0, 5.1], [-20, 2, 5], [-26, 2, 5]], 2.4), g = buildModel(model, ship), s = g.solids.find((q) => q.gid === id);
  assert.equal(g.solids.length, n0 + 1); assert.deepEqual(s.ids, [id]); assert.equal(s.corners[0].length, 5); near(s.z1, 7.5); assert.ok(s.sym); assert.equal(blockFrom(ctx, [[0, 0, 5], [1, 0, 5]]), null); assert.ok(FIT_KINDS.extrude.block && !buildFit({ kind: 'extrude' }, {}, []));
});

test('chữ và vạch sơn: bám mặt vỏ, hai mạn, chữ đọc xuôi; vạch là khối riêng, bấm vào vẫn chọn được vỏ', () => {
  const model = makeTemplate(); model.opts.marks = [{ t: 'mui', text: 'SÔNG CẦU' }, { t: 'lai', text: 'HẢI PHÒNG' }, { t: 'man', text: 'ABC', x: 30 }, { t: 'doc', col: '#1f5fa8' }, { t: 'cheo', x: 44, n: 3, col: '#c23b22' }, { t: 'doc', wl: true, dz: 0.6, w: 0.2 }]; const g = buildModel(model, ship), H = g.hull;
  const nD = g.decals.filter((d) => d.plain); assert.deepEqual(nD.map((d) => d.s), [1, -1, 0, 1, -1]);
  for (const d of nD.filter((q) => q.s)) { for (let i = 0; i < d.pos.length; i += 3) { const [x, y, z] = d.pos.slice(i, i + 3); near(y, d.s * (H.yAt(x, z, d.s) + 0.035), 1e-6); assert.ok(z <= H.zTop(x)); } let m = 0; for (let i = 0; i < d.pos.length / 3; i++) if (d.pos[i * 3] > d.pos[m * 3]) m = i; assert.equal(d.uv[m * 2], d.s > 0 ? 1 : 0, 'nhìn từ ngoài vào chữ đọc xuôi'); }
  const bands = g.items.filter((it) => it.tag === 'paint'); assert.equal(bands.length, 3); for (const b of bands) { assert.ok(b.idx.length > 100 && b.pos.every(Number.isFinite)); for (let i = 0; i < b.pos.length; i += 3) assert.ok(b.pos[i + 2] <= H.zTop(b.pos[i]) + 1e-6); }
  const hid = model.parts.find((p) => p.type[0] === 'than' && p.type[1] === 'baoman').id; assert.ok(bands.every((b) => g.ranges[hid].some((r) => g.items[r.it] === b))); const grp = modelGroup(THREE, g); assert.equal(grp.children.length >= g.items.length, true); assert.ok(Object.keys(MARK_DEF).length === 5);
  model.opts.marks = [{ t: 'la' }, { t: 'mui', text: '  ' }]; assert.equal(buildModel(model, ship).decals.length, 0);
});
