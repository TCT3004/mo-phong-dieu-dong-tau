// Sóng đánh lên tàu mình (three.js, chỉ để nhìn): bụi nước tung hai bên mũi khi mũi chúi xuống, nước tràn mặt boong (deckflow.js)
// rồi đổ ra mạn, sóng rất to thì nước tạt lên kính buồng lái, chảy xuống và khô sau vài giây.
import { DeckFlow } from './deckflow.js';

const NP = { low: 260, mid: 520, high: 900, max: 1300 };
const NOISE = `float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float ns(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hs(i),hs(i+vec2(1.0,0.0)),f.x),mix(hs(i+vec2(0.0,1.0)),hs(i+vec2(1.0,1.0)),f.x),f.y); }
  float fb(vec2 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*ns(p); p*=2.03; a*=0.5; } return s; }`;

export class DeckWater {
  constructor(THREE, scene, q) {
    this.T3 = THREE; this.scene = scene; this.flow = null; this.glass = 0; this.hits = []; this.tm = null; this.sheet = null;
    const N = this.N = NP[q] || NP.high; this.P = Array.from({ length: N }, () => ({ a: 0, l: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1, k: 0 })); this.next = 0; this.live = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); g.setDrawRange(0, 0);
    this.sU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uH: { value: 800 }, uL: { value: 1 } }]);
    this.spray = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.sU, fog: true, transparent: true, depthWrite: false,
      vertexShader: `#include <common>\n#include <fog_pars_vertex>\nattribute vec3 aD; uniform float uH; varying vec2 vD;
      void main(){ vec4 mvPosition=viewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition; vD=vec2(aD.y,aD.z); gl_PointSize=min(220.0,aD.x*projectionMatrix[1][1]*uH*0.5/max(0.3,-mvPosition.z));\n#include <fog_vertex>\n}`,
      fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform float uL; varying vec2 vD; ${NOISE}
      void main(){ vec2 c=gl_PointCoord*2.0-1.0; float r=length(c), n=fb(c*2.6+vD.y*37.0); float a=vD.x*smoothstep(1.0,0.15,r+0.75*(n-0.45)); if(a<0.01) discard;
        gl_FragColor=vec4(vec3(0.9,0.94,0.96)*uL,a);\n#include <fog_fragment>\n}` })); // hạt là cụm bọt lởm chởm, không phải chấm tròn
    this.spray.frustumCulled = false; this.spray.renderOrder = 4; scene.add(this.spray);
    this.mkGlass();
  }
  // tàu mới: dims { L, B, xa, xf }, top(x), hb(x) như deckflow; eye: { x, z } mắt người trong buồng lái (z so với mặt nước)
  setShip(shipG, dims, top, hb, eye) {
    const THREE = this.T3; if (this.sheet) { if (this.sheet.parent) this.sheet.parent.remove(this.sheet); this.sheet.geometry.dispose(); this.sheet.material.dispose(); }
    this.dims = dims; this.top = top; this.hb = hb; this.eye = eye; this.glass = 0; this.hits = []; this.tm = null; for (const p of this.P) p.a = 0;
    this.flow = new DeckFlow(dims, top, hb, heightMap(THREE, shipG, dims, top)); const { NX, NY } = this.flow, C = this.C = NY + 4, n = NX * C, idx = [];
    for (let i = 0; i + 1 < NX; i++) for (let c = 0; c + 1 < C; c++) { const a = i * C + c, b = a + C; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(idx);
    this.dU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uT: { value: 0 }, uL: { value: 1 }, uSky: { value: new THREE.Color(0x9db8cc) } }]);
    this.sheet = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.dU, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4,
      vertexShader: `#include <common>\n#include <fog_pars_vertex>\nattribute vec3 aD; varying vec3 vD; varying vec3 vP;
      void main(){ vD=aD; vP=position; vec4 mvPosition=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `#include <common>\n#include <fog_pars_fragment>\nuniform float uT; uniform float uL; uniform vec3 uSky; varying vec3 vD; varying vec3 vP; ${NOISE}
      void main(){ float h=vD.x, fo=vD.y, cu=vD.z; vec2 p=vec2(vP.x,vP.z); float n1=fb(p*0.9+vec2(uT*0.15,-uT*0.9)), n2=fb(p*2.6+vec2(-uT*0.2,-uT*1.7));
        float w=smoothstep(0.32,0.72,n1*0.55+n2*0.45+fo*0.35-0.12); vec3 c=mix(mix(vec3(0.05,0.17,0.21),uSky,0.28)*(0.35+0.65*uL),vec3(0.9,0.95,0.96)*uL,w*(0.35+0.65*fo));
        float a=smoothstep(0.003,0.09,h)*(0.42+0.5*max(fo*w,smoothstep(0.1,0.7,h)));
        if(cu>0.001){ float z=vP.z+0.25*ns(vec2(vP.z*0.8,vP.y*0.9+uT)), s=0.6*ns(vec2(z*6.5,vP.y*0.35+uT*2.6))+0.4*ns(vec2(z*17.0,vP.y*0.8+uT*4.1)); a=smoothstep(0.02,0.6,h)*(1.0-cu)*(0.18+0.62*smoothstep(0.28,0.8,s)); c=vec3(0.9,0.95,0.96)*uL; } // màn nước đổ qua mép mạn
        if(a<0.01) discard; gl_FragColor=vec4(c,a);\n#include <fog_fragment>\n}` }));
    this.sheet.frustumCulled = false; this.sheet.renderOrder = 3; this.sheet.visible = false; shipG.add(this.sheet);
    this.sea = new Float32Array(NX * 2);
    // chỗ tung bụi nước: hai bên mũi dày hơn, dọc mạn thưa
    this.em = []; for (const k of [0.995, 0.97, 0.93, 0.88, 0.82, 0.74, 0.62, 0.48, 0.34, 0.2]) for (const s of [-1, 1]) this.em.push({ x: dims.xa + (dims.xf - dims.xa) * k, s, k, gap: null, ac: 0 });
  }
  // tm: đồng hồ chuyển động (s); wave(x, z): mặt biển lúc này; o: { spd (m/s), wx, wz (gió m/s, trục three.js), light, sky, vh (điểm ảnh) }
  update(tm, shipG, wave, o) {
    if (!this.flow) return; const dt = this.tm === null ? 0 : tm - this.tm; this.tm = tm; const F = this.flow;
    if (dt < 0 || dt > 2) { F.clear(); this.hits = []; this.glass = 0; for (const p of this.P) p.a = 0; for (const e of this.em) e.gap = null; }
    const E = shipG.matrixWorld.elements, Y = (x, y, z) => E[1] * y + E[5] * z - E[9] * x + E[13], X = (x, y, z) => E[0] * y + E[4] * z - E[8] * x + E[12], Zz = (x, y, z) => E[2] * y + E[6] * z - E[10] * x + E[14];
    this.sU.uL.value = this.dU.uL.value = 0.22 + 0.78 * o.light; this.sU.uH.value = o.vh || 800; this.dU.uT.value = tm % 1000; if (o.sky) this.dU.uSky.value.copy(o.sky);
    if (dt > 0 && dt <= 2) {
      const spd = Math.max(0, o.spd || 0), sL = this.dims.xf - this.dims.xa;
      // mặt biển sát hai mạn; mũi đang chúi thì nước dồn cao thêm trước mũi
      const vb = Math.max(0, this.vBow || 0), pile = Math.min(3.2, 0.5 * vb + Math.min(0.9, spd * spd / 45));
      for (let i = 0; i < F.NX; i++) { const x = F.xs[i], k = Math.max(0, (x - this.dims.xa) / sL - 0.72) / 0.28; for (const s of [0, 1]) { const y = s ? F.hb[i] : -F.hb[i], z = F.edge[i]; this.sea[i * 2 + s] = wave(X(x, y, z), Zz(x, y, z)) + pile * k * k; } }
      const wet = F.step(dt, Y, this.sea, Math.min(5, 1.5 + spd * 0.45)); this.drawSheet(wet);
      this.emit(dt, X, Y, Zz, E, wave, spd, sL);
      this.move(dt, wave, o, E);
      for (const q of this.hits) if (tm >= q.t && !q.d) { q.d = 1; this.glass = Math.min(1, this.glass + q.a); } this.hits = this.hits.filter((q) => !q.d);
      this.glass *= Math.exp(-dt / 2.4); if (this.glass < 0.015) this.glass = 0; this.gT = (this.gT || 0) + dt;
    }
  }
  emit(dt, X, Y, Zz, E, wave, spd, sL) {
    let vBow = 0, jet = 0; const fx = -E[8], fz = -E[10], sx = E[0], sz = E[2]; // hướng mũi, hướng mạn phải (three.js)
    for (const e of this.em) {
      const y = e.s * Math.max(0.1, this.hb(e.x)), z = this.top(e.x), px = X(e.x, y, z), py = Y(e.x, y, z), pz = Zz(e.x, y, z), sea = wave(px, pz), gap = py - sea, vr = e.gap === null ? 0 : (e.gap - gap) / dt; e.gap = gap;
      const bow = e.k > 0.7 ? (e.k - 0.7) / 0.3 : 0; if (e.k > 0.85) vBow = Math.max(vBow, vr);
      const fb = Math.max(0.8, z), s = vr * (0.55 + 0.45 * bow) + spd * 0.17 * bow - 1.15; if (s <= 0 || gap > fb * 0.78 || gap < -2.2) { e.ac = 0; continue; }
      const up = Math.min(12, 1.6 + s * 1.6); if (bow > 0.3) jet = Math.max(jet, z + up * up / (2 * 9.81) * 1.05);
      e.ac += dt * Math.min(110, 12 + s * 22) * (this.N / 900) * (0.4 + 0.6 * bow); const n = Math.min(12, Math.floor(e.ac)); e.ac -= n;
      for (let i = 0; i < n; i++) {
        const p = this.P[this.next]; this.next = (this.next + 1) % this.N; const r = Math.random(), r2 = Math.random(), q = Math.random(), over = s > 1.2 && Math.random() < 0.38, out = (0.7 + s * 0.42) * (0.5 + r) * (0.5 + 0.7 * bow) * (over ? -0.55 : 1), // một phần vỡ qua mép, rơi xuống boong
           ax = (q - 0.5) * sL * 0.05;
        p.x = px + fx * ax + sx * e.s * 0.2; p.z = pz + fz * ax + sz * e.s * 0.2; p.y = over ? py + 0.2 : sea + Math.max(0, gap) * 0.55 * r2 + 0.1;
        p.vx = fx * spd * 0.62 + sx * e.s * out + (r - 0.5) * 1.2; p.vz = fz * spd * 0.62 + sz * e.s * out + (r2 - 0.5) * 1.2; p.vy = up * (over ? 0.35 + 0.4 * q : 0.45 + 0.6 * q);
        p.l = p.a = 0.7 + r2 * 0.9 + s * 0.05; p.s = (0.3 + 0.95 * r * r) * (0.85 + Math.min(1.6, s * 0.2)); p.k = r;
      }
    }
    this.vBow = vBow;
    // bụi nước cao gần tới cửa kính thì vài giây sau tạt vào kính
    const ez = this.eye.z, a = Math.max(0, Math.min(1, (jet - ez * 0.85) / (ez * 0.7))); this.jet = jet;
    if (a > 0.03) { const t = this.tm + Math.max(0.3, (this.dims.xf - this.eye.x) / (7 + spd)), l = this.hits[this.hits.length - 1]; if (l && t - l.t < 1.2) l.a = Math.max(l.a, a); else this.hits.push({ t, a }); }
  }
  move(dt, wave, o, E) {
    const G = this.spray.geometry, P = G.attributes.position, D = G.attributes.aD, dr = Math.exp(-0.75 * dt); let n = 0;
    for (const p of this.P) {
      if (p.a <= 0) continue; p.a -= dt; if (p.a <= 0) continue;
      p.vx = (o.wx || 0) * 0.55 * (1 - dr) + p.vx * dr; p.vz = (o.wz || 0) * 0.55 * (1 - dr) + p.vz * dr; p.vy -= 9.81 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.vy < 0 && (p.y < wave(p.x, p.z) || this.land(p, E))) { p.a = 0; continue; }
      const u = 1 - p.a / p.l; P.setXYZ(n, p.x, p.y, p.z); D.setXYZ(n, p.s * (0.7 + 1.9 * u), 0.62 * Math.min(1, u * 9) * (1 - u) ** 0.8, p.k); n++;
    }
    this.live = n; G.setDrawRange(0, n); if (n) { P.needsUpdate = true; D.needsUpdate = true; }
  }
  // hạt nước rơi xuống boong: thành nước chảy trên boong
  land(p, E) {
    const F = this.flow, dx = p.x - E[12], dy = p.y - E[13], dz = p.z - E[14], y = E[0] * dx + E[1] * dy + E[2] * dz, z = E[4] * dx + E[5] * dy + E[6] * dz, x = -(E[8] * dx + E[9] * dy + E[10] * dz);
    const i = Math.floor((x - this.dims.xa) / F.dx); if (i < 0 || i >= F.NX || Math.abs(y) > F.hb[i]) return false;
    const k = i * F.NY + Math.max(0, Math.min(F.NY - 1, Math.floor((y + F.hb[i]) / F.dy[i]))); if (z > F.Z[k] + F.h[k]) return false; if (z < F.edge[i] - 1.5) return false;
    F.h[k] = Math.min(2.5, F.h[k] + 0.05 * p.s); F.f[k] = 1; F.vol += 0.05; return true;
  }
  drawSheet(wet) {
    this.sheet.visible = wet && this.flow.vol > 0; if (!this.sheet.visible) return;
    const { NX, NY, h, f, Z, xs, hb, out, edge } = this.flow, C = this.C, P = this.sheet.geometry.attributes.position, D = this.sheet.geometry.attributes.aD;
    for (let i = 0; i < NX; i++) {
      for (let c = 0; c < C; c++) {
        const j = Math.max(0, Math.min(NY - 1, c - 2)), k = i * NY + j, side = c < 2 ? -1 : c >= NY + 2 ? 1 : 0, cu = c === 0 || c === C - 1; let z = Z[k] + h[k], hh = h[k];
        if (hh < 0.004) { // ô khô: lấy mặt nước ô ướt kề bên để mép nước không dựng thành vách
          let m = null; for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NY) continue; const q = a * NY + b; if (h[q] >= 0.004) { const w = Z[q] + h[q]; if (m === null || w < m) m = w; } }
          if (m !== null) z = Math.min(z, m); hh = 0;
        }
        const y = side ? side * (hb[i] + (cu ? 0.22 : 0.02)) : this.flow.y(i, j); if (side) { hh = out[i * 2 + (side > 0 ? 1 : 0)] > 0.01 || h[k] > 0.004 ? hh : 0; z = Math.min(z, edge[i] + h[k]); }
        const o = out[i * 2 + (side > 0 ? 1 : 0)], v = i * C + c; if (cu) { z = edge[i] - Math.min(edge[i] * 0.95, 0.8 + o * 3); hh = o * 2; }
        P.setXYZ(v, y, z + 0.03, -xs[i]); D.setXYZ(v, hh, f[k], cu ? 1 : 0);
      }
    }
    P.needsUpdate = true; D.needsUpdate = true;
  }
  // kính buồng lái ướt: chụp hình vừa vẽ rồi bẻ cong theo màng nước, vệt chảy và giọt
  mkGlass() {
    const THREE = this.T3; this.gScene = new THREE.Scene(); this.gCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.gTex = [];
    this.gU = { tS: { value: null }, uR: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uG: { value: 0 }, uK: { value: 0 }, uL: { value: 1 } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.gU, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: `uniform sampler2D tS; uniform vec2 uR; uniform float uT; uniform float uG; uniform float uK; uniform float uL; varying vec2 vU; ${NOISE}
      // độ dày nước trên kính: màng nước lúc mới tạt, vệt chảy, giọt đọng
      float film(vec2 p){ float g=uG, s=0.0;
        float sh=smoothstep(0.35,0.95,g); s+=sh*0.9*fb(vec2(p.x*7.0,p.y*2.2+uT*1.7)+fb(p*4.0+vec2(0.0,uT))*0.8);
        for(int l=0;l<2;l++){ float n=l==0?16.0:27.0; float x=p.x*n+float(l)*3.7, c=floor(x), r=hs(vec2(c,uK+float(l)*9.0)); if(r>g*1.5) continue;
          float wob=(ns(vec2(c*7.0,p.y*5.0))-0.5)*0.5, sp=0.25+0.55*hs(vec2(c,3.0)), hd=1.15-fract(uT*sp*0.5+r*7.0)*1.4, d=abs(fract(x)-0.5-wob*0.6);
          float tr=smoothstep(0.17,0.03,d)*step(hd,p.y)*exp(-(p.y-hd)*2.6)*0.55, he=smoothstep(0.32,0.0,length(vec2(fract(x)-0.5-wob*0.6,(p.y-hd)*n*0.55)))*1.0; s=max(s,(tr+he)*smoothstep(0.0,0.18,g)); }
        for(int l=0;l<2;l++){ float n=l==0?15.0:31.0; vec2 q=p*n+vec2(float(l)*5.3,uK); q.x+=0.5*mod(floor(q.y),2.0); vec2 id=floor(q), o=vec2(hs(id+uK),hs(id+uK+17.0))-0.5; float b=hs(id+uK*2.0+5.0+float(l)), m=(l==0?0.55:0.8)*g-b; if(m<=0.0) continue;
          float rad=0.07+0.17*hs(id+31.0); vec2 dl=fract(q)-0.5-o*(0.9-2.0*rad); dl.y*=0.85+0.3*hs(id+3.0); dl+=(ns(q*4.0)-0.5)*0.1; s=max(s,smoothstep(rad,rad*0.3,length(dl))*(l==0?1.0:0.7)*smoothstep(0.0,0.1,m)); }
        return s; }
      void main(){ vec2 p=vec2(vU.x*uR.x/uR.y,vU.y); float e=2.2/uR.y, h=film(p); vec2 n=vec2(film(p+vec2(e,0.0))-h,film(p+vec2(0.0,e))-h)/e;
        if(h<0.01&&dot(n,n)<0.0001) discard; vec2 d=clamp(n*0.0016,-0.05,0.05)*vec2(uR.y/uR.x,1.0); vec3 c=texture2D(tS,clamp(vU-d,0.002,0.998)).rgb;
        float w=clamp(h,0.0,1.0), sp=clamp(dot(normalize(vec3(-n*0.05,1.0)),normalize(vec3(-0.35,0.75,0.55))),0.0,1.0);
        c=mix(c,vec3(0.86,0.92,0.95)*uL,0.13*w*smoothstep(0.4,1.0,uG)+0.05*w); c+=pow(sp,24.0)*0.28*w*uL; gl_FragColor=vec4(c,1.0); }` }));
    m.frustumCulled = false; this.gScene.add(m);
  }
  // vẽ nước lên ô kính vừa dựng: x, w, h theo điểm ảnh thật của canvas; k: số ô (mỗi ô một kiểu vệt)
  drawGlass(r, x, w, h, k) {
    if (!(this.glass > 0) || w < 4 || h < 4) return; const THREE = this.T3; x = Math.round(x); w = Math.floor(w); h = Math.floor(h);
    let t = this.gTex[k]; if (!t || t.image.width !== w || t.image.height !== h) { if (t) t.dispose(); t = this.gTex[k] = new THREE.FramebufferTexture(w, h); t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; }
    r.copyFramebufferToTexture(t, new THREE.Vector2(x, 0)); const U = this.gU; U.tS.value = t; U.uR.value.set(w, h); U.uT.value = (this.gT || 0) % 500; U.uG.value = Math.min(1, this.glass); U.uK.value = k * 11 + 1; U.uL.value = this.sU.uL.value;
    const ac = r.autoClear; r.autoClear = false; r.render(this.gScene, this.gCam); r.autoClear = ac;
  }
}

// độ cao mặt đứng được trên tàu theo ô lưới ~0,4 m, lấy từ chính lưới 3D: mặt trên cùng trong 9 m trên mặt boong
// (cao hơn là buồm, cần, cột — bỏ qua); chỗ có nhà thì cao như nóc nên nước phải đi vòng. Trả hàm zAt(x, y, bề rộng)
export function heightMap(THREE, shipG, dims, top) {
  const { xa, xf, B } = dims, c = Math.max(0.3, Math.min(0.6, (xf - xa) / 160)), NX = Math.ceil((xf - xa) / c), NY = Math.ceil(B / c), Hm = new Float32Array(NX * NY).fill(-1e3), tp = new Float32Array(NX);
  for (let i = 0; i < NX; i++) tp[i] = top(xa + (i + 0.5) * c);
  shipG.updateMatrixWorld(true); const inv = shipG.matrixWorld.clone().invert(), M = new THREE.Matrix4(), V = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  shipG.traverse((o) => {
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || o.userData.decal) return; const P = o.geometry.attributes.position, I = o.geometry.index, n = (I ? I.count : P.count) / 3; M.multiplyMatrices(inv, o.matrixWorld);
    for (let t = 0; t < n; t++) {
      for (let q = 0; q < 3; q++) V[q].fromBufferAttribute(P, I ? I.getX(t * 3 + q) : t * 3 + q).applyMatrix4(M);
      const ax = (-V[0].z - xa) / c - 0.5, bx = (-V[1].z - xa) / c - 0.5, cx = (-V[2].z - xa) / c - 0.5, ay = (V[0].x + B / 2) / c - 0.5, by = (V[1].x + B / 2) / c - 0.5, cy = (V[2].x + B / 2) / c - 0.5, det = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(det) < 1e-6) continue;
      const i0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), i1 = Math.min(NX - 1, Math.floor(Math.max(ax, bx, cx))), j0 = Math.max(0, Math.ceil(Math.min(ay, by, cy))), j1 = Math.min(NY - 1, Math.floor(Math.max(ay, by, cy)));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const u = ((i - ax) * (cy - ay) - (cx - ax) * (j - ay)) / det, v = ((bx - ax) * (j - ay) - (i - ax) * (by - ay)) / det; if (u < -1e-6 || v < -1e-6 || u + v > 1.000001) continue; const z = V[0].y + u * (V[1].y - V[0].y) + v * (V[2].y - V[0].y); if (z < tp[i] + 9 && z > Hm[i * NY + j]) Hm[i * NY + j] = z; }
    }
  });
  return (x, y, w) => { // trung vị quanh điểm: bỏ gai của lan can, dây, cọc
    const i = Math.floor((x - xa) / c), j = Math.floor((y + B / 2) / c), m = Math.max(1, Math.round(w / c / 2)), a = []; for (let p = i - 1; p <= i + 1; p++) for (let q = j - m; q <= j + m; q++) if (p >= 0 && q >= 0 && p < NX && q < NY && Hm[p * NY + q] > -999) a.push(Hm[p * NY + q]);
    if (!a.length) return top(x); a.sort((p, q) => p - q); return Math.max(top(x) - 1.5, a[a.length >> 1]);
  };
}
