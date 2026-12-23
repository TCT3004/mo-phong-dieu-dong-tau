// Tàu lắc theo sóng (thuần JS, chỉ để nhìn — không ảnh hưởng tốc độ, quay trở): nhấp nhô, lắc dọc, lắc ngang có quán tính.
// Mặt sóng dọc thân tàu cho ra độ cao trung bình và độ dốc; tàu là hệ dao động có chu kỳ riêng theo cỡ tàu, nên khi nhịp gặp sóng
// gần chu kỳ riêng thì mũi chúi sâu rồi ngóc cao hơn mặt sóng (trước đây tàu bám sát mặt sóng như cái phao, mũi không bao giờ chúi).
const PX = [-4, -3, -2, -1, 0, 1, 2, 3, 4], PXX = PX.reduce((a, i) => a + i * i, 0);

// mặt phẳng khớp mặt sóng quanh thân tàu. h(bx, by): độ cao mặt nước tại điểm hệ tàu (x về mũi, y sang phải) → { z, p (mũi lên +), r (mạn phải lên +) } rad
export function waveFit(h, L, B) {
  const dx = L * 0.46 / 4; let s0 = 0, s1 = 0; for (const i of PX) { const q = h(i * dx, 0); s0 += q; s1 += q * i; }
  let c = 0; for (const k of [-0.25, 0, 0.25]) c += h(k * L, B / 2) - h(k * L, -B / 2);
  return { z: s0 / PX.length, p: Math.atan(s1 / PXX / dx), r: Math.atan2(c / 3, B) };
}
// nhịp sóng và lắc (Cài đặt): 1 = đúng vật lý, mặc định 2
export const waveK = (set) => Math.max(0.5, Math.min(4, +(set && set.waveK) || 2));
// chu kỳ riêng (s) theo cỡ tàu; lắc ngang lấy ngắn hơn tàu thật để hợp với nhịp sóng ×2 (nếu không tàu gần như không lắc ngang)
export const pitchPeriod = (L) => Math.max(1.8, 0.5 * Math.sqrt(L));
export const rollPeriod = (B) => Math.max(2.2, 1.05 * Math.sqrt(B));

const ZH = 0.4, ZP = 0.28, ZR = 0.32;
export class ShipMotion {
  constructor() { this.z = this.p = this.r = 0; this.vz = this.vp = this.vr = 0; this.t = null; this.q = null; }
  // q: waveFit tại lúc này; t: thời gian (s); k: hệ số giảm lắc (tàu buộc dây < 1)
  step(q, L, B, t, k = 1) {
    const tg = { z: q.z * k, p: q.p * k, r: q.r * 1.25 * k }, dt = this.t === null ? NaN : t - this.t; this.t = t;
    if (!(dt >= 0 && dt < 2)) { this.z = tg.z; this.p = tg.p; this.r = tg.r; this.vz = this.vp = this.vr = 0; this.q = tg; return this; } // lần đầu, tua lại
    if (dt === 0) { if (Math.abs(this.z - tg.z) > 3) { this.z = tg.z; this.p = tg.p; this.r = tg.r; } this.q = tg; return this; }
    const a = this.q || tg, n = Math.ceil(dt / 0.04), d = dt / n, wp = 2 * Math.PI / pitchPeriod(L), wr = 2 * Math.PI / rollPeriod(B);
    for (let i = 1; i <= n; i++) { // nửa ẩn: ổn định với bước 0,04 s
      const u = i / n, z = a.z + (tg.z - a.z) * u, p = a.p + (tg.p - a.p) * u, r = a.r + (tg.r - a.r) * u;
      this.vz += (wp * wp * (z - this.z) - 2 * ZH * wp * this.vz) * d; this.z += this.vz * d;
      this.vp += (wp * wp * (p - this.p) - 2 * ZP * wp * this.vp) * d; this.p += this.vp * d;
      this.vr += (wr * wr * (r - this.r) - 2 * ZR * wr * this.vr) * d; this.r += this.vr * d;
    }
    const lim = 0.5; this.p = Math.max(-lim, Math.min(lim, this.p)); this.r = Math.max(-0.6, Math.min(0.6, this.r));
    this.q = tg; return this;
  }
}
