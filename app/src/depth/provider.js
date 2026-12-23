// Nguồn độ sâu ghép từ nhiều tờ: tại mỗi điểm lấy tờ chi tiết nhất có phủ điểm đó (theo đa giác PLY), tra lưới lớp độ sâu của tờ.
// Lưới được nạp từ kho theo vùng quanh tàu (ensure) và giải phóng khi ở xa.
import { bboxIntersects, inside } from '../geo/poly.js';

// tờ đã đọc độ sâu: đất / bãi / nước lấy theo mô hình (đã bỏ đất giả từ chữ số, hoa la bàn…), lưới màu chỉ còn dùng cho nông / sâu
export function mergeLand(e, dm) {
  if (dm.gw !== e.gw || dm.gh !== e.gh || dm.cell !== e.cell) return; const g = e.grid = e.grid.slice(), c = dm.cl;
  for (let i = 0; i < g.length; i++) { const k = c[i]; if (k === 3) g[i] = 0; else if (k === 2) g[i] = 1; else if (k === 1 && g[i] < 2) g[i] = 4; }
}
// tờ dựng bằng bản cũ (alg < 7) trong lúc chờ dựng lại: chỗ mô hình cho là đất / bãi mà màu hải đồ là nước (hoa la bàn, chữ in màu) thì lấy độ sâu ô bên cạnh
export function patchOld(e, dm) {
  if (dm.gw !== e.gw || dm.gh !== e.gh || dm.cell !== e.cell) return; const g = e.grid, c = dm.cl, z = dm.z, W = e.gw;
  for (let y = 0; y < e.gh; y++) { let w = -100; for (let x = 0, i = y * W; x < W; x++, i++) { if (c[i] === 1) { if (z[i] < 0) w = z[i]; } else if (c[i] > 1 && g[i] >= 2 && g[i] !== 255) z[i] = w; } }
}
export class DepthProvider {
  constructor(catalog) { this.cat = catalog; this.loaded = new Map(); this.order = []; this.loading = new Map(); this.gen = 0; this.log = []; }
  // nạp lưới của các tờ giao với hộp bao Mercator [x0,y0,x1,y1]
  async ensure(bb) {
    for (const id of [...this.loaded.keys()]) if (!this.cat.byId.has(id)) this.loaded.delete(id);
    const want = this.cat.records.filter((r) => r.ready && r.bboxMerc && bboxIntersects(r.bboxMerc, bb));
    await Promise.all(want.map((r) => this.load(r)));
    this.sort();
    return want.length;
  }
  load(r) {
    if (this.loaded.has(r.id)) return Promise.resolve();
    if (!this.loading.has(r.id)) this.loading.set(r.id, Promise.all([this.cat.getGrid(r.id), this.cat.getDGrid ? this.cat.getDGrid(r.id).catch(() => null) : null]).then(([g, dm]) => {
      this.loading.delete(r.id);
      if (g) {
        const e = { rec: r, ver: r.ver, xf: r.xf, grid: g.d, gw: g.gw, gh: g.gh, cell: g.cell };
        if (dm && dm.z) { e.z = dm.z; e.zgw = dm.gw; e.zgh = dm.gh; e.zcell = dm.cell; e.hc = dm.hc; if (dm.sh) { e.sh = dm.sh; e.shw = dm.shw; e.roads = dm.roads; e.walls = dm.walls; } if (dm.cl) (r.dm && r.dm.alg >= 7 ? mergeLand : patchOld)(e, dm); }
        this.loaded.set(r.id, e); this.sort(); this.gen++; this.log.push([this.gen, r.bboxMerc]); if (this.log.length > 200) this.log.shift();
      } }).catch(() => this.loading.delete(r.id)));
    return this.loading.get(r.id);
  }
  drop(keepBB) { for (const [id, e] of this.loaded) if (!bboxIntersects(e.rec.bboxMerc, keepBB)) this.loaded.delete(id); this.sort(); }
  sort() { this.order = [...this.loaded.values()].filter((e) => e.rec.ready).sort((a, b) => a.rec.mppMerc - b.rec.mppMerc); }
  // có tờ nào giao hộp bao bb được nạp sau lần gen0 không (để biết khi nào dựng lại địa hình 3D)
  loadedSince(gen0, bb) { return this.log.some(([g, b]) => g > gen0 && bboxIntersects(b, bb)); }
  // bỏ một tờ (xóa khỏi kho, hoặc georef đổi)
  forget(id) { this.loaded.delete(id); this.sort(); this.gen++; }
  // đường bộ, kè đọc từ hải đồ trong hộp bao Mercator bb: [{ k: 'r' | 'w', p: [[X, Y], …] }]; chỗ nhiều tờ chồng nhau chỉ lấy tờ đang dùng ở chỗ đó
  lines(bb) {
    const out = []; for (const e of this.order) { if (!e.roads && !e.walls) continue; if (!bboxIntersects(e.rec.bboxMerc, bb)) continue;
      for (const [k, Ls] of [['r', e.roads || []], ['w', e.walls || []]]) for (const L of Ls) { let run = []; const end = () => { if (run.length > 1) out.push({ k, p: run }); run = []; };
        let px = null; for (let i = 0; i < L.length; i += 2) { const q = [L[i], L[i + 1]], n = px ? Math.max(1, Math.ceil(Math.hypot(q[0] - px[0], q[1] - px[1]) / 24)) : 1; // đoạn dài chia nhỏ để cắt đúng mép vùng, mép tờ
          for (let s = px ? 1 : n; s <= n; s++) { const x = px ? px[0] + (q[0] - px[0]) * s / n : q[0], y = px ? px[1] + (q[1] - px[1]) * s / n : q[1], [X, Y] = e.xf.pxToMerc(x, y); if (X < bb[0] || X > bb[2] || Y < bb[1] || Y > bb[3] || this.sample(X, Y).rec !== e.rec) { end(); continue; } run.push([X, Y]); } px = q; } end(); } }
    return out;
  }
  // → { cls (0 đất … 4 sâu), rec, z } hoặc rec = null khi không có hải đồ; z (m, dương = cao hơn số 0 hải đồ) có khi tờ đã đọc độ sâu
  sample(X, Y) {
    let z = null, rk = 0;
    const tryE = (e) => {
      const b = e.rec.bboxMerc; if (X < b[0] || X > b[2] || Y < b[1] || Y > b[3] || !inside(X, Y, e.rec.plyMerc)) return -1;
      if (e.ver !== e.rec.ver) { e.ver = e.rec.ver; e.xf = e.rec.xf; }
      const [px, py] = e.xf.mercToPx(X, Y), gx = Math.floor(px / e.cell), gy = Math.floor(py / e.cell);
      if (gx < 0 || gy < 0 || gx >= e.gw || gy >= e.gh) return -1;
      if (e.z) { // lưới z: nội suy song tuyến giữa tâm 4 ô
        const fx = Math.max(0, Math.min(e.zgw - 1.001, px / e.zcell - 0.5)), fy = Math.max(0, Math.min(e.zgh - 1.001, py / e.zcell - 0.5)), x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, o = y0 * e.zgw + x0;
        z = ((e.z[o] * (1 - ax) + e.z[o + 1] * ax) * (1 - ay) + (e.z[o + e.zgw] * (1 - ax) + e.z[o + e.zgw + 1] * ax) * ay) / 10;
      }
      if (e.sh) rk = e.sh[((py / 16) | 0) * e.shw + ((px / 16) | 0)] || 0; // bờ đá
      const v = e.grid[gy * e.gw + gx]; return v === 255 ? 4 : v;
    };
    for (const e of this.order) { const c = tryE(e); if (c >= 0) return { cls: c, rec: e.rec, z, rk }; }
    return { cls: 4, rec: null, z: null };
  }
}
