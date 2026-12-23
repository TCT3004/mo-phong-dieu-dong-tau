// Đổi mô hình (tọa độ tàu) sang nhóm three.js của cảnh: X = y (mạn phải), Y = z − T (gốc ở đường nước), Z = −x (mũi về −Z).
// Phép đổi trục này đảo chiều (định thức −1) nên tam giác dựng theo quy ước của model.js ra mặt hướng ra ngoài.
// Mặt mượt: pháp tuyến lấy trung bình các mặt kề nhau gãy dưới «góc gãy» (mặt cong nhìn liền, góc thật vẫn sắc).
import { bakeAOVolume } from './ao.js';

export function toLocal(geom, x, y, z) { return [y, z - geom.dims.T, -x]; }

// tam giác hóa rời (mỗi tam giác 3 đỉnh riêng) + pháp tuyến theo góc gãy; roofCol: tô mặt hướng lên (nóc) bằng màu boong
function creased(it, T, creaseDeg, roofCol, piv) {
  const I = it.idx, P = it.pos, nT = I.length / 3, pos = new Float32Array(nT * 9), nor = new Float32Array(nT * 9), fn = new Float32Array(nT * 3);
  const px = piv ? piv[0] : 0, py = piv ? piv[1] : 0, pz = piv ? piv[2] : 0;
  for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k], o = t * 9 + k * 3; pos[o] = P[v * 3 + 1] - px; pos[o + 1] = P[v * 3 + 2] - T - py; pos[o + 2] = -P[v * 3] - pz; }
  const map = new Map(), key = (o) => Math.round(pos[o] * 500) + ',' + Math.round(pos[o + 1] * 500) + ',' + Math.round(pos[o + 2] * 500);
  for (let t = 0; t < nT; t++) {
    const o = t * 9, ax = pos[o + 3] - pos[o], ay = pos[o + 4] - pos[o + 1], az = pos[o + 5] - pos[o + 2], bx = pos[o + 6] - pos[o], by = pos[o + 7] - pos[o + 1], bz = pos[o + 8] - pos[o + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; fn[t * 3] = nx / l; fn[t * 3 + 1] = ny / l; fn[t * 3 + 2] = nz / l;
    for (let k = 0; k < 3; k++) { const kk = key(o + k * 3); let a = map.get(kk); if (!a) map.set(kk, (a = [])); a.push(t); }
  }
  const cs = Math.cos(creaseDeg * Math.PI / 180);
  for (let t = 0; t < nT; t++) {
    const o = t * 9, f0 = fn[t * 3], f1 = fn[t * 3 + 1], f2 = fn[t * 3 + 2];
    for (let k = 0; k < 3; k++) {
      let sx = 0, sy = 0, sz = 0; for (const u of map.get(key(o + k * 3))) { const g0 = fn[u * 3], g1 = fn[u * 3 + 1], g2 = fn[u * 3 + 2]; if (g0 * f0 + g1 * f1 + g2 * f2 >= cs) { sx += g0; sy += g1; sz += g2; } }
      const l = Math.hypot(sx, sy, sz) || 1; nor[o + k * 3] = sx / l; nor[o + k * 3 + 1] = sy / l; nor[o + k * 3 + 2] = sz / l;
    }
  }
  let col = null;
  // màu theo đỉnh của three.js là màu tuyến tính: đổi từ sRGB
  const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }, hex = (h, a, o) => { a[o] = lin((h >> 16) & 255); a[o + 1] = lin((h >> 8) & 255); a[o + 2] = lin(h & 255); };
  if (it.cols || roofCol !== null) {
    col = new Float32Array(nT * 9);
    for (let t = 0; t < nT; t++) { const roof = roofCol !== null && fn[t * 3 + 1] > 0.9; for (let k = 0; k < 3; k++) hex(roof ? roofCol : it.cols ? it.cols[I[t * 3 + k]] : it.col, col, t * 9 + k * 3); }
  }
  let win = null;
  if (it.win && it.win.some((v) => v)) { win = new Float32Array(nT * 6); for (let t = 0; t < nT; t++) for (let k = 0; k < 3; k++) { const v = I[t * 3 + k], z0 = it.win[v * 2], z1 = it.win[v * 2 + 1]; win[t * 6 + k * 2] = z1 > z0 ? z0 - T - py : 0; win[t * 6 + k * 2 + 1] = z1 > z0 ? z1 - T - py : 0; } }
  return { pos, nor, col, win };
}
// vật liệu sơn tàu (PBR); có dải cửa kính thì shader vẽ kính tối màu có khung dọc
function shipMat(THREE, o) {
  const m = new THREE.MeshStandardMaterial({ color: o.color, vertexColors: o.vc, roughness: o.rough === undefined ? 0.7 : o.rough, metalness: o.metal || 0.04, side: o.side });
  if (!o.win && !o.ao) { m.userData.o = o; return m; }
  m.onBeforeCompile = (s) => {
    let vd = '', vb = '', fd = '';
    if (o.win) { vd += 'attribute vec2 aWin; varying vec2 vWin; varying vec3 vLoc; varying vec3 vONrm;\n'; vb += 'vWin = aWin; vLoc = position; vONrm = normal;\n'; fd += 'varying vec2 vWin; varying vec3 vLoc; varying vec3 vONrm; float gWin = 0.0;\n'; }
    if (o.ao) {
      Object.assign(s.uniforms, { aoTex: { value: o.ao.tex }, aoO: { value: o.ao.o }, aoS: { value: o.ao.s }, aoOff: { value: o.ao.off } });
      vd += 'varying vec3 vAoP; varying vec3 vAoN;\n'; vb += 'vAoP = position; vAoN = normal;\n'; fd += 'uniform highp sampler3D aoTex; uniform vec3 aoO; uniform vec3 aoS; uniform float aoOff; varying vec3 vAoP; varying vec3 vAoN;\n';
    }
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + vd).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + vb);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + fd);
    if (o.win) {
      s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        if (vWin.y > vWin.x && vLoc.y > vWin.x && vLoc.y < vWin.y && abs(vONrm.y) < 0.55) {
          vec2 hn = normalize(vONrm.xz + vec2(1e-5)); float tc = dot(vLoc.xz, vec2(-hn.y, hn.x)); float fr = fract(tc / 1.15); float ed = min(vLoc.y - vWin.x, vWin.y - vLoc.y);
          if (fr > 0.06 && ed > 0.06) { diffuseColor.rgb = vec3(0.03, 0.045, 0.06); gWin = 1.0; } }`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.08, gWin);')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.3, gWin);');
    }
    // bóng góc khuất: lấy mẫu khối ô 3D tại điểm lệch khỏi mặt theo pháp tuyến (mặt sau của tấm hai mặt thì lệch về phía kia)
    if (o.ao) s.fragmentShader = s.fragmentShader.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 an = normalize(vAoN) * (gl_FrontFacing ? 1.0 : -1.0); float aoV = pow(texture(aoTex, (vAoP + an * aoOff - aoO) / aoS).r, 1.6);
        reflectedLight.indirectDiffuse *= aoV; reflectedLight.indirectSpecular *= aoV; reflectedLight.directDiffuse *= mix(1.0, aoV, 0.6); reflectedLight.directSpecular *= mix(1.0, aoV, 0.6); }`);
  };
  m.customProgramCacheKey = () => 'ship' + (o.win ? 'w' : '') + (o.ao ? 'a' : '');
  m.userData.o = o; return m;
}
// khối bóng góc khuất → texture 3D (một kênh, nội suy tuyến tính)
export function aoTexture(THREE, v) {
  const t = new THREE.Data3DTexture(v.data, v.nx, v.ny, v.nz); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true;
  return { tex: t, o: new THREE.Vector3(v.o[0], v.o[1], v.o[2]), s: new THREE.Vector3(v.s[0], v.s[1], v.s[2]), off: v.off };
}
// chữ số hiệu mạn (canvas) — chỉ có trong trình duyệt
function decalTex(THREE, d, dark) {
  if (typeof document === 'undefined') return null;
  const H = 256, W = Math.max(256, Math.round(H * d.w / d.h)), c = document.createElement('canvas'); c.width = Math.min(2048, W); c.height = H; const g = c.getContext('2d');
  g.font = `bold ${Math.round(H * (d.plain ? 0.74 : 0.86))}px "Arial Narrow", "Roboto Condensed", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(d.text).width, k = Math.min(1, c.width * 0.94 / Math.max(1, tw)); g.setTransform(k, 0, 0, 1, c.width / 2 * (1 - k), 0);
  g.lineJoin = 'round'; g.lineWidth = H * 0.06; g.strokeStyle = dark ? 'rgba(230,234,236,.9)' : 'rgba(20,24,28,.85)'; if (!d.plain) g.strokeText(d.text, c.width / 2, H * 0.53); g.fillStyle = d.col || (dark ? '#15191c' : '#f4f6f7'); g.fillText(d.text, c.width / 2, H * 0.53);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// một bộ gom đỉnh (tọa độ tàu) → mesh có gốc tại pivot (tọa độ tàu); T: mớn nước (dùng cho quả neo mặc định của cảnh)
export function accMesh(THREE, acc, pivot, T) {
  const piv = [pivot[1], pivot[2] - T, -pivot[0]], r = creased(acc, T, 34, null, piv), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(r.nor, 3));
  const m = new THREE.Mesh(geo, shipMat(THREE, { color: acc.col, vc: false, side: THREE.DoubleSide, rough: 0.45, metal: 0.5 })); m.position.set(piv[0], piv[1], piv[2]); return m;
}
// opt.inside: cảnh chính — khối (thượng tầng, buồng lái…) chỉ vẽ mặt ngoài để camera đứng trong buồng lái nhìn xuyên ra như qua kính
// opt.shadows: đổ bóng và nhận bóng
export function modelGroup(THREE, geom, opt = {}) {
  const g = new THREE.Group(), T = geom.dims.T, roof = geom.roofDeck !== false && geom.colors ? geom.colors.deck : null;
  g.userData.spin = []; g.userData.anchors = []; g.userData.steer = [];
  const built = geom.items.map((it) => { const piv = it.pivot ? [it.pivot[1], it.pivot[2] - T, -it.pivot[0]] : null; return { it, piv, r: creased(it, T, it.crease || (it.tag === 'hullside' ? 42 : 34), it.tag === 'roof' ? roof : null, piv) }; });
  for (const { it, piv, r } of built) {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(r.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(r.nor, 3));
    if (r.col) geo.setAttribute('color', new THREE.BufferAttribute(r.col, 3)); if (r.win) geo.setAttribute('aWin', new THREE.BufferAttribute(r.win, 2));
    const metal = it.col === 0x3a3f44, mesh = new THREE.Mesh(geo, shipMat(THREE, { color: r.col ? 0xffffff : it.col, vc: !!r.col, side: opt.inside && it.flat ? THREE.FrontSide : THREE.DoubleSide, win: !!r.win, rough: metal ? 0.45 : it.tag === 'deck' ? 0.85 : 0.68, metal: metal ? 0.5 : 0.04 }));
    // vạch sơn nằm sát mặt vỏ: đẩy về phía mắt nhìn để không nhấp nháy
    if (it.tag === 'paint') { mesh.material.polygonOffset = true; mesh.material.polygonOffsetFactor = -3; mesh.material.polygonOffsetUnits = -3; mesh.userData.paint = true; }
    if (piv) { mesh.position.set(piv[0], piv[1], piv[2]); if (it.spin) { mesh.userData.spin = it.spin; g.userData.spin.push(mesh); } if (it.steer) { mesh.userData.steer = true; g.userData.steer.push(mesh); } if (it.anchor) { mesh.userData.anchor = it.anchor; g.userData.anchors.push(mesh); } }
    if (opt.shadows) { mesh.castShadow = true; mesh.receiveShadow = true; }
    g.add(mesh);
  }
  // số hiệu mạn: mảnh dán bám mặt vỏ hai bên mũi
  for (const d of geom.decals || []) {
    const tex = decalTex(THREE, d, geom.hullNoCol === 'k'); if (!tex) continue;
    const n = d.pos.length / 3, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = d.pos[i * 3 + 1]; pos[i * 3 + 1] = d.pos[i * 3 + 2] - T; pos[i * 3 + 2] = -d.pos[i * 3]; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(d.uv, 2)); geo.setIndex(d.idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide, roughness: 0.7, metalness: 0 }));
    m.userData.decal = true; if (opt.shadows) m.receiveShadow = true; g.add(m);
  }
  // bóng góc khuất (opt.ao): khối ô 3D nướng sẵn, shader sơn tàu lấy mẫu
  if (opt.ao) applyAO(THREE, g, geom.dims.L || 50, opt.aoCell ? { cell: opt.aoCell } : {});
  if (opt.merge) mergeMeshes(THREE, g);
  return g;
}
// nướng bóng góc khuất cho một nhóm mô hình đã dựng (mọi mesh làm vật che; mesh sơn tàu không quay thì nhận bóng):
// thay vật liệu bằng bản có lấy mẫu khối ô 3D. Trả thời gian (ms) hoặc -1 nếu không làm được
export function applyAO(THREE, g, L, opt = {}) {
  const t0 = performance.now(), meshes = g.children.filter((m) => m.isMesh && !m.userData.decal && !m.userData.paint);
  const v = bakeAOVolume(meshes.map((m) => ({ pos: m.geometry.attributes.position.array, off: [m.position.x, m.position.y, m.position.z] })), L, opt); if (!v) return -1;
  const aoT = aoTexture(THREE, v); if (g.userData.aoTex) g.userData.aoTex.dispose(); g.userData.aoTex = aoT.tex;
  for (const m of meshes) { const o = m.material.userData.o; if (!o || m.position.lengthSq() > 0) continue; const old = m.material; m.material = shipMat(THREE, Object.assign({}, o, { ao: aoT })); old.dispose(); }
  return performance.now() - t0;
}
// gộp các mesh cùng kiểu sơn (độ nhám, kim loại, mặt vẽ) thành một — ít lệnh vẽ; màu riêng từng mesh chuyển vào màu đỉnh.
// Phần quay (radar), quả neo, số hiệu mạn giữ riêng
export function mergeMeshes(THREE, g) {
  const groups = new Map();
  for (const m of g.children) {
    if (!m.isMesh || m.userData.decal || m.userData.paint || m.userData.spin || m.userData.steer || m.userData.anchor || m.position.lengthSq() > 0 || !m.material.userData.o) continue;
    const o = m.material.userData.o, key = [o.rough, o.metal, o.side, o.ao ? 1 : 0].join('|'); (groups.get(key) || groups.set(key, []).get(key)).push(m);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    let n = 0, win = false; for (const m of list) { n += m.geometry.attributes.position.count; if (m.geometry.attributes.aWin) win = true; }
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), W = win ? new Float32Array(n * 2) : null; let k = 0;
    for (const m of list) {
      const a = m.geometry.attributes, c = a.position.count; P.set(a.position.array, k * 3); N.set(a.normal.array, k * 3);
      if (a.color) C.set(a.color.array, k * 3); else { const col = m.material.color; for (let i = 0; i < c; i++) { C[(k + i) * 3] = col.r; C[(k + i) * 3 + 1] = col.g; C[(k + i) * 3 + 2] = col.b; } }
      if (W && a.aWin) W.set(a.aWin.array, k * 2);
      k += c;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (W) geo.setAttribute('aWin', new THREE.BufferAttribute(W, 2));
    const o0 = list[0].material.userData.o, mesh = new THREE.Mesh(geo, shipMat(THREE, Object.assign({}, o0, { color: 0xffffff, vc: true, win })));
    mesh.castShadow = list[0].castShadow; mesh.receiveShadow = list[0].receiveShadow;
    for (const m of list) { g.remove(m); m.geometry.dispose(); m.material.dispose(); }
    g.add(mesh);
  }
  return g;
}
// cạnh lớn nhất của một chi tiết (chi tiết theo điểm: khoảng giữa các điểm; khối tròn xoay: theo biên dạng)
function fitSpan(f) { let m = Math.max(+f.l || 0, +f.w || 0, +f.h || 0); if (Array.isArray(f.q)) for (const p of f.q) for (const q of f.q) m = Math.max(m, Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])); if (Array.isArray(f.pr)) for (const [r, h] of f.pr) m = Math.max(m, 2 * r, h); return m; }
// mô hình xa (LOD): bỏ lan can và chi tiết thư viện nhỏ (cạnh lớn nhất dưới 2,5 m)
export function farModel(model) { return Object.assign({}, model, { fits: (model.fits || []).filter((f) => fitSpan(f) >= 2.5), opts: Object.assign({}, model.opts, { rails: false, roofRails: false }) }); }
// gộp bản gần / bản xa thành THREE.LOD (renderer tự chọn theo khoảng cách tới camera)
export function lodGroup(THREE, near, far, dist) { const l = new THREE.LOD(); l.addLevel(near, 0); if (far) l.addLevel(far, dist); return l; }
// bầu trời dịu làm nguồn phản chiếu cho sơn tàu (PBR): trời xanh nhạt, chân trời sáng, mặt biển tối
export function skyEnv(THREE, r) {
  const sc = new THREE.Scene(), geo = new THREE.SphereGeometry(10, 32, 16), c = [], P = geo.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 10, t = Math.max(0, y), g = Math.max(0, -y); c.push(0.86 - 0.36 * t - 0.5 * g, 0.9 - 0.24 * t - 0.5 * g, 0.95 - 0.08 * t - 0.5 * g); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); sc.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pm = new THREE.PMREMGenerator(r), tex = pm.fromScene(sc, 0.02).texture; pm.dispose(); geo.dispose(); return tex;
}
