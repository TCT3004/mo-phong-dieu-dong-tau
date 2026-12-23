// Cụm nhiều món, màu riêng, thư viện «Của tôi», chi tiết theo điểm (cluster.js, fittings.js, model.js)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildModel } from '../src/shipdraw/model.js';
import { calibrate } from '../src/shipdraw/calib.js';
import { makeTemplate, TEMPLATE_SHIP } from '../src/shipdraw/template.js';
import { FIT_KINDS, FIT_GROUPS, fitDefaults, buildFit, mirrorFit, mainColor, registerLib } from '../src/shipdraw/fittings.js';
import { KINDS2, B2 } from '../src/shipdraw/fittings2.js';
import { modelGroup } from '../src/shipdraw/mesh3.js';
import { Acc } from '../src/shipdraw/prims.js';
import { c3Rings } from '../src/shipdraw/corners.js';
import { unitsOf, unitsBB, moveUnits, rotateUnits, copyUnits, mirrorUnits, arrayUnits, deleteUnits, colorUnits, makeCluster, breakCluster, clusterOf, defOf, embedLib, snapshot, restore } from '../src/shipdraw/cluster.js';

const P = TEMPLATE_SHIP, ship = { L: P.loa, B: P.B, D: P.D, T: (P.tf + P.ta) / 2, cb: P.cb };
let nid = 0;
function mk() {
  const model = makeTemplate(); model.guides = []; const ctx = { model, ship, cal: (v) => calibrate(v, ship), uid: (p) => p + 'n' + (++nid), geom: null }; ctx.re = () => { ctx.geom = buildModel(model, ship); return ctx.geom; }; ctx.re(); return ctx;
}
const fits2 = (ctx) => { ctx.model.fits.push(Object.assign(fitDefaults('ciws', 60), { id: 'a1', x: 10, y: 2, z: 8 }), Object.assign(fitDefaults('bin', 60), { id: 'a2', x: 6, y: 3, z: 8 })); ctx.re(); };
const near = (a, b, e = 0.02) => assert.ok(Math.abs(a - b) <= e, a + ' ≈ ' + b);
const blk = (ctx) => ctx.geom.solids.find((s) => s.corners && s.role === 'block' && s.z0 > 4);

test('52 chi tiết thêm: đủ hình, có nhóm, ô nhập riêng có số mặc định', () => {
  assert.equal(Object.keys(KINDS2).length, 52); for (const [k, K] of Object.entries(KINDS2)) { assert.ok(B2[k], k); assert.ok(FIT_GROUPS.includes(K.g), k + ' nhóm'); const d = fitDefaults(k, 60); for (const [key] of K.pf || []) assert.ok(isFinite(d[key]), k + '.' + key); assert.equal(d.l, K.l, k + ' giữ cỡ, không co theo tàu'); }
  const names = Object.values(FIT_KINDS).map((K) => K.name); assert.equal(new Set(names).size, names.length, 'tên không trùng');
});

test('khối con của mỗi chi tiết thêm đều quay mặt ra ngoài (không khối nào lộn mặt)', () => {
  for (const kind of Object.keys(KINDS2)) {
    const accs = Object.fromEntries(['hull', 'super', 'dark', 'deck', 'metal', 'white', 'orange', 'yellow', 'red', 'green', 'cgrey', 'black', 'wood', 'bronze', 'boot'].map((c) => [c, new Acc(0, true)])), mv = []; buildFit(Object.assign(fitDefaults(kind, 60), { id: 'q', x: 0, y: 0, z: 0 }), accs, mv);
    for (const a of [...Object.values(accs), ...mv.map((m) => m.acc)]) {
      const n = a.pos.length / 3, p = Array.from({ length: n }, (_, i) => i), F = (i) => { while (p[i] !== i) { p[i] = p[p[i]]; i = p[i]; } return i; }, w = new Map(); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((u) => a.pos[3 * i + u].toFixed(4)).join(); if (w.has(k)) p[F(i)] = F(w.get(k)); else w.set(k, i); }
      for (let t = 0; t < a.idx.length; t += 3) { p[F(a.idx[t])] = F(a.idx[t + 1]); p[F(a.idx[t + 1])] = F(a.idx[t + 2]); } const V = new Map(); for (let t = 0; t < a.idx.length; t += 3) { const [A, B, C] = [0, 1, 2].map((j) => a.pos.slice(a.idx[t + j] * 3, a.idx[t + j] * 3 + 3)); const v = (A[0] * (B[1] * C[2] - B[2] * C[1]) - A[1] * (B[0] * C[2] - B[2] * C[0]) + A[2] * (B[0] * C[1] - B[1] * C[0])) / 6, r = F(a.idx[t]); V.set(r, (V.get(r) || 0) + v); }
      for (const v of V.values()) assert.ok(v < 1e-7, kind + ' có khối lộn mặt ' + v); // hệ tàu (mũi, phải, lên) thuận tay trái: hướng ra ngoài cho thể tích âm
    }
  }
});

test('phần quay: radar tìm kiếm, cánh quạt hai tầng ngược chiều, bánh lái theo góc lái', () => {
  const run = (k, o) => { const mv = []; buildFit(Object.assign(fitDefaults(k, 60), { id: 'q', x: 0, y: 0, z: 0 }, o), { super: new Acc(0, true), dark: new Acc(0, true) }, mv); return mv; };
  assert.ok(run('rsearch').every((m) => m.rpm === 12)); const h = run('helo', { rpm: 200 }); assert.deepEqual(h.map((m) => m.rpm), [200, -200]); assert.ok(h[0].pivot[2] > h[1].pivot[2]);
  const ctx = mk(); ctx.model.fits.push(Object.assign(fitDefaults('rudder', 60), { id: 'r', x: -28, y: 0, z: 0 })); const g = modelGroup(THREE, ctx.re()); assert.equal(g.userData.steer.length, 1); assert.ok(g.userData.steer[0].userData.steer);
});

test('màu riêng: khối và chi tiết đổi màu, bỏ màu thì về màu tàu; ẩn chi tiết thì không dựng', () => {
  const ctx = mk(); fits2(ctx); const has = (c) => ctx.geom.items.some((i) => i.col === c && i.idx.length), s = blk(ctx), us = unitsOf(ctx, [s.ids[1] || s.gid, 'a1']); assert.equal(us.length, 2);
  colorUnits(us, '#12ab34'); ctx.re(); assert.ok(has(0x12ab34)); assert.ok((ctx.geom.ranges.a1 || []).some((r) => ctx.geom.items[r.it].col === 0x12ab34)); assert.ok((ctx.geom.ranges[s.gid] || []).some((r) => ctx.geom.items[r.it].col === 0x12ab34 && ctx.geom.items[r.it].tag === 'roof'), 'nóc khối vẫn màu boong');
  colorUnits(us, null); ctx.re(); assert.ok(!has(0x12ab34)); assert.equal(mainColor('bin'), 'green'); assert.equal(mainColor('navport'), null);
  const f = ctx.model.fits.find((q) => q.id === 'a1'); f.hide = true; ctx.re(); assert.ok(!ctx.geom.ranges.a1);
});

test('dời / xoay cụm gồm khối + chi tiết; trả lại trạng thái đúng như cũ', () => {
  const ctx = mk(); fits2(ctx); const s = blk(ctx), us = unitsOf(ctx, [s.gid, 'a1', 'a2']), b0 = unitsBB(ctx, us), j0 = JSON.stringify(ctx.model), snap = snapshot(us);
  moveUnits(ctx, us, [2, 1, 0.5]); ctx.re(); const b1 = unitsBB(ctx, unitsOf(ctx, [s.gid, 'a1', 'a2'])); near(b1[0] - b0[0], 2, 0.05); near(b1[4] - b0[4], 1, 0.05); near(b1[5] - b0[5], 0.5, 0.05);
  restore(snap); assert.equal(JSON.stringify(ctx.model), j0); ctx.re();
  const bad = rotateUnits(ctx, us, 90, 10, 0); assert.equal(bad.length, 0); const f = ctx.model.fits.find((q) => q.id === 'a1'); near(f.x, 8); near(f.y, 0); near(f.rot, 90); ctx.re(); const n = ctx.geom.solids.find((q) => q.gid === s.gid); near(n.x1 - n.x0, Math.max(...s.corners.flat().map((p) => p[1])) - Math.min(...s.corners.flat().map((p) => p[1])), 0.05);
});

test('nhân bản khối: thành khối riêng, khối cũ giữ nguyên; xếp dãy cách đều; xóa', () => {
  const ctx = mk(); fits2(ctx); const s = blk(ctx), n0 = ctx.geom.solids.length, ids0 = s.ids.slice(), c = copyUnits(ctx, unitsOf(ctx, [s.gid]), [-4, 0, 5]); assert.equal(c.ids.length, 1); ctx.re(); assert.equal(ctx.geom.solids.length, n0 + 1);
  const o = ctx.geom.solids.find((q) => q.gid === s.gid), k = ctx.geom.solids.find((q) => q.gid === c.ids[0]); assert.deepEqual(o.ids, ids0, 'khối cũ không mất nét'); assert.deepEqual(k.ids, c.ids, 'khối mới không lấy nét của khối cũ'); near(k.x0, s.x0 - 4, 0.05); near(k.z1, s.z1 + 5, 0.05);
  const a = arrayUnits(ctx, unitsOf(ctx, ['a1']), 4, [-2, 0, 0]); assert.deepEqual(a.sets.map((q) => ctx.model.fits.find((f) => f.id === q[0]).x), [8, 6, 4]);
  ctx.re(); deleteUnits(ctx, unitsOf(ctx, [...a.sets.flat(), ...c.ids])); ctx.re(); assert.equal(ctx.geom.solids.length, n0); assert.ok(!ctx.model.fits.some((f) => a.sets.flat().includes(f.id)));
});

test('sang mạn kia: khối và chi tiết lật đúng, món ở giữa tàu thì bỏ qua', () => {
  const ctx = mk(); fits2(ctx); const s = blk(ctx); let r = copyUnits(ctx, unitsOf(ctx, [s.gid]), [0, 3, 6]); ctx.re(); const u = unitsOf(ctx, [r.ids[0], 'a1', s.gid]), m = mirrorUnits(ctx, u); assert.equal(m.ids.length, 2); assert.ok(m.bad.some((b) => b.mid && b.id === s.gid)); ctx.re();
  const A = ctx.geom.solids.find((q) => q.gid === r.ids[0]), B = ctx.geom.solids.find((q) => q.gid === m.ids[0]), yr = (q) => { const y = q.corners.flat().map((p) => p[1]); return [Math.min(...y), Math.max(...y)]; }; near(yr(A)[0], -yr(B)[1]); near(yr(A)[1], -yr(B)[0]); near(ctx.model.fits.find((f) => f.id === m.ids[1]).y, -2);
});

test('gom cụm: một món chỉ ở một cụm, xóa bớt món thì cụm tự gọn', () => {
  const ctx = mk(); fits2(ctx); const s = blk(ctx), c = makeCluster(ctx, ['a1', 'a2', s.gid], 'Cụm súng'); assert.equal(clusterOf(ctx.model, 'a2').id, c.id); const d = makeCluster(ctx, ['a1', 'a2']); assert.equal(clusterOf(ctx.model, 'a1').id, d.id); assert.equal(ctx.model.clusters.length, 1, 'cụm cũ còn 1 món thì bỏ');
  deleteUnits(ctx, unitsOf(ctx, ['a1'])); assert.equal(ctx.model.clusters, undefined); makeCluster(ctx, ['a2', s.gid]); breakCluster(ctx.model, ctx.model.clusters[0].id); assert.equal(ctx.model.clusters, undefined);
});

test('lưu cụm vào thư viện «Của tôi»: đặt lại đúng hình, co giãn / xoay / lật được, file tàu kèm định nghĩa', () => {
  const ctx = mk(); fits2(ctx); const s = blk(ctx), us = unitsOf(ctx, [s.gid, 'a1', 'a2']), { def, bad } = defOf(ctx, us, 'Khối súng'); assert.equal(bad.length, 0); const b = [...s.corners.flat(), ...['a1', 'a2'].flatMap((i) => { const q = ctx.geom.fitBB[i]; return [q.slice(0, 3), q.slice(3)]; })]; near(def.l, Math.max(...b.map((p) => p[0])) - Math.min(...b.map((p) => p[0]))); near(def.h, Math.max(...b.map((p) => p[2])) - Math.min(...b.map((p) => p[2]))); registerLib([JSON.parse(JSON.stringify(def))]); const kind = 'my:' + def.id, K = FIT_KINDS[kind]; assert.equal(K.name, 'Khối súng'); assert.equal(K.g, 'Của tôi');
  const put = (o) => { const t = mk(); t.model.fits = [Object.assign(fitDefaults(kind, 60), { id: 'm', x: 5, y: 0, z: 30 }, o)]; embedLib(t.model); t.re(); return t; }, bbm = (t) => t.geom.fitBB.m;
  let t = put({}), q = bbm(t); assert.ok(t.model.lib[def.id], 'kèm định nghĩa'); near(q[3] - q[0], def.l, 0.05); near(q[4] - q[1], def.w, 0.05); near(q[2], 30, 0.05); near((q[0] + q[3]) / 2, 5, 0.05);
  q = bbm(put({ l: def.l * 2, w: def.w * 2, h: def.h * 2 })); near(q[3] - q[0], def.l * 2, 0.1); near(q[5] - q[2], def.h * 2, 0.1); q = bbm(put({ rot: 90 })); near(q[4] - q[1], def.l, 0.05);
  // lật mạn: tâm hai chi tiết ở phía kia
  const m = mirrorFit(t.model.fits[0]); assert.equal(m.flip, true); const a = bbm(put({})), z = bbm(put({ flip: true })); near(a[1], -z[4], 0.05); near(a[4], -z[1], 0.05); assert.equal(mirrorFit(m).flip, undefined);
  // mở ở máy khác: chưa có trong thư viện máy đó vẫn dựng được từ `model.lib`
  const mod = JSON.parse(JSON.stringify(t.model)), id2 = 'khac'; mod.lib = { [id2]: Object.assign({}, def, { id: id2 }) }; mod.fits[0].kind = 'my:' + id2; const g = buildModel(mod, ship); assert.ok(g.fitBB.m && isFinite(g.fitBB.m[0]));
  mod.fits = []; embedLib(mod); assert.equal(mod.lib, undefined, 'không dùng nữa thì không kèm');
});

test('chi tiết theo điểm: dây giữa hai điểm chạm đúng hai đầu; buồm tam giác đúng ba góc; lật mạn đổi dấu ngang', () => {
  const ac = () => ({ super: new Acc(0, true), dark: new Acc(0, true), white: new Acc(0, true) }), f = Object.assign(fitDefaults('wireant', 60), { id: 'w', x: 1, y: 2, z: 10, q: [[0, 0, 0], [12, -3, 4]] }), I = buildFit(f, ac(), []); near(I.bb[0], 1, 0.05); near(I.bb[3], 13, 0.05); near(I.bb[5], 14, 0.45);
  const s = Object.assign(fitDefaults('trisail', 60), { id: 't', x: 0, y: 0, z: 5 }), S = buildFit(s, ac(), []); near(S.bb[0], -17.8, 0.1); near(S.bb[5], 31, 0.1); const m = mirrorFit(Object.assign(s, { q: [[0, 0, 0], [-10, 1, 9], [-8, 2, 1]] })); assert.deepEqual(m.q[2], [-8, -2, 1]);
});
