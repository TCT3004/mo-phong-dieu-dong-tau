// Thao tác trên nhiều chi tiết một lúc (thuần JS): dời, xoay, chép, đối xứng, xếp dãy, tô màu, đóng gói thành chi tiết thư viện «Của tôi».
// Đơn vị chọn («unit»): { t: 'fit', id, f } chi tiết thư viện · { t: 'solid', id, sol, parts } khối (mọi nét hình chiếu của khối, id = nét chính `gid`)
//   · { t: 'part', id, p } chi tiết cũ chỉ có nét hình mạn (cột, xà…). Vỏ tàu, đèn, vị trí buồng lái không đưa vào cụm.
// ctx = { model, geom (của buildModel), ship, cal: (view) => calibrate(view), uid: (tiền tố) => id mới }
import { c3Rings, toC3, projOutline, isSym, smoothRings } from './corners.js';
import { FIT_KINDS, mirrorFit } from './fittings.js';
import { resolve } from './parts.js';

const clone = (o) => JSON.parse(JSON.stringify(o)), r3 = (v) => Math.round(v * 1000) / 1000, D2R = Math.PI / 180;
const SW = { T: 'P', P: 'T', canhT: 'canhP', canhP: 'canhT' };
export const HEX = /^#[0-9a-f]{6}$/i;

export function unitOf(ctx, id) {
  const { model, geom } = ctx, f = (model.fits || []).find((q) => q.id === id); if (f) return { t: 'fit', id, f };
  const p = model.parts.find((q) => q.id === id); if (!p) return null;
  const sol = (geom && geom.solids || []).find((s) => s.ids.includes(id)); if (sol) return { t: 'solid', id: sol.gid, sol, parts: sol.ids.map((i) => model.parts.find((q) => q.id === i)).filter(Boolean) };
  const r = resolve(p.type), role = r.leaf && r.node.role; if (!role || role.startsWith('hull') || role === 'light' || role === 'eye') return null;
  return { t: 'part', id, p };
}
export function unitsOf(ctx, ids) { const m = new Map(); for (const id of ids) { const u = unitOf(ctx, id); if (u) m.set(u.id, u); } return [...m.values()]; }
// mọi id (nét + chi tiết) của các đơn vị — để sáng khối, tìm vùng tam giác
export const memberIds = (units) => units.flatMap((u) => (u.t === 'solid' ? u.sol.ids : [u.id]));
// khung bao [x0, y0, z0, x1, y1, z1] theo tam giác thật của mô hình
export function unitsBB(ctx, units) {
  const { geom } = ctx, b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const id of memberIds(units)) for (const r of geom.ranges[id] || []) { const it = geom.items[r.it]; for (let k = r.t0 * 3; k < r.t1 * 3; k++) { const v = it.idx[k] * 3; for (let a = 0; a < 3; a++) { const q = it.pos[v + a]; if (q < b[a]) b[a] = q; if (q > b[a + 3]) b[a + 3] = q; } } }
  return isFinite(b[0]) ? b : null;
}
// chụp / trả lại trạng thái (kéo trên 3D: mỗi lần chuột dời đều tính từ trạng thái lúc bắt đầu)
export function snapshot(units) { return units.map((u) => (u.t === 'fit' ? { o: u.f, s: clone(u.f) } : null)).filter(Boolean).concat(units.flatMap((u) => (u.t === 'solid' ? u.parts : u.t === 'part' ? [u.p] : [])).map((p) => ({ o: p, s: clone(p) }))); }
export function restore(snap) { for (const { o, s } of snap) { for (const k of Object.keys(o)) if (!(k in s)) delete o[k]; Object.assign(o, clone(s)); } }

const c3Part = (u) => u.parts.find((p) => p.c3), ringsOf = (ctx, u) => { const p = c3Part(u); return p ? c3Rings(p.c3, ctx.ship) : u.sol.corners; };
// ghi vòng góc mới cho khối, nét các hình chiếu vẽ lại theo (sym: giữ đối xứng chỉ khi vòng mới vẫn đối xứng qua giữa tàu)
function writeRings(ctx, u, R) {
  const cp = c3Part(u) || u.parts.find((p) => p.id === u.sol.gid) || u.parts[0], o = u.sol.cornerOpts || {}, c0 = cp.c3;
  const ex = c0 ? { curve: !!c0.curve, fillet: c0.fillet || 0, sharp: (c0.sharp || []).slice() } : { curve: !!o.curve, fillet: o.fillet || 0, sharp: (o.sharp || []).slice() };
  ex.sym = (c0 ? !!c0.sym : !!u.sol.sym) && isSym(R); cp.c3 = toC3(R, ctx.ship, ex); drawParts(ctx, u.parts, R);
}
function drawParts(ctx, parts, R) {
  for (const p of parts) { const v = ctx.model.views.find((q) => q.id === p.view); if (!v || p.kind !== 'poly') continue; const c = ctx.cal(v); if (!c.ok) continue; const o = projOutline(R, v.kind === 'side' ? 'side' : v.kind === 'top' ? 'top' : 'front'); if (o) { p.pts = o.map((q) => c.toPx(q)); delete p.sharp; } }
}
const AXV = { side: [0, 2], top: [0, 1], front: [1, 2], back: [1, 2] };
function shiftPts(ctx, p, d) { const v = ctx.model.views.find((q) => q.id === p.view), c = v && ctx.cal(v); if (!c || !c.ok) return; const ax = AXV[v.kind]; p.pts = p.pts.map((q) => { const s = c.toShip(q); return c.toPx([s[0] + d[ax[0]], s[1] + d[ax[1]]]); }); }
export function moveUnits(ctx, units, d) {
  if (!d[0] && !d[1] && !d[2]) return;
  for (const u of units) {
    if (u.t === 'fit') { u.f.x = r3(u.f.x + d[0]); u.f.y = r3(u.f.y + d[1]); u.f.z = r3(u.f.z + d[2]); }
    else if (u.t === 'part') shiftPts(ctx, u.p, d);
    // khối dời ngang tàu mà chỉ có hình mạn: phải ghi theo góc 3D (nét hình mạn không chứa vị trí ngang)
    else if (u.sol.corners && (c3Part(u) || (d[1] && !(u.sol.has.top || u.sol.has.front || u.sol.has.back)) || (d[1] && u.sol.sym))) writeRings(ctx, u, ringsOf(ctx, u).map((r) => r.map((q) => [q[0] + d[0], q[1] + d[1], q[2] + d[2]])));
    else for (const p of u.parts) shiftPts(ctx, p, d);
  }
}
// xoay quanh trục đứng qua (cx, cy): dương = từ mũi sang mạn phải (như ô «Xoay» của chi tiết). Trả danh sách đơn vị không xoay được
export function rotateUnits(ctx, units, deg, cx, cy) {
  const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R), T = (x, y) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c], bad = [];
  for (const u of units) {
    if (u.t === 'fit') { const p = T(u.f.x, u.f.y); u.f.x = r3(p[0]); u.f.y = r3(p[1]); if (!(FIT_KINDS[u.f.kind] || {}).nav) u.f.rot = r3((((u.f.rot || 0) + deg) % 360 + 540) % 360 - 180); }
    else if (u.t === 'solid' && u.sol.corners) writeRings(ctx, u, ringsOf(ctx, u).map((r) => r.map((q) => [...T(q[0], q[1]), q[2]])));
    else bad.push(u);
  }
  return bad;
}
// chép khối thành một khối riêng (một nét hình mạn + góc 3D, `solo`: không ghép với nét của khối khác)
function soloPart(ctx, u, R, o = {}) {
  const base = u.parts.find((p) => p.id === u.sol.gid) || u.parts[0], v = ctx.model.views.find((q) => q.kind === 'side' && ctx.cal(q).ok) || ctx.model.views.find((q) => q.id === base.view), c0 = (c3Part(u) || {}).c3 || u.sol.cornerOpts || {};
  const p = { id: ctx.uid('p'), view: v.id, type: (o.type || base.type).slice(), pts: [], kind: 'poly', note: base.note || '', num: {}, solo: true };
  for (const q of u.parts) for (const k of ['col', 'flat', 'win', 'txt']) if (q[k] !== undefined && p[k] === undefined) p[k] = q[k];
  p.c3 = toC3(R, ctx.ship, { sym: !!((c3Part(u) || {}).c3 ? c3Part(u).c3.sym : u.sol.sym) && isSym(R), curve: !!c0.curve, fillet: c0.fillet || 0, sharp: (o.sharp || c0.sharp || []).slice() });
  drawParts(ctx, [p], R); ctx.model.parts.push(p); return p.id;
}
// khối mới từ đường bao đáy (điểm bấm trên 3D) + chiều cao: đáy theo từng điểm, nóc bằng phẳng
export function blockFrom(ctx, base, h = 2.4, type = ['khac', 'hop']) {
  const z1 = Math.max(...base.map((p) => p[2])) + h, R = [base.map((p) => p.slice()), base.map((p) => [p[0], p[1], z1])], v = ctx.model.views.find((q) => q.kind === 'side' && ctx.cal(q).ok); if (!v || base.length < 3) return null;
  const p = { id: ctx.uid('p'), view: v.id, type: type.slice(), pts: [], kind: 'poly', note: '', num: {}, solo: true, c3: toC3(R, ctx.ship, { sym: isSym(R), curve: false, fillet: 0, sharp: [] }) }; drawParts(ctx, [p], R); ctx.model.parts.push(p); return p.id;
}
// chép các đơn vị, dời d; trả { ids: id mới, bad: đơn vị không chép được }
export function copyUnits(ctx, units, d = [0, 0, 0]) {
  const ids = [], bad = [];
  for (const u of units) {
    if (u.t === 'fit') { const g = clone(u.f); g.id = ctx.uid('f'); g.x = r3(g.x + d[0]); g.y = r3(g.y + d[1]); g.z = r3(g.z + d[2]); ctx.model.fits.push(g); ids.push(g.id); }
    else if (u.t === 'part') { const q = clone(u.p); q.id = ctx.uid('p'); delete q.grp; ctx.model.parts.push(q); shiftPts(ctx, q, d); ids.push(q.id); }
    else if (u.sol.corners) ids.push(soloPart(ctx, u, ringsOf(ctx, u).map((r) => r.map((q) => [q[0] + d[0], q[1] + d[1], q[2] + d[2]]))));
    else bad.push(u);
  }
  return { ids, bad };
}
// nhân bản sang mạn kia; món nằm giữa tàu thì bỏ qua (bad có `mid`)
export function mirrorUnits(ctx, units) {
  const ids = [], bad = [];
  for (const u of units) {
    if (u.t === 'fit') { if (Math.abs(u.f.y) < 0.05 && !u.f.q) { bad.push({ mid: true, ...u }); continue; } const g = mirrorFit(u.f); g.id = ctx.uid('f'); ctx.model.fits.push(g); ids.push(g.id); }
    else if (u.t === 'solid' && u.sol.corners) {
      const R0 = ringsOf(ctx, u); if (isSym(R0)) { bad.push({ mid: true, ...u }); continue; } const n = R0[0].length, base = u.parts.find((p) => p.id === u.sol.gid) || u.parts[0], type = base.type.slice(), last = type[type.length - 1]; if (SW[last]) type[type.length - 1] = SW[last];
      const c0 = (c3Part(u) || {}).c3 || u.sol.cornerOpts || {}; ids.push(soloPart(ctx, u, R0.map((r) => r.map((q) => [q[0], -q[1], q[2]]).reverse()), { type, sharp: (c0.sharp || []).map((j) => n - 1 - j) }));
    } else if (u.t === 'part' && SW[u.p.type[u.p.type.length - 1]]) { const q = clone(u.p); q.id = ctx.uid('p'); q.type[q.type.length - 1] = SW[q.type[q.type.length - 1]]; ctx.model.parts.push(q); ids.push(q.id); }
    else bad.push(u);
  }
  return { ids, bad };
}
// xếp dãy: tổng cộng n bộ (kể cả bộ đang có), bộ sau cách bộ trước d; trả { sets: [[id…] của từng bộ mới], bad }
export function arrayUnits(ctx, units, n, d) { const sets = []; let bad = []; for (let k = 1; k < Math.min(60, n); k++) { const r = copyUnits(ctx, units, [d[0] * k, d[1] * k, d[2] * k]); sets.push(r.ids); bad = r.bad; } return { sets, bad }; }
export function deleteUnits(ctx, units) { const s = new Set(memberIds(units)); ctx.model.parts = ctx.model.parts.filter((p) => !s.has(p.id)); ctx.model.fits = (ctx.model.fits || []).filter((f) => !s.has(f.id)); pruneClusters(ctx.model); }
// màu riêng: '#rrggbb' hoặc null = theo màu tàu
export function colorUnits(units, col) {
  const set = (o) => { if (col && HEX.test(col)) o.col = col.toLowerCase(); else delete o.col; };
  for (const u of units) { if (u.t === 'fit') { if (!(FIT_KINDS[u.f.kind] || {}).nav) set(u.f); } else if (u.t === 'part') set(u.p); else { for (const p of u.parts) delete p.col; set(u.parts.find((p) => p.id === u.sol.gid) || u.parts[0]); } }
}
// ---------- cụm ----------
export const clusterOf = (model, id) => (model.clusters || []).find((c) => c.ids.includes(id)) || null;
// bỏ id không còn trong mô hình; cụm còn dưới 2 món thì bỏ cụm
export function pruneClusters(model) { if (!model.clusters) return; const s = new Set([...model.parts.map((p) => p.id), ...(model.fits || []).map((f) => f.id)]); model.clusters = model.clusters.map((c) => Object.assign({}, c, { ids: c.ids.filter((id) => s.has(id)) })).filter((c) => c.ids.length > 1); if (!model.clusters.length) delete model.clusters; }
export function makeCluster(ctx, ids, name) { const m = ctx.model, s = new Set(ids); m.clusters = (m.clusters || []).map((c) => Object.assign({}, c, { ids: c.ids.filter((id) => !s.has(id)) })); const c = { id: ctx.uid('c'), name: name || 'Cụm ' + (m.clusters.length + 1), ids: [...s] }; m.clusters.push(c); pruneClusters(m); return c; }
export function breakCluster(model, id) { model.clusters = (model.clusters || []).filter((c) => c.id !== id); if (!model.clusters.length) delete model.clusters; }

// ---------- đóng gói thành chi tiết thư viện ----------
// gốc: giữa cụm theo chiều dài / rộng, đáy cụm. Khối lấy hình đã làm mượt; trả { def, bad }
export function defOf(ctx, units, name) {
  // khung bao theo góc khối (không theo tam giác đã dựng: chân khối trên boong được dựng ngập xuống thân tàu)
  const fu = units.filter((u) => u.t === 'fit'), bb = (fu.length && unitsBB(ctx, fu)) || [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (const u of units) if (u.t === 'solid' && u.sol.corners) for (const r of ringsOf(ctx, u)) for (const p of r) for (let a = 0; a < 3; a++) { bb[a] = Math.min(bb[a], p[a]); bb[a + 3] = Math.max(bb[a + 3], p[a]); }
  if (!isFinite(bb[0])) return { def: null, bad: units }; const cx = (bb[0] + bb[3]) / 2, cy = (bb[1] + bb[4]) / 2, z0 = bb[2], solids = [], fits = [], bad = [];
  for (const u of units) {
    if (u.t === 'fit') { const g = clone(u.f); delete g.id; delete g.note; delete g.hide; g.x = r3(g.x - cx); g.y = r3(g.y - cy); g.z = r3(g.z - z0); fits.push(g); }
    else if (u.t === 'solid' && u.sol.corners) {
      const c0 = (c3Part(u) || {}).c3 || u.sol.cornerOpts || {}, R = smoothRings(ringsOf(ctx, u), { curve: c0.curve, fillet: c0.fillet, sharp: c0.sharp }), node = resolve(u.sol.type).node, cp = u.parts.find((p) => HEX.test(p.col || '')), wv = u.parts.map((p) => p.win).find((v) => v !== undefined), win = wv !== undefined ? !!wv : !!node.bridge;
      const s = { c: cp ? cp.col : node.color || 'super', rings: R.map((r) => r.map((p) => [r3(p[0] - cx), r3(p[1] - cy), r3(p[2] - z0)])) }; if (win && u.sol.z1 - u.sol.z0 >= 1.4) { const h = u.sol.z1 - u.sol.z0; s.win = [r3(u.sol.z1 - Math.min(1.55, 0.62 * h) - z0), r3(u.sol.z1 - Math.min(0.45, 0.18 * h) - z0)]; } solids.push(s);
    } else bad.push(u);
  }
  if (!solids.length && !fits.length) return { def: null, bad };
  return { def: { id: ctx.uid('m'), name, l: r3(bb[3] - bb[0]), w: r3(bb[4] - bb[1]), h: r3(bb[5] - bb[2]), from: ctx.model.name || '', solids, fits }, bad };
}
// các định nghĩa «Của tôi» mô hình đang dùng (kể cả lồng nhau) → ghi vào `model.lib` để mở ở máy khác vẫn đủ hình
export function embedLib(model) {
  const lib = {}, add = (fits) => { for (const f of fits || []) if (typeof f.kind === 'string' && f.kind.startsWith('my:')) { const id = f.kind.slice(3), K = FIT_KINDS[f.kind], d = (K && K.def) || (model.lib || {})[id]; if (d && !lib[id]) { lib[id] = d; add(d.fits); } } };
  add(model.fits); if (Object.keys(lib).length) model.lib = lib; else delete model.lib; return lib;
}
