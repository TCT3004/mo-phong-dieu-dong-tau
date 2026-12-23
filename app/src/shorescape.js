// Bờ biển trong 3D: mặt đất gồ ghề, vật liệu bờ (vách đá chỗ dốc, chân bờ cát / đá, vệt ướt theo triều, bọt sóng vỗ), đá ven bờ, đường bộ, kè.
// Chỉ là hình ảnh: độ sâu, mắc cạn, rào chắn đảo, radar vẫn theo hải đồ. Mọi thứ đặt theo tọa độ thế giới + băm số nên dựng lại vẫn đúng chỗ; màn hình chiếu dùng cùng mã.
import { h2, vnoise } from './scenery.js';

const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// gồ ghề thêm vào mặt đất (m): d khoảng cách tới nước, h độ cao, st bước lưới tại chỗ (lưới thưa thì chỉ giữ gợn dài)
export function relief(x, y, h, d, st) {
  const a = Math.min(1, d / 45) * Math.min(13, 0.8 + 0.075 * h); let n = (vnoise(x, y, 170, 51) - 0.5) * 0.9; if (st < 34) n += (0.5 - Math.abs(2 * vnoise(x, y, 74, 52) - 1)) * 0.75; if (st < 18) n += (vnoise(x, y, 27, 53) - 0.5) * 0.45;
  return n * a;
}

// T: { xs, ys, n, cls, pos (đỉnh lưới, độ cao ở phần tử thứ hai) } → hàm độ cao mặt địa hình tại (x, y)
export function groundAt(T) {
  const { xs, ys, n, pos, cls } = T, cell = (arr, v) => { let lo = 0, hi = arr.length - 1; if (v < arr[0] || v >= arr[hi]) return -1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (arr[m] <= v) lo = m; else hi = m; } return lo; };
  return (x, y) => { const i = cell(xs, x), j = cell(ys, y); if (i < 0 || j < 0) return null; const a = j * n + i, b = a + 1, c = a + n, d = c + 1, sx = xs[i + 1] - xs[i], sy = ys[j + 1] - ys[j], u = (x - xs[i]) / sx, v = (y - ys[j]) / sy, ha = pos[a * 3 + 1], hb = pos[b * 3 + 1], hc = pos[c * 3 + 1], hd = pos[d * 3 + 1];
    return { a, i, j, st: Math.max(sx, sy), h: u + v <= 1 ? ha + u * (hb - ha) + v * (hc - ha) : hd + (1 - u) * (hc - hd) + (1 - v) * (hb - hd), land: cls[a] === 0 || cls[b] === 0 || cls[c] === 0 || cls[d] === 0, all: !(cls[a] | cls[b] | cls[c] | cls[d]), sl: (Math.max(ha, hb, hc, hd) - Math.min(ha, hb, hc, hd)) / Math.max(sx, sy) }; };
}
// chia đường gấp khúc thành điểm cách đều st (m), có hướng
function resample(L, st) {
  const o = []; let left = 0; for (let i = 1; i < L.length; i++) { const [ax, ay] = L[i - 1], [bx, by] = L[i], n = Math.hypot(bx - ax, by - ay); if (n < 1e-6) continue; let t = left; for (; t < n; t += st) o.push([ax + (bx - ax) * t / n, ay + (by - ay) * t / n]); left = t - n; }
  if (L.length) o.push(L[L.length - 1]); return o;
}
// làm tròn góc (Chaikin 2 lượt): nét rút gọn từ hải đồ gấp khúc
function round2(L) { for (let k = 0; k < 2; k++) { if (L.length < 3) return L; const o = [L[0]]; for (let i = 0; i < L.length - 1; i++) { const [a, b] = [L[i], L[i + 1]]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(L[L.length - 1]); L = o; } return L; }

// Mặt đường: san phẳng mặt đất dọc đường (sửa pos). Đường ven biển nằm thấp (≈ 4,5 m sát mép nước), đất phía biển không cao hơn đường, phía núi là ta-luy; sau kè là bãi cảng phẳng → [{ p: [[x, y, h], …] }] để vẽ dải đường và đặt nhà. R: chỉ làm trong tầm này
export function layRoads(T, roads, R, walls = []) {
  const { xs, ys, n, cls, pos, cx, cy, dist } = T, g = groundAt(T), out = [], best = new Map(), lim = new Map(), each = (i, j, st, r, f) => { const k = Math.ceil(r / st) + 1; for (let b = Math.max(0, j - k); b <= Math.min(n - 1, j + k); b++) for (let a = Math.max(0, i - k); a <= Math.min(n - 1, i + k); a++) if (cls[b * n + a] === 0) f(b * n + a, xs[a], ys[b]); };
  const cap = (o, h) => { const e = lim.get(o); if (e === undefined || h < e) lim.set(o, h); };
  for (const L of walls) for (const [x, y] of resample(L, 15)) { const q = Math.abs(x - cx) < R && Math.abs(y - cy) < R ? g(x, y) : null; if (q) each(q.i, q.j, q.st, 190, (o, vx, vy) => { const d = Math.hypot(vx - x, vy - y); if (d < 190) cap(o, 4.4 + Math.max(0, d - 40) * 0.45 + (Math.max(0, d - 80) / 40) ** 2 * 14); }); }
  for (const L of roads) { const P = resample(round2(L), 9); let run = [];
    const end = () => { if (run.length > 4) { // độ cao dọc đường: trung bình trượt cho dốc đều
        const h = run.map((q) => q[2]), w = 6; for (let i = 0; i < run.length; i++) { let s = 0, c = 0; for (let k = Math.max(0, i - w); k <= Math.min(run.length - 1, i + w); k++) { s += h[k]; c++; } run[i][2] = Math.max(3.9, s / c); } out.push({ p: run }); } run = []; };
    for (const [x, y] of P) { const q = Math.abs(x - cx) < R && Math.abs(y - cy) < R ? g(x, y) : null; if (!q || !q.land) { end(); continue; } const d = dist ? Math.min(dist[q.a], 1e5) : 1e5; run.push([x, y, Math.min(Math.max(3.2, q.h), 4.3 + Math.max(0, d - 15) * 0.09), q.i, q.j, q.st, d]); } end(); }
  for (const r of out) for (const [x, y, h, i, j, st, dw] of r.p) { const r1 = 5 + 1.1 * st, r2 = r1 + 18, rs = Math.min(170, dw * 1.35 + 15);
    each(i, j, st, Math.max(r2, dw < 130 ? Math.max(rs, 180) : 90), (o, vx, vy) => { const d = Math.hypot(vx - x, vy - y); if (d <= r2) { const e = best.get(o); if (!e || d < e[0]) best.set(o, [d, h, r1, r2]); }
      if (dw < 130 && d < rs && dist[o] < dw - 0.5 * st) cap(o, h + 0.2); else if (d < (dw < 130 ? 180 : 90)) cap(o, h + Math.max(0, d - r1) * (dw < 130 ? 0.55 : 0.9) + (Math.max(0, d - 50) / 40) ** 2 * 12); }); } // ta-luy thoải ở chân, dựng dần lên trên cho khớp sườn núi
  for (const [o, h] of lim) if (pos[o * 3 + 1] > h) pos[o * 3 + 1] = h;
  for (const [o, [d, h, r1, r2]] of best) pos[o * 3 + 1] = h - 0.5 + (pos[o * 3 + 1] - h + 0.5) * sstep(r1, r2, d);
  return out;
}

const strip = (THREE, rows, col) => { // rows: [[ [x, y, z] × m ] …] hàng điểm kế nhau → lưới dải
  const m = rows[0].length, p = [], ix = []; rows.forEach((r) => r.forEach((q) => p.push(...q))); for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + 1, c = a + m, d = c + 1; ix.push(a, b, c, b, d, c); }
  return { p, ix, col };
};
function merge(THREE, S, mat) { const n = S.reduce((a, s) => a + s.p.length, 0); if (!n) return null; const p = new Float32Array(n), ix = []; let o = 0; for (const s of S) { p.set(s.p, o); for (const i of s.ix) ix.push(i + o / 3); o += s.p.length; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); const M = new THREE.Mesh(g, mat); M.frustumCulled = false; return M; }

// T như trên + { rk (1 = bờ đá theo hải đồ), D (nửa vùng lưới mịn), segs (mép cầu bến người dùng đặt) }; roads: kết quả layRoads; walls: đường kè
export function buildShore(THREE, T, roads, walls, cap) {
  const G = new THREE.Group(), { cx, cy, D, rk, segs } = T, g = groundAt(T);
  const near = (x, y) => (x - cx) ** 2 + (y - cy) ** 2, offs = (P, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1; return [-dy / m, dx / m]; };
  // đường: mặt nhựa rộng 6,5 m, hai bên lề đất dốc xuống
  const top = [], side = []; for (const { p } of roads) { const A = [], L = [], R = []; p.forEach((q, i) => { const [nx, ny] = offs(p, i), [x, y, h] = q, at = (w, z) => [x + nx * w, z, -(y + ny * w)]; A.push([at(-3.25, h + 0.22), at(3.25, h + 0.22)]); L.push([at(-6.5, h - 1.6), at(-3.25, h + 0.2)]); R.push([at(3.25, h + 0.2), at(6.5, h - 1.6)]); }); top.push(strip(THREE, A)); side.push(strip(THREE, L), strip(THREE, R)); }
  const mk = (c) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide }); for (const m of [merge(THREE, top, mk(0x6b6d6e)), merge(THREE, side, mk(0x8a7f63))]) if (m) G.add(m);
  // kè: tường bê tông mái nghiêng, mặt trên rộng 2,6 m; chỗ người dùng đã đặt cầu bến thì thôi
  const byQuay = (x, y) => { for (const s of segs) { const px = x - s.ax, py = y - s.ay, t = Math.max(0, Math.min(s.len, px * s.tx + py * s.ty)); if (Math.hypot(px - s.tx * t, py - s.ty * t) < 45) return true; } return false; }, W = [];
  for (const L of walls) { let run = []; const end = () => { if (run.length > 1) W.push(strip(THREE, run.map((q, i) => { const [nx, ny] = offs(run, i), at = (w, z) => [q[0] + nx * w, z, -(q[1] + ny * w)]; return [at(-3.4, -4), at(-1.3, 4.3), at(1.3, 4.3), at(3.4, -4)]; }))); run = []; };
    for (const q of resample(L, 12)) { if (Math.abs(q[0] - cx) > D * 1.6 || Math.abs(q[1] - cy) > D * 1.6 || byQuay(q[0], q[1])) end(); else run.push(q); } end(); }
  const w = merge(THREE, W, mk(0x9aa09f)); if (w) G.add(w);
  // đá ven bờ
  const S = 7, Rr = Math.min(950, D), list = []; for (let iy = Math.ceil((cy - Rr) / S); iy * S < cy + Rr; iy++) for (let ix = Math.ceil((cx - Rr) / S); ix * S < cx + Rr; ix++) {
    const r = h2(ix, iy, 61); if (r > 0.72) continue; const x = (ix + h2(ix, iy, 62)) * S, y = (iy + h2(ix, iy, 63)) * S, q = g(x, y); if (!q || q.st > 40) continue; const n = T.n, a = q.a, rock = rk && (rk[a] || rk[a + 1] || rk[a + n] || rk[a + n + 1]);
    if (!(rock ? q.h > -1.6 && q.h < 4.2 : q.land && !q.all && q.h > -1 && q.h < 3.6)) continue; if (r > (rock ? 0.72 : q.sl > 0.5 ? 0.42 : 0.05)) continue; if (segs.length && byQuay(x, y)) continue;
    const z = h2(ix, iy, 64); list.push({ x, y, h: q.h, s: 0.7 + 3 * z * z * z + (rock ? 0.5 : 0), a: h2(ix, iy, 65), b: h2(ix, iy, 66) }); }
  list.sort((p, q) => near(p.x, p.y) - near(q.x, q.y)); const N = Math.min(cap, list.length);
  if (N) { const geo = new THREE.IcosahedronGeometry(0.5, 1), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = 0.78 + 0.45 * h2(Math.round(x * 40), Math.round(y * 40) + 91 * Math.round(z * 40), 67); P.setXYZ(i, x * f, y * f, z * f); } geo.computeVertexNormals();
    const M = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), N), m4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Z = new THREE.Vector3(), C = new THREE.Color();
    for (let i = 0; i < N; i++) { const o = list[i]; V.set(o.x, o.h + o.s * 0.08, -o.y); E.set(o.a * 0.7, o.b * 6.28, o.a * 0.5); Q.setFromEuler(E); Z.set(o.s * (0.9 + 0.7 * o.a), o.s * (0.55 + 0.4 * o.b), o.s * (0.8 + 0.5 * o.b)); M.setMatrixAt(i, m4.compose(V, Q, Z)); const t = 0.3 + 0.2 * o.a; C.setRGB(t * 1.04, t, t * 0.92); M.setColorAt(i, C); } M.frustumCulled = false; G.add(M); }
  G.userData.count = { roads: roads.length, walls: W.length, rocks: N }; return G;
}

// vật liệu mặt đất: màu đỉnh lưới + chi tiết tính trên từng điểm ảnh. U: { tide, t } (uniform dùng chung, cập nhật mỗi khung hình)
export function landMaterial(THREE, U) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTide = U.tide; s.uniforms.uT = U.t;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aRk; varying vec3 vLp; varying vec3 vLn; varying float vRk;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position; vLn = normal; vRk = aRk;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uTide, uT; varying vec3 vLp; varying vec3 vLn; varying float vRk;
      float hA(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float nA(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hA(i), hA(i + vec2(1., 0.)), f.x), mix(hA(i + vec2(0., 1.)), hA(i + vec2(1., 1.)), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 P = vLp.xz; float px = length(fwidth(P)), f1 = 1. - smoothstep(1.5, 9., px), f2 = 1. - smoothstep(5., 40., px);
        float n1 = mix(.5, nA(P / 4.3), f1), n2 = mix(.5, nA(P / 21.), f2), n3 = nA(P / 90.), y = vLp.y, hw = y - uTide, up = normalize(vLn).y;
        vec3 c = diffuseColor.rgb * (.72 + .34 * n2 + .22 * n1); c = mix(c, c * vec3(1.18, 1.04, .72), smoothstep(.55, .85, n3) * .6); // rừng, trảng cỏ khô xen nhau
        float steep = smoothstep(.17, .36, 1. - up + (n2 - .5) * .16 + (n1 - .5) * .08);
        float al = dot(P, normalize(vec2(-vLn.z, vLn.x) + 1e-4)), fl = nA(vec2(al * .16, y * .03 + n2)), bd = nA(vec2(y * .16 + n2 * 1.5, al * .02)); // vân đứng (nước chảy trên vách) nhiều, thớ ngang ít
        vec3 rock = mix(vec3(.30, .305, .29), vec3(.62, .61, .57), clamp(fl * .38 + bd * .2 + n1 * .3 + n2 * .22, 0., 1.)); rock = mix(rock, vec3(.24, .33, .17), smoothstep(.5, .74, n2 * .6 + nA(P / 9. + y * .11) * .45) * .75); // bụi xanh bám kẽ đá
        c = mix(c, rock, steep * step(2.2, y));
        float sh = 1. - smoothstep(3.3, 5.6, y + (n2 - .5) * 2.6 + (n1 - .5) * .8); // chân bờ
        float rk = clamp(max(vRk, steep) + (n2 - .5) * .5, 0., 1.); vec3 sand = mix(vec3(.66, .60, .46), vec3(.54, .50, .39), n2) * (.9 + .2 * n1), foot = mix(sand, rock * vec3(.92, .9, .84), smoothstep(.35, .65, rk));
        c = mix(c, foot, sh);
        c = mix(c, c * vec3(.50, .53, .44), sh * smoothstep(.35, .65, rk) * (1. - smoothstep(1.6, 3.1, y + (n1 - .5) * .7)) * .8); // rêu hà bám dưới mực nước lớn
        c *= mix(1., .62, (1. - smoothstep(.15, .9, hw + (n1 - .5) * .3)) * sh); // còn ướt
        float sw = hw - .34 - .26 * sin(uT * .8 + n3 * 25. + n2 * 5.), fo = (1. - smoothstep(-.05, .22, sw)) * smoothstep(-.9, -.1, hw) * smoothstep(.25, .6, n1 * .7 + n2 * .5);
        c = mix(c, vec3(.92, .95, .96), clamp(fo, 0., 1.) * .85 * f2);
        diffuseColor.rgb = c; }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 P = vLp.xz + vLp.y * vec2(.6, .35); float px = length(fwidth(vLp.xz)), k = (1. - smoothstep(.5, 5., px)) * (.35 + .75 * smoothstep(.12, .35, 1. - normalize(vLn).y));
        if (k > .01) { float a = nA(P / 3.1), gx = nA((P + vec2(.7, 0.)) / 3.1) - a, gz = nA((P + vec2(0., .7)) / 3.1) - a; normal = normalize(normal - (viewMatrix * vec4(gx, 0., gz, 0.)).xyz * k * 1.6); } }`);
  };
  m.customProgramCacheKey = () => 'bo-bien'; return m;
}
