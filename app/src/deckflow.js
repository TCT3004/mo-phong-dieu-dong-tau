// Nước tràn trên boong (thuần JS, chỉ để nhìn): lưới ô dọc thân tàu, mỗi ô giữ độ dày lớp nước.
// Mặt biển cao hơn mép boong thì nước ùa vào, chảy theo độ nghiêng của tàu, vòng qua thượng tầng rồi đổ ra hai mạn / lái.
const G = 9.81;

export class DeckFlow {
  // dims: { xa, xf }; top(x): độ cao mặt boong so với mặt nước tĩnh; hb(x): nửa bề rộng mặt boong; zAt(x, y, bề rộng ô): độ cao chỗ đứng thật (có nhà cửa thì cao hơn)
  constructor(dims, top, hb, zAt) {
    const { xa, xf } = dims, len = xf - xa, NX = this.NX = Math.max(28, Math.min(84, Math.round(len / 0.9))), NY = this.NY = 11; this.dx = len / NX;
    const n = NX * NY; this.h = new Float32Array(n); this.f = new Float32Array(n); this.Z = new Float32Array(n); this.u = new Float32Array(n); this.v = new Float32Array(n); // u: vận tốc qua mặt i→i+1 (về mũi +), v: mặt j→j+1 (sang phải +)
    this.xs = new Float32Array(NX); this.hb = new Float32Array(NX); this.dy = new Float32Array(NX); this.edge = new Float32Array(NX);
    this.out = new Float32Array(NX * 2); // nước đổ qua mép mạn trái / phải (m²/s), để vẽ màn nước
    for (let i = 0; i < NX; i++) {
      const x = xa + (i + 0.5) * this.dx; this.xs[i] = x; this.hb[i] = Math.max(0.12, hb(x)); this.dy[i] = 2 * this.hb[i] / NY; this.edge[i] = top(x);
      for (let j = 0; j < NY; j++) this.Z[i * NY + j] = Math.max(top(x) - 1.5, zAt ? zAt(x, this.y(i, j), this.dy[i]) : top(x));
    }
    this.vol = 0; this.hw = new Float32Array(n); this.zw = new Float32Array(n); this.dh = new Float32Array(n);
  }
  y(i, j) { return -this.hb[i] + (j + 0.5) * this.dy[i]; }
  clear() { this.h.fill(0); this.f.fill(0); this.u.fill(0); this.v.fill(0); this.out.fill(0); this.vol = 0; }
  // Y(x, y, z): độ cao thế giới của điểm hệ tàu; sea: Float32Array(NX × 2) mặt biển sát mạn trái, phải từng hàng; back: vận tốc nước ùa về lái khi vào (m/s)
  step(dt, Y, sea, back = 0) {
    const { NX, NY, h, u, v, f, zw, hw, dh, Z, dx } = this, n = NX * NY; let wet = this.vol > 0;
    // mép boong có chỗ nào sắp ngập không (không thì khỏi tính)
    if (!wet) for (let i = 0; i < NX && !wet; i++) if (sea[i * 2] > Y(this.xs[i], -this.hb[i], this.edge[i]) || sea[i * 2 + 1] > Y(this.xs[i], this.hb[i], this.edge[i])) wet = true;
    if (!wet) { this.out.fill(0); return false; }
    for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) { const k = i * NY + j; zw[k] = Y(this.xs[i], this.y(i, j), Z[k]); }
    const m = Math.min(10, Math.max(1, Math.ceil(dt / 0.03))), d = Math.min(0.04, dt / m), fr = Math.exp(-0.35 * d);
    for (let q = 0; q < m; q++) {
      for (let k = 0; k < n; k++) { hw[k] = zw[k] + h[k]; dh[k] = 0; }
      const lim = (k, a) => Math.min(a, h[k] * 0.22 / d); // không rút quá phần nước đang có trong ô (tối đa bốn mặt)
      for (let i = 0; i < NX; i++) {
        const dy = this.dy[i];
        for (let j = 0; j < NY; j++) {
          const k = i * NY + j;
          if (i + 1 < NX) { const b = k + NY; let w = u[k] * fr + G * (hw[k] - hw[b]) / dx * d; { const n = i + 2 < NX ? u[b] : 0, q = i ? u[k - NY] : 0; if (n < 0) w += -n * (n - u[k]) / dx * d; if (q > 0) w += q * (q - u[k]) / dx * d; } if ((w > 0 && (h[k] < 1e-3 || zw[b] > hw[k])) || (w < 0 && (h[b] < 1e-3 || zw[k] > hw[b]))) w = 0; w = Math.max(-7, Math.min(7, w)); u[k] = w; if (w) { const a = w > 0 ? k : b, g = lim(a, Math.abs(w) * h[a] / dx), wa = this.dy[a === k ? i : i + 1], wb = this.dy[a === k ? i + 1 : i]; dh[a] -= g; dh[a === k ? b : k] += g * wa / wb; } }
          if (j + 1 < NY) { const b = k + 1; let w = v[k] * fr + G * (hw[k] - hw[b]) / dy * d; if ((w > 0 && (h[k] < 1e-3 || zw[b] > hw[k])) || (w < 0 && (h[b] < 1e-3 || zw[k] > hw[b]))) w = 0; w = Math.max(-7, Math.min(7, w)); v[k] = w; if (w) { const a = w > 0 ? k : b, g = lim(a, Math.abs(w) * h[a] / dy); dh[a] -= g; dh[a === k ? b : k] += g; } }
        }
        // hai mép mạn: biển cao hơn thì ùa vào, thấp hơn thì đổ ra
        for (const s of [0, 1]) {
          const k = i * NY + (s ? NY - 1 : 0), e = sea[i * 2 + s], lip = Math.max(zw[k], Y(this.xs[i], s ? this.hb[i] : -this.hb[i], this.edge[i]));
          let o = 0; if (e > lip && e > hw[k]) { const g = 0.55 * Math.sqrt(2 * G * (e - hw[k])) * (e - lip) / dy; dh[k] += Math.min(g, (e - hw[k]) * 0.5 / d); if (back && this.xs[i] > 0 && i) u[k - NY] = Math.min(u[k - NY], -back); f[k] = Math.min(1, f[k] + d * 6); }
          else if (h[k] > 1e-3) { const g = lim(k, (0.26 * Math.sqrt(2 * G * h[k]) + 0.18) * h[k] / dy); dh[k] -= g; o = g * dy; }
          const oi = i * 2 + s; this.out[oi] += (o - this.out[oi]) * Math.min(1, d * 6);
        }
        // boong chìm hẳn dưới mặt biển: phần giữa cũng ngập theo
        const e0 = sea[i * 2], e1 = sea[i * 2 + 1]; for (let j = 0; j < NY; j++) { const k = i * NY + j, e = e0 + (e1 - e0) * (j + 0.5) / NY; if (e > hw[k] + 0.02) { dh[k] += (e - hw[k]) * 4; f[k] = Math.min(1, f[k] + d * 4); } }
      }
      for (let j = 0; j < NY; j++) { const k = j; if (h[k] > 1e-3) { const g = lim(k, (0.26 * Math.sqrt(2 * G * h[k]) + 0.18) * h[k] / dx); dh[k] -= g; } } // đổ ra sau lái
      let vol = 0; for (let k = 0; k < n; k++) {
        h[k] = Math.max(0, Math.min(2.5, h[k] + dh[k] * d)); if (h[k] < 0.05) h[k] = Math.max(0, h[k] - 0.006 * d); // lớp mỏng thoát qua lỗ thoát nước, khô dần
        const sp = Math.min(1, Math.hypot(u[k], v[k]) / 3); f[k] += ((h[k] > 0.004 ? 0.25 + 0.75 * sp : 0) - f[k]) * Math.min(1, d * 1.3); vol += h[k];
      }
      this.vol = vol > 1e-3 ? vol : 0;
    }
    if (!this.vol) this.clear();
    return true;
  }
}
