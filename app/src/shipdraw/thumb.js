// Ảnh nhỏ 3D của chi tiết thư viện (hiện khi rê chuột ở danh sách): dựng một lần rồi nhớ theo loại + màu tàu. Khung WebGL riêng, bỏ khi đóng hộp thoại.
import * as THREE from 'three';
import { Acc } from './prims.js';
import { FIT_KINDS, fitDefaults, buildFit } from './fittings.js';
import { modelGroup } from './mesh3.js';

const W = 264, H = 190;
export class Thumbs {
  constructor() { this.map = new Map(); this.r = null; }
  get(kind, colors) {
    const K = FIT_KINDS[kind]; if (!K) return ''; const key = kind + '|' + [colors.hull, colors.super, colors.deck].join(); if (this.map.has(key)) return this.map.get(key);
    try { if (!this.r) { this.r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); this.r.setSize(W, H, false); } } catch (e) { return ''; }
    const mk = (c, tag) => new Acc(c, true, tag), A = { hull: mk(colors.hull), super: mk(colors.super), dark: mk(colors.dark), deck: mk(colors.deck), metal: mk(0x3a3f44), white: mk(0xd8dcdf), orange: mk(0xd9762b), yellow: mk(0xd9a62a), red: mk(0x9c3428), blue: mk(0x2c5684), green: mk(0x3c7350), cgrey: mk(0x8b9196), black: mk(0x1d1f21), wood: mk(0x6a3b22), bronze: mk(0xb08a3c), boot: mk(0x7a2b24) }, mv = [], ex = {};
    Object.defineProperty(A, '$hex', { value: (c) => ex[c] || (ex[c] = mk(parseInt(c.slice(1), 16) || 0)) });
    let url = ''; try {
      buildFit(Object.assign(fitDefaults(kind, 60), { id: '_', x: 0, y: 0, z: 0, rot: 0 }), A, mv);
      const items = [...Object.values(A), ...Object.values(ex)].filter((a) => a.idx.length); for (const m of mv) if (m.acc.idx.length) { m.acc.pivot = m.pivot; items.push(m.acc); }
      const g = modelGroup(THREE, { items, dims: { T: 0 } }, {}), sc = new THREE.Scene(); sc.background = new THREE.Color(0x1b2a34); sc.add(g); sc.add(new THREE.HemisphereLight(0xffffff, 0x52606c, 2.1)); const s = new THREE.DirectionalLight(0xffffff, 2.2); s.position.set(0.7, 1.3, -0.5); sc.add(s);
      const bb = new THREE.Box3().setFromObject(g), c = bb.getCenter(new THREE.Vector3()), R = Math.max(0.05, bb.getSize(new THREE.Vector3()).length() / 2), a = (K.wall ? 28 : 48) * Math.PI / 180, e = (K.wall ? 10 : 20) * Math.PI / 180, cam = new THREE.PerspectiveCamera(26, W / H, R * 0.05, R * 60), d = R / Math.sin(13 * Math.PI / 180) * 0.94;
      cam.position.set(c.x + Math.sin(a) * Math.cos(e) * d, c.y + Math.sin(e) * d, c.z - Math.cos(a) * Math.cos(e) * d); cam.lookAt(c); this.r.render(sc, cam); url = this.r.domElement.toDataURL('image/png');
      g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    } catch (err) { console.error(err); }
    this.map.set(key, url); return url;
  }
  dispose() { if (this.r) { this.r.dispose(); this.r.forceContextLoss(); this.r = null; } }
}
