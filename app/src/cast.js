// Chiếu cảnh 3D sang màn hình khác (thuần JS): đóng gói số liệu cảnh ở laptop, mở gói và nội suy ở màn hình chiếu.
// Laptop chỉ gửi số liệu (vài trăm byte mỗi lần, 30 lần / giây); TV, Pad tự vẽ bằng cùng mã 3D của app nên hình không bị nén, không giật theo mạng.
// Hai loại gói: gói nhanh (packState) và gói nặng gửi một lần khi đổi: tàu, địa hình, cầu bến + phao + tàu đậu (castShip, packTerr, packObjs).

export const CAST_HZ = 30;
export const CAST_VIEWS = ['bridge', 'wingP', 'wingS', 'top', 'follow'];
// độ nét: bề rộng hình vẽ (điểm ảnh), không vượt quá màn hình thật
export const CAST_RES = [['nhe', 'Nhẹ', 1280], ['vua', 'Vừa', 1600], ['net', 'Nét', 2200], ['max', 'Tối đa', 1e5]];
export const resWidth = (k) => (CAST_RES.find((r) => r[0] === k) || CAST_RES[2])[2];

const r3 = (v) => Math.round(v * 1000) / 1000, r5 = (v) => Math.round(v * 1e5) / 1e5;
const EK = ['wt', 't', 'awTo', 'awKn', 'sunEl', 'sunAz', 'vis', 'tide', 'waveH', 'waveD', 'waveT', 'rain', 'cloud', 'flash', 'wDir', 'wKn', 'daySec', 'spd', 'prop'];

// o: { c (đồng hồ laptop ms), sim, org (số lần đổi bài / dời gốc), ver, st, e, segs, tr, anchors, h, dev (góc nhìn từng màn hình), bn (dòng báo) }
export function packState(o) {
  const { st, e } = o;
  return {
    c: Math.round(o.c * 10) / 10, n: o.sim, o: o.org, v: o.ver, st: [r3(st.x), r3(st.y), r5(st.psi), r3(st.delta || 0)],
    e: EK.map((k) => (e[k] === undefined || e[k] === null ? null : r5(e[k]))), li: Object.keys(e.lights || {}).filter((k) => e.lights[k]), bo: e.bolt ? { t: e.bolt.t, az: e.bolt.az, dist: e.bolt.dist } : null,
    sg: (o.segs || []).map((q) => q.map((v, i) => (i < 6 ? r3(v) : v))), tr: (o.tr || []).map((q) => [q.id, q.tpl, r3(q.x), r3(q.y), r5(q.psi), r3(q.u || 0), q.fishing ? 1 : 0]),
    an: (o.anchors || []).map((a) => [a.id, a.st, r3(a.chain), a.ax === null || a.ax === undefined ? null : r3(a.ax), a.ay === null || a.ay === undefined ? null : r3(a.ay), r3(a.bx), r3(a.by)]), h: r3(o.h || 0), d: o.dev || {}, bn: o.bn || ''
  };
}
export function openState(m) {
  const e = {}; EK.forEach((k, i) => { if (m.e[i] !== null) e[k] = m.e[i]; }); e.lights = {}; for (const k of m.li) e.lights[k] = true; e.bolt = m.bo;
  return { c: m.c, n: m.n, o: m.o, v: m.v, st: { x: m.st[0], y: m.st[1], psi: m.st[2], delta: m.st[3] }, e, segs: m.sg, tr: m.tr.map((q) => ({ id: q[0], tpl: q[1], x: q[2], y: q[3], psi: q[4], u: q[5], fishing: !!q[6] })), an: m.an.map((a) => ({ id: a[0], st: a[1], chain: a[2], ax: a[3], ay: a[4], bx: a[5], by: a[6] })), h: m.h, d: m.d, bn: m.bn };
}

// tàu: thông số tab 1 kèm mô hình, bỏ ảnh bản vẽ (nặng, màn hình chiếu không dùng)
export const castShip = (p, q) => JSON.stringify({ q, p }, (k, v) => (typeof v === 'string' && v.length > 400 && v.startsWith('data:') ? undefined : v));

// cầu bến, cọc bích, đèn / phao, tàu đậu + thông số các tàu đó; dep: độ sâu tại chân đèn và chỗ neo nằm (màn hình chiếu không có hải đồ)
const dKey = (x, y) => Math.round(x * 10) + ',' + Math.round(y * 10);
export function packObjs(W, pmap, org) {
  const dep = {}, put = (x, y) => { dep[dKey(x, y)] = r3(W.depthAt(x, y)); };
  for (const l of W.objs.lights) if (l.kind === 'light') put(l.x, l.y);
  for (const s of W.objs.ships || []) for (const a of s.anchors || []) if (a.x !== null && a.x !== undefined) put(a.x, a.y);
  return JSON.stringify({ o: org, segs: W.segs.filter((s) => !s.ship).map(({ ax, ay, bx, by, tx, ty, nx, ny, len, depth, top, bi, s0 }) => ({ ax, ay, bx, by, tx, ty, nx, ny, len, depth, top, bi, s0 })), bollards: W.bollards.map(({ x, y, top, n, bi, s }) => ({ x, y, top, n, bi, s })), lights: W.objs.lights, berths: W.objs.berths.map((b) => ({ name: b.name, id: b.id, pts: b.pts })), ships: W.objs.ships || [], dep, pmap: pmap || {} },
    (k, v) => (typeof v === 'string' && v.length > 400 && v.startsWith('data:') ? undefined : v));
}
// dựng «thế giới» vừa đủ cho View3D ở màn hình chiếu
export function castWorld(d) {
  return { segs: d.segs, bollards: d.bollards, objs: { lights: d.lights, berths: d.berths, ships: d.ships, routes: [] }, noChartDepth: 30, hasCharts: () => true, depthAt(x, y) { const v = d.dep[dKey(x, y)]; return v === undefined ? 30 : v; } };
}

// đường bộ, kè: tọa độ so với tâm vùng, làm tròn 0,1 m
const packLines = (L, cx, cy) => (L ? [L.roads, L.walls].map((A) => A.map((p) => p.map((q) => [Math.round((q[0] - cx) * 10), Math.round((q[1] - cy) * 10)]).flat())) : null);
const openLines = (L, cx, cy) => { const f = (A) => A.map((p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i] / 10 + cx, p[i + 1] / 10 + cy]); return o; }); return L ? { roads: f(L[0]), walls: f(L[1]) } : { roads: [], walls: [] }; };
// địa hình: [độ dài phần đầu u32][JSON { o, n, cx, cy, Df, L }][đệm cho chẵn 4][ax f32 × n][độ cao i16 (dm) × n²][lớp u8 × n², bit 6 = bờ đá, bit 7 = độ cao đọc từ hải đồ]
export function packTerr(raw, org) {
  const head = new TextEncoder().encode(JSON.stringify(raw ? { o: org, n: raw.n, cx: raw.cx, cy: raw.cy, Df: raw.Df, L: packLines(raw.lines, raw.cx, raw.cy) } : { o: org, n: 0 })), h4 = 4 + Math.ceil(head.length / 4) * 4;
  if (!raw) { const b = new Uint8Array(h4); new DataView(b.buffer).setUint32(0, head.length, true); b.set(head, 4); return b; }
  const n = raw.n, N = n * n, b = new Uint8Array(h4 + n * 4 + N * 3); new DataView(b.buffer).setUint32(0, head.length, true); b.set(head, 4);
  new Float32Array(b.buffer, h4, n).set(raw.ax); const z = new Int16Array(b.buffer, h4 + n * 4, N), c = new Uint8Array(b.buffer, h4 + n * 4 + N * 2, N);
  for (let i = 0; i < N; i++) { const rd = raw.cls[i] === 0 && !Number.isNaN(raw.zz[i]); z[i] = Math.max(-32000, Math.min(32000, Math.round((rd ? raw.zz[i] : -raw.dep[i]) * 10))); c[i] = raw.cls[i] | (raw.rk && raw.rk[i] ? 64 : 0) | (rd ? 128 : 0); }
  return b;
}
export function openTerr(buf) {
  const u = buf instanceof Uint8Array ? (buf.byteOffset % 4 ? buf.slice() : buf) : new Uint8Array(buf), B = u.buffer, o0 = u.byteOffset, hl = new DataView(B, o0).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(u.subarray(4, 4 + hl)));
  if (!m.n) return { o: m.o, raw: null };
  const n = m.n, N = n * n, h4 = o0 + 4 + Math.ceil(hl / 4) * 4, z = new Int16Array(B, h4 + n * 4, N), c = new Uint8Array(B, h4 + n * 4 + N * 2, N), cls = new Uint8Array(N), rk = new Uint8Array(N), dep = new Float32Array(N), zz = new Float32Array(N).fill(NaN);
  for (let i = 0; i < N; i++) { cls[i] = c[i] & 63; rk[i] = c[i] >> 6 & 1; dep[i] = -z[i] / 10; if (c[i] & 128) zz[i] = z[i] / 10; }
  return { o: m.o, raw: { n, cx: m.cx, cy: m.cy, Df: m.Df, ax: new Float32Array(B, h4, n).slice(), cls, dep, zz, rk, lines: openLines(m.L, m.cx, m.cy) } };
}

// Nội suy: vẽ trễ hơn gói mới nhất một chút (60–300 ms, tự theo độ trồi sụt của mạng) nên hình liền dù gói tới không đều.
const lerp = (a, b, f) => a + (b - a) * f, lerpA = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;
export class CastBuffer {
  constructor() { this.b = []; this.lag = []; this.delay = 90; this.last = null; }
  // m: gói đã mở (openState); now: đồng hồ máy này (ms). Bài mới / dời gốc thì bỏ gói cũ
  push(m, now) {
    const L = this.b[this.b.length - 1]; if (L && (L.n !== m.n || L.o !== m.o || m.c < L.c || m.c - L.c > 1500 || m.e.t < L.e.t - 0.5)) { this.b = []; if (m.c < L.c) this.lag = []; }
    this.b.push(m); if (this.b.length > 60) this.b.shift();
    const d = now - m.c; this.lag.push([now, d]); while (this.lag.length > 2 && now - this.lag[0][0] > 4000) this.lag.shift();
    let lo = Infinity, hi = -Infinity; for (const q of this.lag) { if (q[1] < lo) lo = q[1]; if (q[1] > hi) hi = q[1]; } this.off = lo;
    const want = Math.max(60, Math.min(300, 1000 / CAST_HZ + 25 + (hi - lo) * 1.1)); this.delay += (want - this.delay) * (want > this.delay ? 0.25 : 0.01); this.last = now;
  }
  sample(now) {
    const B = this.b; if (!B.length) return null; const T = now - this.off - this.delay; let i = B.length - 1; while (i > 0 && B[i].c > T) i--;
    const a = B[i], b = B[i + 1] || a, span = b.c - a.c; let f = span > 0 ? Math.max(0, Math.min(1, (T - a.c) / span)) : 0;
    if (b === a) { // hết gói: nối tiếp thêm tối đa 0,15 s theo hai gói cuối
      const p = B[i - 1]; if (!p || a.c <= p.c) return this.mix(a, a, 0); return this.mix(p, a, 1 + Math.max(0, Math.min(150, T - a.c)) / (a.c - p.c));
    }
    return this.mix(a, b, f);
  }
  mix(a, b, f) {
    const g = Math.min(1, f), e = { ...b.e }; for (const k of ['t', 'wt', 'daySec', 'tide', 'spd', 'prop', 'waveH', 'vis']) if (a.e[k] !== undefined && b.e[k] !== undefined) e[k] = lerp(a.e[k], b.e[k], f);
    const old = new Map(a.tr.map((q) => [q.id + '|' + q.tpl, q])), near = g < 0.5 ? a : b;
    return { ...b, st: { x: lerp(a.st.x, b.st.x, f), y: lerp(a.st.y, b.st.y, f), psi: lerpA(a.st.psi, b.st.psi, f), delta: lerp(a.st.delta, b.st.delta, g) }, e, segs: near.segs, tr: b.tr.map((q) => { const p = old.get(q.id + '|' + q.tpl); return p ? { ...q, x: lerp(p.x, q.x, f), y: lerp(p.y, q.y, f), psi: lerpA(p.psi, q.psi, f) } : q; }) };
  }
}
