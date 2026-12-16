// Dựng «mô hình độ sâu» của một tờ hải đồ raster: đọc số đo sâu + độ cao, dựng độ cao đất theo đường bình độ, mặt đáy, lưới z.
// Mọi tọa độ theo điểm ảnh tờ (không phụ thuộc georef). Dùng trong worker (charts/reader.worker.js) và trong Node (kiểm thử).
import { loadTemplates } from './digits.js';
import { readBlock, postFilter, dedupeHeights } from './read.js';
import { halfMasks, landElevation } from './terrain.js';
import { paletteInfo, waterTintIds, pureWater } from './img.js';
import { edgeSamples, cellClasses, cellTints, composeGrid } from './surface.js';
import { ALG } from './version.js';
import { isoLines } from './isobath.js';

export { ALG };                // phiên bản thuật toán (xem version.js)
export const CELL = 4;       // điểm ảnh tờ cho một ô lưới z

// độ cao mép bờ (mép đất vàng) so với số 0 hải đồ: theo độ cao bãi cạn lớn nhất đọc được, mặc định 3 m
export function coastHeight(snd) {
  const d = snd.filter((s) => s.dry && !s.del).map((s) => s.v).sort((a, b) => a - b);
  const p90 = d.length ? d[Math.min(d.length - 1, Math.floor(d.length * 0.9))] : 0;
  return Math.max(2.5, Math.min(4.5, Math.max(3, p90 + 0.3)));
}

// đọc số trên cả tờ theo khối 2048² (lề chồng để không cắt cụm số)
export function readAll(idx, W, H, P, k, onProgress) {
  const B = 2048, OV = Math.ceil(130 * k); let snd = [], hts = [], done = 0; const nb = Math.ceil(W / B) * Math.ceil(H / B);
  for (let by = 0; by < H; by += B) for (let bx = 0; bx < W; bx += B) {
    const X0 = Math.max(0, bx - OV), Y0 = Math.max(0, by - OV), X1 = Math.min(W, bx + B + OV), Y1 = Math.min(H, by + B + OV);
    const r = readBlock(idx, W, H, P, k, X0, Y0, X1 - X0, Y1 - Y0, [bx, by, Math.min(W, bx + B), Math.min(H, by + B)]);
    snd.push(...r.snd); hts.push(...r.hts); done++; if (onProgress) onProgress(done / nb);
  }
  const keep = postFilter(snd, k).map((o) => ({ x: Math.round(o.x * 10) / 10, y: Math.round(o.y * 10) / 10, v: o.v, dry: !!o.dry, sus: !!o.suspect }));
  return { snd: keep, hts: dedupeHeights(hts, k).map((h) => Object.assign({ x: Math.round(h.x), y: Math.round(h.y), v: h.v, kind: h.kind }, h.sus ? { sus: true, why: h.why } : {})) };
}

// opts: { du (dpi in), mpp (m / điểm ảnh tờ), snd?, hts? (có sẵn thì không đọc lại), userHts? (đọc lại độ cao nhưng giữ các độ cao người dùng sửa / thêm), hc?, onProgress(f, chữ), log }
export async function buildDepthModel(idx, W, H, pal, opts = {}) {
  const prog = opts.onProgress || (() => {}), log = opts.log || (() => {});
  await loadTemplates();
  const P = paletteInfo(pal), k = (opts.du || 250) / 250;
  let snd = opts.snd, hts = opts.hts;
  if (!snd || !hts) { const r = readAll(idx, W, H, P, k, (f) => prog(f * 0.55, 'Đọc số độ sâu, độ cao')); if (!snd) snd = r.snd; if (!hts) hts = r.hts; }
  // độ cao người dùng sửa / thêm thay số app đọc ở gần đó (≤ 40 điểm ảnh)
  if (opts.userHts && opts.userHts.length) { const U = opts.userHts; hts = hts.filter((h) => !U.some((u) => Math.abs(u.x - h.x) < 40 * k && Math.abs(u.y - h.y) < 40 * k)).concat(U); }
  log('số đo sâu ' + snd.length + ', độ cao ' + hts.length);
  const hc = opts.hc || coastHeight(snd);
  prog(0.6, 'Tách đất, bãi, nước');
  const M = halfMasks(idx, W, H, P, k);
  prog(0.7, 'Đọc đường bình độ, dựng núi');
  const T = landElevation(M, hts, opts.mpp || 2, hc, k, log);
  const { W2, H2 } = M, clsT = M.cls2.slice(); for (let i = 0; i < clsT.length; i++) if (T.land[i]) clsT[i] = 3;
  const edges = edgeSamples(clsT, W2, H2, hc), gw = Math.ceil(W / CELL), gh = Math.ceil(H / CELL), cl = cellClasses(clsT, W2, H2, gw, gh, CELL);
  const tn = cellTints(M.tint2, cl, W2, H2, gw, gh, CELL), mpp = opts.mpp || 2;
  prog(0.85, 'Đọc đường đẳng sâu');
  const iso = isoLines(idx, W, H, P, k, cl, gw, gh, CELL, log), info = {};
  prog(0.93, 'Dựng mặt đáy');
  const z = composeGrid({ cl, tn, gw, gh, cell: CELL, W2, H2, Eland: T.E, edges, snd, mpp, iso, k, info });
  prog(1, 'Xong');
  return { alg: ALG, made: Date.now(), W, H, cell: CELL, gw, gh, hc, mpp, k, nTint: M.nTint, interval: T.interval, levels: T.levels, fit: T.fit, nSpots: T.nSpots, isoAll: info.isoAll || 0, isoOk: info.isoOk || 0, snd, hts, z, cl, tn, edges, iso };
}

// dựng lại phần nước / bãi sau khi sửa số đo sâu (không cần ảnh hải đồ): giữ ô đất, tam giác lại
export function rebuildWater(m) {
  const info = {}, z = composeGrid({ cl: m.cl, tn: m.tn || null, gw: m.gw, gh: m.gh, cell: m.cell, W2: 0, H2: 0, Eland: null, edges: m.edges, snd: m.snd, zPrev: m.z, mpp: m.mpp, iso: m.iso, k: m.k || 1, info });
  return Object.assign({}, m, { z, alg: ALG, made: Date.now(), isoAll: info.isoAll || 0, isoOk: info.isoOk || 0 });
}

// tờ dựng bằng thuật toán cũ: lấy thêm từ ảnh màu nước từng ô (đa số trong ô, ô bãi / đất bỏ qua) và đường đẳng sâu,
// rồi dựng lại mặt nước — không đọc lại số, không dựng lại núi, giữ số đo / độ cao và chỗ người dùng sửa. du: dpi của tờ
export function addImageLayers(idx, W, H, pal, m, du = 250) {
  const P = paletteInfo(pal), k = du / 250, { gw, gh, cell, cl } = m;
  if (m.tn && (m.alg || 1) >= 3) return rebuildWater(Object.assign({}, m, { iso: isoLines(idx, W, H, P, k, cl, gw, gh, cell), k })); // đã có màu nước
  const { TI, n } = waterTintIds(idx, P), tint2 = new Uint8Array(gw * gh);
  const c = new Uint8Array(8);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const o = y * gw + x; if (cl[o] === 2 || cl[o] === 3) continue; c.fill(0); let bt = 0, bn = 0;
    for (let yy = y * cell; yy < Math.min(H, (y + 1) * cell); yy++) for (let xx = x * cell; xx < Math.min(W, (x + 1) * cell); xx++) { const i = yy * W + xx, t = TI[idx[i]]; if (t && pureWater(idx, W, H, i, P.cls) && ++c[t] > bn) { bn = c[t]; bt = t; } }
    tint2[o] = bt; }
  const tn = cellTints(tint2, cl, gw, gh, gw, gh, 2); // tint2 đã ở độ phân giải ô: lấy thẳng + lấp ô nước thiếu
  const iso = isoLines(idx, W, H, P, k, cl, gw, gh, cell);
  return rebuildWater(Object.assign({}, m, { tn, nTint: n, iso, k }));
}
