// Radar mô phỏng: mỗi tia đi từ anten ra xa, chạm mặt nào thì mặt đó dội lại, phần khuất phía sau không hiện
// (bờ, núi theo độ cao, bãi lộ, cầu bến, tàu khác, tàu đậu, đèn / phao); có vòng cự ly, EBL/VRM.
import { NM, fmtDist, pad3, brgDeg } from './nav.js';
import { outline, b2w, freeboard } from './moored.js';

export const RANGES = [0.25, 0.5, 0.75, 1.5, 3, 6, 12, 24];
const RINGS = { 0.25: 0.05, 0.5: 0.1, 0.75: 0.25, 1.5: 0.25, 3: 0.5, 6: 1, 12: 2, 24: 4 };
const NB = 1024, NR = 300, MARG = 19; // MARG: chừa quanh mặt radar cho số phương vị (điểm ảnh)
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// mật độ nhiễu mưa theo "ô mưa" (vùng mưa dày / thưa cỡ 2 km), nội suy mượt giữa các nút lưới
function cellK(x, y) { const S = 1800, gx = x / S, gy = y / S, ix = Math.floor(gx), iy = Math.floor(gy), fx = gx - ix, fy = gy - iy, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1); return 0.3 + 1.4 * ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy); }
// ---------- mục tiêu có hình: tia chạm mặt nào thì chỉ mặt đó dội lại ----------
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // góc lệch luôn về −π…π (trừ thẳng thì mục tiêu ở 180°–360° bị kéo thành cung)
// P: đường bao [x, y, x, y…] so với radar; top: chỗ cao nhất dội sóng, deck: mặt che khuất phía sau (m trên mặt nước); min: nửa bề rộng nhỏ nhất trên màn (điểm ảnh)
export function target(dx, dy, P, top, deck, min, v) {
  const d = Math.hypot(dx, dy), bt = Math.atan2(dx, dy); let lo = 0, hi = 0; if (P) for (let i = 0; i < P.length; i += 2) { const q = wrap(Math.atan2(P[i], P[i + 1]) - bt); if (q < lo) lo = q; if (q > hi) hi = q; }
  return { d, bt, lo, hi, P, top, deck, min, v };
}
// tia (sx, sy) từ gốc: chạm đường bao lần đầu ở t1, ra ở t2; cos: tia đập vuông góc vào mặt thì 1, sượt thì 0
function cast(P, sx, sy) {
  let t1 = Infinity, t2 = -Infinity, cos = 0, n = 0; const m = P.length;
  for (let i = 0; i < m; i += 2) {
    const k = (i + 2) % m, ex = P[k] - P[i], ey = P[k + 1] - P[i + 1], den = sx * ey - sy * ex; if (Math.abs(den) < 1e-9) continue;
    const t = (P[i] * ey - P[i + 1] * ex) / den, u = (P[i] * sy - P[i + 1] * sx) / den; if (t <= 0 || u < 0 || u > 1) continue; n++;
    if (t < t1) { t1 = t; cos = Math.abs(den) / Math.hypot(ex, ey); } if (t > t2) t2 = t;
  }
  return n > 1 ? { t1, t2, cos } : null; // chỉ cắt một lần: radar nằm trong đường bao
}
const RAIN = 0.12; // mật độ nhiễu mưa (người dùng muốn rất ít); ngoài mưa và chút nhiễu sóng sát tàu thì không có chấm nhiễu nào khác
const BEAM = 0.0105, PULSE = 10; // nửa búp sóng ngang (rad), độ dài xung (m) = độ dày vệt
export class Radar {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d');
    this.buf = new Uint8Array(NB * NR); this.age = new Float32Array(NB);
    this.sweep = 0; this.acc = 0; this.ri = 3; this.mode = 'H'; this.mark = null; this.lut = null; this.img = null; this.size = 0; this.fast = NB;
  }
  get range() { return RANGES[this.ri]; }
  setRange(i) { this.ri = Math.max(0, Math.min(RANGES.length - 1, i)); this.buf.fill(0); this.fast = NB; } // fast: đổi thang thì quét nhanh một vòng (≈ 0,3 giây) để có hình ngay
  // danh sách mục tiêu quanh tàu mình: tàu khác, tàu đậu (đường bao thân), phao, đèn, tiêu (điểm)
  targets(W, S, ships, rM) {
    const O = W.objs || {}, out = [], near = (o) => Math.hypot(o.x - S.x, o.y - S.y) <= rM + (o.L || 0) / 2;
    for (const o of ships || []) if (near(o)) { const L = o.L, B = o.B || L * 0.17, sn = Math.sin(o.psi || 0), cs = Math.cos(o.psi || 0), P = []; for (const [bx, by] of [[L / 2, 0], [L * 0.36, B / 2], [-L / 2, B / 2], [-L / 2, -B / 2], [L * 0.36, -B / 2]]) P.push(o.x - S.x + bx * sn + by * cs, o.y - S.y + bx * cs - by * sn); out.push(target(o.x - S.x, o.y - S.y, P, 3 + 0.16 * L, 1 + 0.04 * L, 2.4, 255)); }
    for (const o of O.ships || []) if (near(o)) { const P = []; for (const [bx, by] of outline(o, 10)) { const q = b2w(o, bx, by); P.push(q[0] - S.x, q[1] - S.y); } const f = freeboard(o) || 1.5; out.push(target(o.x - S.x, o.y - S.y, P, f + 0.12 * o.L, f, 2.4, 255)); }
    for (const o of O.lights || []) if (near(o)) { const k = o.kind || '', L = k === 'light'; out.push(target(o.x - S.x, o.y - S.y, null, L ? 15 : /^beacon/.test(k) ? 6 : 4, -1e3, L ? 1.8 : 1.3, 240)); }
    return out;
  }
  // quét thêm các tia trong khoảng dt (giây thực); anten 24 v/ph
  // rain 0..1: nhiễu mưa (hạt lấm tấm, dày ở gần) và tín hiệu bờ yếu đi ở xa; opt: { hA: độ cao anten trên mặt nước (m), tide: mực nước (m) }
  step(dt, W, S, waveH, rain, ships, opt = {}) {
    this.acc += dt * 0.4 * NB; let n = Math.floor(this.acc); this.acc -= n; if (n > NB / 4) n = NB / 4; if (this.fast > 0) { const k = Math.min(this.fast, 60); n += k; this.fast -= n; }
    if (!n) return; const rM = this.range * NM, dr = rM / NR, mpp = rM / (this.lut ? this.lut.R : 150), hA = opt.hA || 15, tide = opt.tide || 0;
    const segs = (W.segs || []).filter((s) => !s.ship), T = this.targets(W, S, ships, rM), sea = Math.min(0.1, (waveH || 0) * 0.035) * Math.min(1, dr / 9), rc = Math.min(1, rain || 0), cell = Math.max(12, dr);
    // trước mép cầu bến là nước dù hải đồ tô đất (như địa hình 3D)
    const wet = (x, y) => { for (const g of segs) { const sd = (x - g.ax) * g.nx + (y - g.ay) * g.ny; if (sd <= 0 || sd >= 70) continue; const t = (x - g.ax) * g.tx + (y - g.ay) * g.ty; if (t > -15 && t < g.len + 15) return true; } return false; };
    const hits = []; let hn = 0; const now = performance.now();
    for (let k = 0; k < n; k++) {
      const b = this.sweep, a = b / NB * 2 * Math.PI, sx = Math.sin(a), sy = Math.cos(a), row = b * NR, buf = this.buf; hits.length = 0;
      // mục tiêu trên tia: ngoài mép thân thì còn nhòe thêm nửa búp sóng; vệt nhỏ hơn cỡ tối thiểu trên màn thì nở ra cho đủ
      for (const o of T) {
        const e0 = wrap(a - o.bt), m = Math.max(BEAM, o.min * mpp / o.d - (o.hi - o.lo) / 2), over = e0 < o.lo ? o.lo - e0 : e0 > o.hi ? e0 - o.hi : 0; if (over >= m) continue;
        let h = null; if (o.P) { const g = (o.hi - o.lo) * 0.01, q = o.bt + Math.max(o.lo + g, Math.min(o.hi - g, e0)); h = cast(o.P, Math.sin(q), Math.cos(q)); if (!h) continue; } else h = { t1: o.d, t2: o.d, cos: 1 };
        if (h.t1 < rM) hits.push({ t1: h.t1, t2: over > 0 ? h.t1 : h.t2, top: o.top, deck: over > 0 ? -1e3 : o.deck, th: Math.max(PULSE, (o.min + 0.8) * mpp) * Math.sqrt(1 - (over / m) ** 2), v: o.v * (0.8 + 0.2 * h.cos) });
      }
      // mép cầu bến
      for (const s of segs) {
        const ex = s.bx - s.ax, ey = s.by - s.ay, den = sx * ey - sy * ex; if (Math.abs(den) < 1e-9) continue;
        const qx = s.ax - S.x, qy = s.ay - S.y, t = (qx * ey - qy * ex) / den, u = (qx * sy - qy * sx) / den;
        if (t > 0 && t < rM && u >= 0 && u <= 1) hits.push({ t1: t, t2: t, top: (s.top || 4) - tide, deck: (s.top || 4) - tide, th: Math.max(8, 1.6 * mpp), v: 255 });
      }
      hits.sort((p, q) => p.t1 - q.t1); hn = 0;
      // đi dọc tia: E = góc cao nhất đã bị che (tang), vật nào thấp hơn đường này thì khuất
      let E = -Infinity, run = 0, inside = 0; const vis = [];
      for (let j = 0; j < NR; j++) {
        const d = (j + 0.5) * dr;
        while (hn < hits.length && hits[hn].t1 < d + dr / 2) { const h = hits[hn++]; if ((h.top - hA) / Math.max(1, h.t1) >= E) vis.push(h); E = Math.max(E, (h.deck - hA) / Math.max(1, h.t1), (h.deck - hA) / Math.max(1, h.t2)); inside = Math.max(inside, h.t2); }
        let v = 0;
        if (d >= inside) {
          const x = S.x + sx * d, y = S.y + sy * d, q = W.radarAt ? W.radarAt(x, y) : { c: W.classAt(x, y), z: null }, dry = q.c < 2 && !(segs.length && wet(x, y));
          const z = q.z !== null ? q.z - tide : q.c === 0 ? 2.5 + Math.min(320, run * 0.2) : 1.5 - tide;
          if (dry && q.c === 0) {
            // đất: cây, nhà cao thấp trên mặt đất; sườn quay về radar thì dội mạnh, sau đỉnh thì khuất
            run += dr; const r1 = hash(Math.floor(x / cell), Math.floor(y / cell)), hh = 1 + 9 * r1 * r1, ex = z + hh - hA - (E === -Infinity ? -1e9 : E * d);
            if (ex > 0) v = run <= Math.max(16, 2.4 * mpp) ? 255 : ex > 0.6 ? 115 + Math.min(140, ex * 14) : r1 < 0.12 ? 80 : 0;
            E = Math.max(E, (z + hh * 0.5 - hA) / d);
          } else if (dry && z > 0) { run = 0; const c2 = Math.max(6, dr); if ((z - hA) / d >= E && hash(Math.floor(x / c2), Math.floor(y / c2)) < 0.35) v = 110; E = Math.max(E, (z - hA) / d); } // bãi đang lộ trên mặt nước
          else { run = 0; if (sea && d < 400 && -hA / d >= E && Math.random() < sea * Math.exp(-d / 110)) v = 75; }
        }
        if (rc) { if (v) v *= 1 - 0.25 * rc * Math.min(1, d / 15000); if (Math.random() < rc * RAIN * Math.min(0.06, dr / 1000) * Math.exp(-d / 8000) * cellK(S.x + sx * d, S.y + sy * d)) v = Math.max(v, 35 + 45 * Math.random()); }
        buf[row + j] = v;
      }
      for (let j = NR - 1; j > 0; j--) if (buf[row + j - 1] > buf[row + j]) buf[row + j] = Math.max(buf[row + j], buf[row + j - 1] * 0.85);
      for (const h of vis) { const j0 = Math.floor(h.t1 / dr), j1 = Math.min(NR, j0 + Math.max(1, Math.round(h.th / dr))); for (let j = j0; j < j1; j++) buf[row + j] = Math.max(buf[row + j], h.v); }
      this.age[b] = now; this.sweep = (b + 1) % NB;
    }
  }
  buildLut(N) {
    const R = N / 2 - MARG, ab = new Uint16Array(N * N), rj = new Uint16Array(N * N), inn = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = x - N / 2 + 0.5, dy = N / 2 - y - 0.5, r = Math.hypot(dx, dy), i = y * N + x;
      if (r >= R) continue; inn[i] = 1;
      let a = Math.atan2(dx, dy); if (a < 0) a += 2 * Math.PI;
      ab[i] = Math.floor(a / (2 * Math.PI) * NB) % NB; rj[i] = Math.min(NR - 1, Math.floor(r / R * NR));
    }
    this.lut = { ab, rj, inn, R, N }; this.img = this.g.createImageData(N, N);
  }
  draw(S, route, wpIdx) {
    const cv = this.cv, w = cv.clientWidth | 0, h = cv.clientHeight | 0; if (!w || !h) return;
    const N = Math.max(120, Math.min(w, h)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (!this.lut || this.lut.N !== N) this.buildLut(N);
    const g = this.g, L = this.lut, out = new Uint32Array(this.img.data.buffer), hdgB = this.mode === 'H' ? Math.round(S.psi / (2 * Math.PI) * NB) : 0;
    const now = performance.now(), per = 1000 / 0.4;
    const fade = new Float32Array(NB); for (let b = 0; b < NB; b++) fade[b] = Math.max(0.62, 1 - 0.38 * Math.min(1, (now - this.age[b]) / per));
    const bg = 0xff2a1206; // ABGR: nền xanh đêm
    for (let i = 0; i < out.length; i++) {
      if (!L.inn[i]) { out[i] = 0; continue; }
      const b = (L.ab[i] + hdgB + NB) % NB, j = L.rj[i], v0 = this.buf[b * NR + j], v = Math.max(v0, this.buf[((b + 1) % NB) * NR + j] * 0.9, this.buf[((b + NB - 1) % NB) * NR + j] * 0.9);
      if (!v) { out[i] = bg; continue; }
      const k = Math.min(1, (v < 110 ? v * 0.00625 : 0.45 + 0.55 * v / 255) * fade[b]), // nhiễu (< 110) mờ hẳn so với mục tiêu
        r = 255 * k, gg = 40 + 200 * k, bb = 10 + 30 * k;
      out[i] = 0xff000000 | (bb << 16) | (gg << 8) | (r | 0);
    }
    const ox = (w - N) / 2, oy = 0, cx = ox + N / 2, cy = N / 2, R = L.R; // mặt radar sát mép trên khung
    g.clearRect(0, 0, w, h); g.putImageData(this.img, ox | 0, oy | 0);
    const rot = this.mode === 'H' ? -S.psi : 0, rM = this.range * NM, k = R / rM;
    const cr = Math.cos(rot), sr = Math.sin(rot), toS = (x, y) => { const dx = (x - S.x) * k, dy = (y - S.y) * k; return [cx + dx * cr + dy * sr, cy - (dy * cr - dx * sr)]; };
    g.save();
    // vòng cự ly
    g.strokeStyle = 'rgba(110,160,210,.45)'; g.lineWidth = 1; const ring = RINGS[this.range];
    for (let r = ring; r < this.range + 1e-6; r += ring) { g.beginPath(); g.arc(cx, cy, r * NM * k, 0, 7); g.stroke(); }
    // thang phương vị
    g.strokeStyle = 'rgba(160,190,220,.7)'; g.fillStyle = '#9FB8CF'; g.font = '9px Consolas'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 5) { const a = d * Math.PI / 180 + rot, s = Math.sin(a), c = Math.cos(a), l = d % 30 === 0 ? 7 : d % 10 === 0 ? 5 : 2.5; g.beginPath(); g.moveTo(cx + s * R, cy - c * R); g.lineTo(cx + s * (R + l), cy - c * (R + l)); g.stroke(); if (d % 30 === 0) g.fillText(pad3(d), cx + s * (R + 11), cy - c * (R + 11)); }
    // đường mũi tàu
    const ha = S.psi + rot; g.strokeStyle = '#E8F0F6'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(ha) * R, cy - Math.cos(ha) * R); g.stroke();
    // tia quét
    const sa = this.sweep / NB * 2 * Math.PI + rot; g.strokeStyle = 'rgba(255,220,120,.35)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(sa) * R, cy - Math.cos(sa) * R); g.stroke();
    // tàu mình
    g.strokeStyle = '#E8F0F6'; g.lineWidth = 1; const shp = Math.max(4, 60 * k); g.translate(cx, cy); g.rotate(ha); g.beginPath(); g.moveTo(0, -shp); g.lineTo(shp * 0.25, -shp * 0.5); g.lineTo(shp * 0.25, shp * 0.5); g.lineTo(-shp * 0.25, shp * 0.5); g.lineTo(-shp * 0.25, -shp * 0.5); g.closePath(); g.stroke(); g.setTransform(1, 0, 0, 1, 0, 0);
    // mục tiêu đang chọn (tàu khác): vòng vuông kiểu ARPA + véc-tơ thật 6 phút
    if (this.tgt) { const t = this.tgt, [px, py] = toS(t.x, t.y), [qx, qy] = toS(t.x + t.vx * 360, t.y + t.vy * 360); g.strokeStyle = '#7CF29A'; g.lineWidth = 1.4; g.strokeRect(px - 7, py - 7, 14, 14); g.beginPath(); g.moveTo(px, py); g.lineTo(qx, qy); g.stroke(); }
    // EBL / VRM
    if (this.mark) {
      const m = this.mark, d = Math.hypot(m.x - S.x, m.y - S.y), b = brgDeg(m.x - S.x, m.y - S.y), a = b * Math.PI / 180 + rot;
      g.strokeStyle = '#7CF29A'; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R); g.stroke();
      if (d < rM) { g.beginPath(); g.arc(cx, cy, d * k, 0, 7); g.stroke(); }
      g.setLineDash([]); m.d = d; m.b = b;
    }
    g.restore();
  }
  // điểm bấm trên màn → tọa độ thật
  pick(sx, sy, S) {
    const w = this.cv.width, h = this.cv.height, cx = w / 2, cy = Math.max(120, Math.min(w, h)) / 2, R = this.lut ? this.lut.R : Math.min(w, h) / 2 - MARG, k = R / (this.range * NM);
    const rot = this.mode === 'H' ? -S.psi : 0, X = (sx - cx) / k, Y = (cy - sy) / k, c = Math.cos(rot), s = Math.sin(rot);
    return { x: S.x + X * c - Y * s, y: S.y + X * s + Y * c };
  }
}
export { fmtDist };
