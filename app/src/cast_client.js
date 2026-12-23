// Trang màn hình chiếu (TV / Pad): cùng file HTML với app nhưng chỉ hiện cảnh 3D kín màn hình, nhận số liệu từ laptop (cast.js) rồi tự vẽ.
// Đường nhận: máy chủ nội bộ của bản .exe (`window.__CHIEU`, xem electron/chieu.js) hoặc cửa sổ mở bằng window.open (`#chieu`, khi mở app bằng trình duyệt).
import { A, $, rebuildModel } from './app.js';
import { drawTape, runState, paneCvs } from './ui_run.js';
import { QUALITY } from './view3d.js';
import { openState, openTerr, castWorld, CastBuffer, resWidth } from './cast.js';

export const castRole = () => (window.__CHIEU ? 'net' : location.hash === '#chieu' && window.opener ? 'win' : null);

export function startCastClient({ mkView }) {
  const role = castRole(), buf = new CastBuffer(), cfg = window.__CHIEU || {}, tv = role === 'win' || !!cfg.tv;
  document.body.classList.add('chieu'); document.body.style.zoom = 1; document.title = 'Cảnh 3D — Mô phỏng điều động tàu';
  const id = tv ? 'tv' : (() => { let v = null; try { v = sessionStorage.getItem('chieu_id'); } catch (e) { /* bỏ qua */ } v = v || 'p' + Math.random().toString(36).slice(2, 8); try { sessionStorage.setItem('chieu_id', v); } catch (e) { /* bỏ qua */ } return v; })();
  const msg = document.createElement('div'); msg.id = 'chieuMsg'; document.body.appendChild(msg);
  const say = (t) => { if (msg.textContent !== t) msg.textContent = t; msg.style.display = t ? 'block' : 'none'; };
  say('Đang nối với laptop…');

  // ---------- nhận dữ liệu ----------
  const have = { ship: -1, terr: -1, objs: -1 }, want = {}, org = { terr: null, objs: null }; let W = null, terr = null, ready = false, look = null, quality = null, pr = 1, resK = 'net';
  const base = cfg.base || '/';
  const get = role === 'net' ? (name, v) => fetch(base + 'd/' + name + '?v=' + v).then((r) => { if (!r.ok) throw new Error(r.status); return name === 'terr' ? r.arrayBuffer() : r.text(); })
    : (name, v) => new Promise((ok, no) => { const f = (ev) => { const m = ev.data; if (!m || m.chieu !== 'blob' || m.name !== name) return; removeEventListener('message', f); clearTimeout(t); ok(m.data); }, t = setTimeout(() => { removeEventListener('message', f); no(new Error('chậm')); }, 4000); addEventListener('message', f); window.opener.postMessage({ chieu: 'get', name, v }, '*'); });
  function apply(name, d) {
    if (name === 'ship') {
      const m = JSON.parse(d); for (const k of Object.keys(A.p)) delete A.p[k]; Object.assign(A.p, m.p); rebuildModel();
      if (!A.view || quality !== m.q) { quality = m.q; A.set.quality = m.q; mkView(); setRes(); if (W) feedObjs(); if (terr) feedTerr(); } else A.view.buildShip(A.M);
      anch.list = [];
    } else if (name === 'terr') { terr = openTerr(d); org.terr = terr.o; feedTerr(); } else if (name === 'objs') { const m = JSON.parse(d); W = castWorld(m); W.pmap = m.pmap; org.objs = m.o; feedObjs(); }
  }
  const feedTerr = () => { if (A.view) A.view.buildTerrain(W || { segs: [], objs: { ships: [] } }, terr.raw ? terr.raw.cx : 0, terr.raw ? terr.raw.cy : 0, terr.raw || { n: 0, cx: 0, cy: 0, ax: [], cls: [], dep: [], zz: [], Df: 1 }); };
  const feedObjs = () => { if (!A.view || !W) return; A.view.buildObjects(W); A.view.setMoored(W.objs.ships, W.pmap); };
  const busy = {};
  function need(v) { // gói nặng nào ở laptop đã đổi thì lấy bản mới (tàu trước, rồi cầu bến, địa hình)
    for (const k of ['ship', 'objs', 'terr']) { want[k] = v[k]; if (v[k] && v[k] !== have[k] && !busy[k]) { if (k !== 'ship' && have.ship < 0) continue; busy[k] = 1; const q = v[k]; get(k, q).then((d) => { apply(k, d); have[k] = q; }).catch(() => {}).finally(() => { setTimeout(() => { busy[k] = 0; if (want[k] !== have[k]) need(want); }, have[k] === q ? 0 : 400); }); } }
  }
  function onState(raw) {
    const m = openState(typeof raw === 'string' ? JSON.parse(raw) : raw), now = performance.now(); buf.push(m, now); need(m.v);
    const d = m.d[id] || (tv ? null : m.d.pad) || {}; if (d.v && d.v !== runState.view) { runState.view = d.v; if (A.view) Object.assign(A.view.look, { yaw: 0, pitch: 0, fov: 55, dist: 1 }); look = null; }
    const lk = (d.y || 0) + '|' + (d.p || 0) + '|' + (d.z || 1); if (lk !== look && A.view) { look = lk; A.view.look.yaw = d.y || 0; A.view.look.pitch = d.p || 0; A.view.look.dist = d.z || 1; } // laptop đổi hướng nhìn thì theo; còn lại giữ chỗ người dùng tự kéo trên màn hình này
    if (d.r && d.r !== resK) { resK = d.r; setRes(); }
  }
  if (role === 'net') {
    let es = null; const open = () => { if (es) es.close(); es = new EventSource(base + 'sse?id=' + id); es.onmessage = (ev) => onState(ev.data); es.onerror = () => { if (es.readyState === 2) { es = null; setTimeout(open, 1500); } }; }; open();
  } else { addEventListener('message', (ev) => { const m = ev.data; if (m && m.chieu === 's') onState(m.d); }); window.opener.postMessage({ chieu: 'hello', id }, '*'); }

  // ---------- vẽ ----------
  function setRes() { // độ nét: bề rộng hình theo điểm ảnh, tối đa bằng màn hình thật
    if (!A.view) return; const dpr = devicePixelRatio || 1, full = Math.max(1, tv ? innerWidth * dpr : Math.max(screen.width, screen.height) * dpr), wide = innerWidth >= innerHeight ? innerWidth : innerHeight; pr = Math.min(resWidth(resK), full) / Math.max(1, wide);
    A.view.q = { ...(QUALITY[A.view.qn] || QUALITY.high), pr };
  }
  addEventListener('resize', setRes);
  const anch = { list: [] }; // giữ nguyên đối tượng neo giữa các gói để View3D không ghép lại quả neo
  function anchors(q) { if (anch.list.length !== q.length || anch.list.some((a, i) => a.id !== q[i].id)) anch.list = q.map((a) => ({ ...a })); else q.forEach((a, i) => Object.assign(anch.list[i], a)); return anch.list; }
  let frames = 0, t0 = performance.now(), hold = 0, tapeT = 0;
  function loop(now) {
    requestAnimationFrame(loop); now = performance.now();
    const m = buf.sample(now), old = buf.last === null || now - buf.last > 2500;
    if (!m || !A.view || have.ship < 0) { if (buf.last !== null && old) say('Mất kết nối với laptop — đang nối lại…'); return; }
    // vừa dời gốc / bài mới: chờ địa hình, cầu bến theo gốc mới rồi mới vẽ tiếp (giữ hình cũ, tối đa 1,5 giây)
    if ((org.terr !== null && org.terr !== m.o) || (org.objs !== null && org.objs !== m.o)) { if (!hold) hold = now; if (now - hold < 1500 && ready) return; } else hold = 0;
    ready = true; say(old ? 'Mất kết nối với laptop — đang nối lại…' : '');
    const V = A.view, view = runState.view; $('#band').classList.toggle('br', view === 'bridge');
    V.setSegs(m.segs); V.setTraffic(m.tr); V.update(m.st, view, m.e); V.anchors3D(anchors(m.an), m.h); V.render(view === 'bridge' ? paneCvs() : null);
    if (now - tapeT > 100) { tapeT = now; const hd = (((m.st.psi * 180 / Math.PI) % 360) + 360) % 360; $('#hdgBig').textContent = (hd >= 359.95 ? 0 : hd).toFixed(1).padStart(5, '0') + '°'; const night = m.e.sunEl < 4; $('#band').classList.toggle('night', night); drawTape(hd, null, night); const bn = $('#banner'); bn.style.display = m.bn ? 'block' : 'none'; bn.className = 'note bad'; bn.textContent = m.bn; }
    frames++;
    if (now - t0 > 2000) { const s = { id, tv, fps: Math.round(frames * 1000 / (now - t0)), w: V.canvas.width, h: V.canvas.height }; frames = 0; t0 = now; if (role === 'net') fetch(base + 'hi', { method: 'POST', body: JSON.stringify(s) }).catch(() => {}); else if (window.opener) window.opener.postMessage({ chieu: 'hi', s }, '*'); }
  }
  requestAnimationFrame(loop);
  window.__cast = { buf, have, org, get pr() { return pr; } };

  // Pad: chạm một lần để phóng toàn màn hình; giữ màn hình sáng (trình duyệt cho thì dùng wakeLock, không thì phát một đoạn hình câm ẩn)
  if (!tv) {
    const tip = document.createElement('button'); tip.id = 'chieuTap'; tip.type = 'button'; tip.textContent = 'Chạm vào đây để phóng toàn màn hình'; document.body.appendChild(tip);
    const awake = () => { if (navigator.wakeLock) { navigator.wakeLock.request('screen').catch(() => {}); return; } try { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); setInterval(() => { g.fillStyle = '#' + Math.random().toString(16).slice(2, 8).padEnd(6, '0'); g.fillRect(0, 0, 16, 16); }, 1000); const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;opacity:.02;pointer-events:none'; v.srcObject = c.captureStream(2); document.body.appendChild(v); v.play().catch(() => {}); } catch (e) { /* bỏ qua */ } };
    tip.onclick = () => { tip.style.display = 'none'; awake(); const f = document.documentElement; if (f.requestFullscreen) f.requestFullscreen().catch(() => {}); };
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) tip.style.display = 'block'; });
  }
}
