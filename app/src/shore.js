// Đảo / bờ là rào chắn cứng (thuần JS): thân tàu chạm đất thì dừng lại ở ngoài, máy / dòng / gió / neo không đẩy vào thêm được,
// lùi máy (hoặc tới, nếu chạm lái) thì ra. Không đụng tới công thức chuyển động và mắc cạn: chỉ chặn vị trí sau mỗi bước.
import { halfB } from './moored.js';

// điểm dò quanh thân (hệ tàu: x về mũi, y sang phải), cách nhau ≤ 4 m để hòn nhỏ không lọt giữa hai điểm
export function hullRing(L, B) {
  const n = Math.max(8, Math.min(60, Math.ceil(L / 4))), P = [], sh = { L, B };
  for (let i = 0; i <= n; i++) { const x = -L / 2 + L * i / n, y = halfB(sh, x); P.push([x, y]); if (y > 0.2) P.push([x, -y]); }
  const m = Math.ceil(B / 4), hb = halfB(sh, -L / 2); for (let i = 1; i < m; i++) P.push([-L / 2, -hb + 2 * hb * i / m]); // mặt lái
  return P;
}
export function landHits(landAt, ring, q) {
  const sn = Math.sin(q.psi), cs = Math.cos(q.psi); let n = 0;
  for (const [bx, by] of ring) if (landAt(q.x + bx * sn + by * cs, q.y + bx * cs - by * sn)) n++;
  return n;
}
// cả thân nằm trên đất (đặt trong đảo)
export const buried = (landAt, ring, q) => landAt(q.x, q.y) && landHits(landAt, ring, q) > ring.length * 0.9;

// p: { x, y, psi } trước bước; S: trạng thái tàu sau bước (sửa tại chỗ); st: { on, t (lần chạm gần nhất), v (m/s lúc chạm) }; t: giờ bài (s)
// → tốc độ chạm (m/s) nếu vừa đâm vào đất ở bước này, không thì 0
export function shoreStep(landAt, ring, p, S, st, t, dt) {
  const n1 = landHits(landAt, ring, S);
  if (!n1) { if (st.on && t - st.t > 4) st.on = false; return 0; }
  const n0 = landHits(landAt, ring, p), ok = (q) => { const n = landHits(landAt, ring, q); return n <= n0 && !(landAt(q.x, q.y) && !landAt(p.x, p.y)); };
  if (n0 && ok(S) && n1 < n0) { st.t = t; return 0; } // đã lấn sẵn (đặt sát bờ, tờ mới nạp): cho đi ra
  const v = Math.hypot(S.x - p.x, S.y - p.y) / dt, first = !st.on; st.t = t;
  const to = (x, y, psi, u, vv, r) => { S.x = x; S.y = y; S.psi = psi; S.u = u; S.v = vv; S.r = r; S.cE = 0; S.cN = 0; };
  if (first) { st.on = true; st.v = v; to(p.x, p.y, p.psi, 0, 0, 0); return Math.max(v, 1e-6); }
  // đang tỳ vào bờ: bỏ dòng chảy, rồi chỉ giữ thành phần nào không đẩy vào đất (tỳ mạn thì trượt chậm dần, quay ra được)
  const sn = Math.sin(p.psi), cs = Math.cos(p.psi), { u, v: w, r } = S;
  const tries = [[u, w, r], [u, 0, r], [u, 0, 0], [0, w, 0], [0, 0, r]];
  for (const [a, b, c] of tries) {
    if (!a && !b && !c) continue; const q = { x: p.x + (a * sn + b * cs) * dt, y: p.y + (a * cs - b * sn) * dt, psi: p.psi + c * dt };
    if (ok(q)) { to(q.x, q.y, q.psi, a * 0.995, b, c * 0.99); return 0; }
  }
  to(p.x, p.y, p.psi, 0, 0, 0); return 0;
}
