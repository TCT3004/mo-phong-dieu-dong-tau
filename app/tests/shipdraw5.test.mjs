// Khối theo góc 3D (corners.js): suy góc từ 3 hình chiếu, dựng theo c3, điểm trùng → mặt tam giác, thêm / xóa góc, làm phẳng mặt, đường bao
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { calibrate } from '../src/shipdraw/calib.js';
import { buildModel } from '../src/shipdraw/model.js';
import { modelGroup } from '../src/shipdraw/mesh3.js';
import { deriveCorners, smoothRings, cornerGroups, mirrorOf, insertColumn, insertRing, deleteColumn, flattenFace, projOutline, toC3, c3Rings, isSym } from '../src/shipdraw/corners.js';

const ship = { L: 60, B: 10, D: 5, T: 2.5, cb: 0.5 };
const PX = 20, M = 100;
function views() {
  const w = ship.L * PX + 2 * M, h = 300;
  const side = { id: 'vs', kind: 'side', name: 'mạn', refs: { stern: [M, h - M], bow: [M + ship.L * PX, h - M], base: [w / 2, h - M] }, dims: [] };
  const top = { id: 'vt', kind: 'top', name: 'boong', refs: { stern: [M, 200], bow: [M + ship.L * PX, 200] }, dims: [] };
  const front = { id: 'vf', kind: 'front', name: 'mũi', refs: { left: [400 - ship.B / 2 * PX, 300], right: [400 + ship.B / 2 * PX, 300], base: [400, 300] }, dims: [] };
  return [side, top, front];
}
const px = (v, pts) => { const c = calibrate(v, ship); return pts.map((q) => c.toPx(q)); };
const near = (a, b, t = 0.02) => Math.abs(a - b) < t;
function blockAcc(g) { return g.items.find((it) => it.pos.length && g.ranges.s1 && g.ranges.s1.some((r) => g.items[r.it] === it)); }
function signedVolOfRange(g, id) {
  // thể tích có dấu (hệ three.js) của riêng các tam giác của chi tiết id
  let V = 0; for (const r of g.ranges[id] || []) { const it = g.items[r.it]; for (let t = r.t0; t < r.t1; t++) {
    const P = [0, 1, 2].map((k) => { const v = it.idx[t * 3 + k]; return new THREE.Vector3(it.pos[v * 3 + 1], it.pos[v * 3 + 2], -it.pos[v * 3]); });
    V += P[0].dot(P[1].clone().cross(P[2])) / 6; } }
  return V;
}
const rectSide = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

test('suy góc: hộp 8 góc, hình mũi hình thang → vòng trên hẹp hơn, mặt boong lục giác → 12 góc', () => {
  const box = deriveCorners({ side: { pts: rectSide(-5, 5, 6, 9) }, top: { pts: [[-5, -3], [5, -3], [5, 3], [-5, 3]] }, front: null });
  assert.equal(box.rings.length, 2); assert.equal(box.rings[0].length, 4); assert.equal(cornerGroups(box.rings).length, 8); assert.ok(box.sym);
  const trap = deriveCorners({ side: { pts: rectSide(-5, 5, 6, 9) }, top: { pts: [[-5, -3], [5, -3], [5, 3], [-5, 3]] }, front: [[[-3, 6], [3, 6], [1.5, 9], [-1.5, 9]]] });
  const wy = (r) => Math.max(...r.map((p) => Math.abs(p[1])));
  assert.ok(near(wy(trap.rings[0]), 3) && near(wy(trap.rings[trap.rings.length - 1]), 1.5), 'đáy rộng 3, đỉnh rộng 1,5');
  const hex = [[-6, 0], [-3, -3], [3, -3], [6, 0], [3, 3], [-3, 3]];
  const h = deriveCorners({ side: { pts: rectSide(-6, 6, 6, 8.5) }, top: { pts: hex }, front: null });
  assert.equal(cornerGroups(h.rings).length, 12, '12 góc');
  // hình mạn vát nửa dưới (chỗ gãy ở z = 7) → 3 vòng; hình mạn bậc thang → 2 vòng cùng độ cao
  const knee = deriveCorners({ side: { pts: [[-5, 6], [4, 6], [5, 7], [5, 9], [-5, 9]] }, top: { pts: [[-5, -3], [5, -3], [5, 3], [-5, 3]] }, front: null });
  assert.equal(knee.rings.length, 3); assert.ok(near(Math.max(...knee.rings[0].map((p) => p[0])), 4), 'đáy ngắn hơn ở phía mũi');
  const step = deriveCorners({ side: { pts: [[-5, 6], [5, 6], [5, 7.5], [2, 7.5], [2, 9], [-5, 9]] }, top: { pts: [[-5, -3], [5, -3], [5, 3], [-5, 3]] }, front: null });
  const at75 = step.rings.filter((r) => near(r[0][2], 7.5)); assert.equal(at75.length, 2, 'bậc: 2 vòng ở 7,5 m');
  // mặt boong vẽ một nửa ở giữa tàu → lấy đối xứng
  const half = deriveCorners({ side: { pts: rectSide(-5, 5, 6, 9) }, top: { pts: [[-5, 0], [5, 0], [5, 3], [-5, 3]], mirror: true }, front: null });
  assert.ok(near(Math.min(...half.rings[0].map((p) => p[1])), -3) && near(Math.max(...half.rings[0].map((p) => p[1])), 3));
});

test('dựng theo c3: đúng chỗ, mặt hướng ra ngoài, có lát cắt (lan can nóc, hình tự sinh), co giãn theo kích thước tàu', () => {
  const [side, top] = views();
  const auto = deriveCorners({ side: { pts: rectSide(-5, 5, 6, 9) }, top: { pts: [[-5, -3], [5, -3], [5, 3], [-5, 3]] } });
  const parts = [
    { id: 's1', view: 'vs', type: ['tang', 't1', 'khoi'], kind: 'poly', pts: px(side, rectSide(-5, 5, 6, 9)), c3: toC3(auto.rings, ship, { sym: true }) },
    { id: 't1', view: 'vt', type: ['tang', 't1', 'khoi'], kind: 'poly', pts: px(top, [[-5, -3], [5, -3], [5, 3], [-5, 3]]) }
  ];
  const g = buildModel({ views: [side, top], parts, opts: { rails: false } }, ship);
  const s = g.solids.find((q) => q.ids.includes('s1')); assert.ok(s && s.c3 === 's1' && s.corners.length === 2);
  assert.ok(s.slices.length > 10 && s.slices.every((sl) => sl.rings.length === 1), 'lát cắt kín');
  const V = signedVolOfRange(g, 's1'); assert.ok(V > 0 && Math.abs(V - 10 * 6 * 3) < 1.5, 'thể tích ' + V);
  // kéo góc trên mũi bên phải vào trong (hình thang lệch): khối vẫn kín, mặt ra ngoài
  const R = auto.rings.map((r) => r.map((p) => p.slice())); const k = R[1].findIndex((p) => p[0] > 4 && p[1] > 2); R[1][k] = [3, 1.5, 9];
  parts[0].c3 = toC3(R, ship); const g2 = buildModel({ views: [side, top], parts, opts: { rails: false } }, ship);
  assert.ok(signedVolOfRange(g2, 's1') > 0 && signedVolOfRange(g2, 's1') < V, 'nhỏ đi, vẫn dương');
  // tàu dài gấp đôi → c3 giãn theo
  const R2 = c3Rings(parts[0].c3, { ...ship, L: 120 }); assert.ok(near(Math.max(...R2[0].map((p) => p[0])), 10));
});

test('kéo A dính vào B: mặt bên thành tam giác AA1B1, mặt trên bớt một góc, khối vẫn kín', () => {
  const [side, top] = views();
  const hex = [[-6, 0], [-3, -3], [3, -3], [6, 0], [3, 3], [-3, 3]];
  const auto = deriveCorners({ side: { pts: rectSide(-6, 6, 6, 8.5) }, top: { pts: hex } });
  const R = auto.rings.map((r) => r.map((p) => p.slice())); const A = R[1][3].slice(), B = R[1][4]; R[1][3] = B.slice(); // A (mũi, trên) dính vào B
  const parts = [{ id: 's1', view: 'vs', type: ['tang', 't1', 'khoi'], kind: 'poly', pts: px(side, rectSide(-6, 6, 6, 8.5)), c3: toC3(R, ship) }, { id: 't1', view: 'vt', type: ['tang', 't1', 'khoi'], kind: 'poly', pts: px(top, hex) }];
  const g = buildModel({ views: [side, top], parts, opts: { rails: false } }, ship);
  assert.ok(signedVolOfRange(g, 's1') > 0);
  assert.equal(cornerGroups(R).length, 11, 'còn 11 điểm (A = B)');
  // có tam giác gồm B (= A mới), A1 và B1
  const A1 = R[0][3], B1 = R[0][4], eq = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 0.01; let found = false;
  for (const r of g.ranges.s1) { const it = g.items[r.it]; for (let t = r.t0; t < r.t1 && !found; t++) { const P = [0, 1, 2].map((k) => { const v = it.idx[t * 3 + k]; return [it.pos[v * 3], it.pos[v * 3 + 1], it.pos[v * 3 + 2]]; }); const hasB = P.some((p) => eq(p, B)), hasA1 = P.some((p) => eq(p, A1)), hasB1 = P.some((p) => eq(p, B1)); if (hasB && hasA1 && hasB1) found = true; } }
  assert.ok(found, 'mặt AA1B1'); void A;
});

test('thêm cột / vòng, xóa cột, làm phẳng mặt, góc đối xứng, đường bao hình chiếu, làm mượt cùng số điểm', () => {
  const R = deriveCorners({ side: { pts: rectSide(-5, 5, 6, 9) }, top: { pts: [[-5, -3], [5, -3], [5, 3], [-5, 3]] }, front: [[[-3, 6], [3, 6], [1.5, 9], [-1.5, 9]]] }).rings;
  const c = insertColumn(R, 0, 0.5); assert.equal(c[0].length, 5); assert.equal(c[1].length, 5);
  const r = insertRing(R, 0, 0.5); assert.equal(r.length, 3); assert.ok(near(r[1][0][2], 7.5));
  assert.equal(deleteColumn(c, 2)[0].length, 4); assert.equal(deleteColumn(R, 0)[0].length, 3); assert.equal(deleteColumn(deleteColumn(R, 0), 0)[0].length, 3, 'không xuống dưới 3 góc');
  // góc đối xứng
  const k = R[1].findIndex((p) => p[1] > 0 && p[0] > 0), m = mirrorOf(R, 1, k); assert.ok(m && near(R[m[0]][m[1]][1], -R[1][k][1]));
  assert.ok(isSym(R));
  // làm phẳng: kéo một góc ra khỏi mặt phẳng rồi làm phẳng lại
  const W = R.map((q) => q.map((p) => p.slice())); W[1][0] = [W[1][0][0], W[1][0][1] - 0.6, W[1][0][2]];
  const f = flattenFace(W, 0, 0); assert.ok(f); W[f[0]][f[1]] = f[2]; assert.equal(flattenFace(W, 0, 0), null, 'đã phẳng');
  // đường bao: hình mũi của khối thang là hình thang
  const fo = projOutline(R, 'front'); assert.equal(fo.length, 4); assert.ok(near(Math.max(...fo.map((p) => p[0])), 3));
  const so = projOutline(R, 'side'); assert.equal(so.length, 4);
  // làm mượt (cong / bo góc): vòng nào cũng cùng số điểm
  for (const o of [{ curve: true }, { fillet: 0.5 }, { fillet: 0.5, sharp: [0] }]) { const S = smoothRings(R, o); assert.ok(S.every((q) => q.length === S[0].length) && S[0].length > R[0].length); }
});

// ---------- bóng góc khuất (ao.js), gộp lưới + bản xa (mesh3.js) ----------
import { bakeAOVolume } from '../src/shipdraw/ao.js';
import { mergeMeshes, farModel, lodGroup } from '../src/shipdraw/mesh3.js';
import { templateShip } from '../src/fleet.js';
test('bóng góc khuất: mặt phẳng trống ≈ 1, chân vách tối, gầm mái tối hơn, trong khối kín không tính', () => {
  const tri = (a, b, c) => [...a, ...b, ...c], quad = (a, b, c, d) => [...tri(a, b, c), ...tri(a, c, d)];
  // sàn 20 × 20 (Y = 0), vách đứng X = 0 cao 3 m (nửa Z âm), mái ngang Y = 1 nhô ra X 4..8
  const pos = new Float32Array([...quad([-10, 0, -10], [10, 0, -10], [10, 0, 10], [-10, 0, 10]), ...quad([0, 0, -10], [0, 3, -10], [0, 3, 0], [0, 0, 0]), ...quad([4, 1, 4], [8, 1, 4], [8, 1, 8], [4, 1, 8])]);
  const v = bakeAOVolume([{ pos }], 60), c = v.cell;
  const samp = (x, y, z) => { const fx = (x - v.o[0]) / c - 0.5, fy = (y - v.o[1]) / c - 0.5, fz = (z - v.o[2]) / c - 0.5, i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz), tx = fx - i, ty = fy - j, tz = fz - k; let s = 0; for (const [a, wa] of [[0, 1 - tx], [1, tx]]) for (const [b, wb] of [[0, 1 - ty], [1, ty]]) for (const [d, wd] of [[0, 1 - tz], [1, tz]]) s += wa * wb * wd * v.data[((k + d) * v.ny + j + b) * v.nx + i + a]; return s / 255; };
  const open = samp(-6, v.off, 6), corner = samp(0.25, v.off, -5), under = samp(6, v.off, 6);
  assert.ok(open > 0.93, 'sàn trống ' + open); assert.ok(corner < open - 0.15, 'chân vách ' + corner); assert.ok(under < open - 0.15, 'gầm mái ' + under);
  // hộp kín: mặt ngoài vẫn sáng (bên trong tối không lan ra)
  const B = (x0, y0, z0, x1, y1, z1) => [...quad([x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]), ...quad([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]), ...quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]), ...quad([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]), ...quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]), ...quad([x0, y0, z0], [x0, y0, z1], [x1, y0, z1], [x1, y0, z0])];
  const w = bakeAOVolume([{ pos: new Float32Array(B(-4, 0, -4, 4, 3, 4)) }], 60), cw = w.cell;
  const at = (x, y, z) => w.data[((Math.floor((z - w.o[2]) / cw)) * w.ny + Math.floor((y - w.o[1]) / cw)) * w.nx + Math.floor((x - w.o[0]) / cw)] / 255;
  assert.ok(at(0, 3 + w.off, 0) > 0.93, 'nóc hộp sáng'); assert.ok(at(4 + w.off, 1.5, 0) > 0.85, 'vách hộp sáng');
});
test('gộp lưới cùng kiểu sơn: ít mesh hơn, đủ tam giác, màu vào màu đỉnh; bản xa bỏ lan can và chi tiết nhỏ; LOD 2 bản', () => {
  const p = templateShip('phao62'), T = ((+p.tf || 3) + (+p.ta || 3)) / 2, dims = { L: +p.loa, B: +p.B, D: +p.D || T * 1.6, T, cb: +p.cb || 0.6 }, geom = buildModel(p.model, dims);
  const g0 = modelGroup(THREE, geom, {}), g1 = modelGroup(THREE, geom, { merge: true });
  const tris = (g) => g.children.filter((m) => m.isMesh).reduce((s, m) => s + m.geometry.attributes.position.count / 3, 0);
  assert.ok(g1.children.length <= g0.children.length - 4, g0.children.length + ' → ' + g1.children.length); assert.equal(tris(g1), tris(g0));
  const plain = g1.children.filter((m) => m.isMesh && !m.userData.decal && m.position.lengthSq() === 0), keys = plain.map((m) => { const o = m.material.userData.o; return [o.rough, o.metal, o.side].join('|'); });
  assert.equal(new Set(keys).size, keys.length, 'mỗi kiểu sơn một mesh'); assert.ok(plain.some((m) => m.geometry.attributes.color && m.material.vertexColors), 'màu riêng vào màu đỉnh');
  assert.ok(g1.userData.spin.every((m) => g1.children.includes(m)) && g1.userData.anchors.every((m) => g1.children.includes(m)), 'radar, quả neo giữ riêng');
  const far = buildModel(farModel(p.model), dims); assert.ok(far.items.reduce((s, it) => s + it.idx.length, 0) < geom.items.reduce((s, it) => s + it.idx.length, 0) * 0.8, 'bản xa nhẹ hơn');
  const lod = lodGroup(THREE, g1, modelGroup(THREE, far, { merge: true }), 700); assert.equal(lod.levels.length, 2); assert.equal(lod.clone(true).levels.length, 2);
});
