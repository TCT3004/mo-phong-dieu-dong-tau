// «Chiếu 3D» phía laptop: bảng nối TV (cửa sổ kín màn hình ngoài) / Pad (trang mở bằng trình duyệt, quét mã QR), thanh chọn góc nhìn từng màn hình ở tab 3,
// và gửi số liệu cảnh đi (cast.js). Bản .exe dùng cầu nối `window.mpChieu` (electron/preload.js); mở bằng trình duyệt thì chỉ có cửa sổ phụ (window.open).
import qrcode from 'qrcode-generator';
import { A, $, $$, esc, saveSet } from './app.js';
import { CS } from './chartsys.js';
import { runState } from './ui_run.js';
import { packState, packObjs, packTerr, castShip, CAST_HZ, CAST_RES } from './cast.js';

const VIEWS = [['bridge', 'Buồng lái'], ['wingP', 'Cánh gà trái'], ['wingS', 'Cánh gà phải'], ['top', 'Trên cao'], ['follow', 'Bám theo tàu']];
const X = () => window.mpChieu || null;
const C = { tv: null, lan: null, dev: [], displays: [], pop: null, simN: 0, sim: null, org: 0, view: null, sig: {}, ver: { ship: 0, terr: 0, objs: 0 }, blobs: {}, last: 0, sel: 0, open: false, err: '' };
CS.originSubs.add(() => { C.org++; });

// đang có màn hình nào nhận cảnh 3D không
export const castOn = () => C.tv !== null || C.pop !== null || C.dev.some((d) => !d.tv);
const sending = () => castOn() || !!C.lan;
// laptop có vẽ cảnh 3D ở tab 3 không (đang chiếu thì thôi, trừ khi chọn giữ)
export const castHides3D = () => castOn() && !(A.set.cast || {}).keep;

const cfg = (key) => { const s = A.set.cast || (A.set.cast = {}); return s[key] || (s[key] = { v: key === 'tv' ? 'bridge' : 'follow', r: 'net' }); };
const look = {}; // hướng nhìn từng màn hình (không lưu): { y, p, z }
const lookOf = (key) => look[key] || (look[key] = { y: 0, p: 0, z: 1 });
const keyOf = (d) => (d.tv ? 'tv' : 'pad' + d.no);
const screens = () => { const L = []; const t = C.dev.find((d) => d.tv); if (C.tv !== null || C.pop) L.push({ key: 'tv', id: 'tv', ten: 'TV', fps: t ? t.fps : null, w: t ? t.w : 0, h: t ? t.h : 0 }); const P = C.dev.filter((d) => !d.tv); for (const d of P) L.push({ key: keyOf(d), id: d.id, ten: P.length > 1 ? 'Pad ' + d.no : 'Pad', fps: d.fps, w: d.w, h: d.h }); return L; };

// ---------- gửi số liệu ----------
function blob(name, data) { C.ver[name]++; C.blobs[name] = { v: C.ver[name], data }; if (X()) X().blob(name, C.ver[name], data); }
// gọi mỗi khung hình sau khi cảnh 3D của laptop đã cập nhật. vs: { st, e, segs, tr, anchors, h }
export function castFrame(ts, vs) {
  if (!sending() || !A.view) return; const V = A.view; if (C.sim !== A.sim) { C.sim = A.sim; C.simN++; }
  if (C.view !== V) { C.view = V; C.sig = {}; }
  if (ts - C.last < 1000 / CAST_HZ - 4) return; C.last = ts;
  if (C.sig.ship !== V.ver.ship) { C.sig.ship = V.ver.ship; blob('ship', castShip(A.p, A.set.quality)); }
  if (C.sig.objs !== V.ver.objs + '|' + C.org) { C.sig.objs = V.ver.objs + '|' + C.org; blob('objs', packObjs(A.W, V.mooredP, C.org)); }
  if (C.sig.terr !== V.ver.terr) { C.sig.terr = V.ver.terr; blob('terr', packTerr(V.terrRaw, C.org)); }
  const dev = {}; for (const s of screens()) { const c = cfg(s.key), l = lookOf(s.key); dev[s.id] = { v: c.v, r: c.r, y: l.y, p: l.p, z: l.z }; } if (!dev.pad) { const c = cfg('pad1'); dev.pad = { v: c.v, r: c.r }; }
  const m = packState({ ...vs, c: performance.now(), sim: C.simN, org: C.org, ver: C.ver, dev, bn: runState.bn });
  C.m = m; send(m);
}
function send(m) { if (X()) X().push(JSON.stringify(m)); if (C.pop) { if (C.pop.closed) { C.pop = null; changed(); } else C.pop.postMessage({ chieu: 's', d: m }, '*'); } }
// tab Xem lại: bài đứng, màn hình chiếu giữ cảnh cuối kèm một dòng báo (không thì nó tưởng mất kết nối)
export function castIdle(ts, bn) { if (!C.m || !sending() || ts - C.last < 500) return; C.last = ts; send({ ...C.m, c: Math.round(performance.now() * 10) / 10, bn }); }

// ---------- giao diện ----------
let paneSig = '';
function changed() { bar(); panel(); layout(); }
function layout() {
  const run = $('#p-run'), on = castOn(), keep = on && !castHides3D(), bn = $('#banner'); run.classList.toggle('cast', on); run.classList.toggle('keep', keep); runState.cast = on && !keep;
  const home = on && !keep ? run : $('#band'); if (bn && bn.parentNode !== home) home.appendChild(bn); // laptop không còn khung 3D thì dòng cảnh báo nằm trên bàn điều khiển
  const rb = $('#routeBox'), rh = on && !keep ? $('#radar').closest('.cc') : $('#helmBtns').closest('.conn'); if (rb && rb.parentNode !== rh) rh.appendChild(rb); // ô «Tuyến đi» xuống dưới radar cho bảng neo / dây đủ chỗ
  const sr = $('#sigRow'), pc = $('#panBody').closest('.cc'); if (sr) { if (on && !keep) { if (sr.parentNode !== rh) rh.insertBefore(sr, rb); } else if (sr.parentNode !== pc) pc.prepend(sr); } // hàng còi, chuông, báo động cũng vậy
  const b = $('#castBtn'), S = screens(); b.classList.toggle('on', on); b.textContent = on ? 'Đang chiếu: ' + S.map((s) => s.ten).join(' + ') : 'Chiếu 3D';
}
function bar() {
  const S = screens(), el = $('#castBar'); if (!el) return; el.style.display = S.length ? 'flex' : 'none';
  const sig = S.map((s) => s.key + s.id).join('|') + JSON.stringify(A.set.cast || {}); 
  if (sig !== paneSig) {
    paneSig = sig; el.innerHTML = S.map((s) => { const c = cfg(s.key), l = lookOf(s.key), far = c.v === 'top' || c.v === 'follow'; return `<div class="cdev" data-k="${s.key}"><b>${esc(s.ten)}</b><span class="seg">${VIEWS.map((v) => `<button data-v="${v[0]}" class="${c.v === v[0] ? 'on' : ''}">${v[1]}</button>`).join('')}</span>
      ${c.v === 'top' ? '' : `<label class="cl">Nhìn <input type="range" class="cy" min="${c.v === 'bridge' ? -60 : -180}" max="${c.v === 'bridge' ? 60 : 180}" step="1" value="${l.y}" aria-label="Hướng nhìn ${esc(s.ten)}"></label><button class="btn sm cz">Thẳng</button>`}
      ${far ? '<button class="btn sm cf" data-d="1.25" aria-label="Lùi ra xa">−</button><button class="btn sm cf" data-d="0.8" aria-label="Lại gần">+</button>' : ''}
      <select class="cr" aria-label="Độ nét ${esc(s.ten)}">${CAST_RES.map((r) => `<option value="${r[0]}" ${c.r === r[0] ? 'selected' : ''}>${r[1]}</option>`).join('')}</select><span class="muted cs" data-f="${s.key}"></span></div>`; }).join('');
  }
  for (const s of S) { const f = el.querySelector(`[data-f="${s.key}"]`), t = s.fps === null || s.fps === undefined ? 'đang nối…' : s.fps + ' hình/giây'; if (f && f.textContent !== t) f.textContent = t; }
}
function onBar(e) {
  const d = e.target.closest('.cdev'); if (!d) return; const k = d.dataset.k, c = cfg(k), l = lookOf(k);
  if (e.type === 'input') { if (e.target.classList.contains('cy')) l.y = +e.target.value; return; }
  if (e.type === 'change') { if (e.target.classList.contains('cr')) { c.r = e.target.value; saveSet(); bar(); } return; }
  if (e.target.dataset.v) { c.v = e.target.dataset.v; Object.assign(l, { y: 0, p: 0, z: 1 }); saveSet(); bar(); }
  else if (e.target.classList.contains('cz')) { l.y = 0; l.p = 0; const r = d.querySelector('.cy'); if (r) r.value = 0; }
  else if (e.target.classList.contains('cf')) l.z = Math.max(0.3, Math.min(6, l.z * +e.target.dataset.d));
}
const urlOf = (ip) => `http://${ip}:${C.lan.port}/${C.lan.code}`;
export function qrSvg(text) { const q = qrcode(0, 'M'); q.addData(text); q.make(); const n = q.getModuleCount(), m = 3; let d = ''; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) d += `M${j + m} ${i + m}h1v1h-1z`; return `<svg viewBox="0 0 ${n + 2 * m} ${n + 2 * m}" role="img" aria-label="Mã QR địa chỉ cho Pad" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#000"/></svg>`; }
let panSig = '';
function panel() {
  const el = $('#castPan'); if (!el) return; el.style.display = C.open ? 'block' : 'none'; if (!C.open) { panSig = ''; return; }
  let h = '<div class="cph"><b>Chiếu cảnh 3D</b><button class="btn sm" data-a="x" aria-label="Đóng">✕</button></div>';
  if (C.err) h += `<div class="note bad">${esc(C.err)}</div>`;
  h += '<h4>TV / màn hình ngoài (dây HDMI)</h4>';
  if (!X()) h += C.pop ? '<div class="cpr"><span>Đang chiếu ở cửa sổ phụ</span><button class="btn sm" data-a="popoff">Tắt</button></div>' : '<div class="cpr"><span>Mở cửa sổ 3D rồi kéo sang TV, bấm F11 cho kín màn hình.</span><button class="btn sm pri" data-a="pop">Mở cửa sổ 3D</button></div>';
  else if (!C.displays.length && C.tv === null) h += '<div class="muted">Chưa thấy màn hình ngoài. Cắm dây HDMI, bấm <b>Win + P</b> rồi chọn <b>Mở rộng</b>.</div>';
  else h += C.displays.map((d, i) => `<div class="cpr"><span>${esc(d.ten || 'Màn hình ' + (i + 2))} <span class="muted">${d.w} × ${d.h}</span></span><button class="btn sm ${C.tv === d.id ? '' : 'pri'}" data-a="${C.tv === d.id ? 'tvoff' : 'tv'}" data-id="${d.id}">${C.tv === d.id ? 'Tắt' : 'Chiếu'}</button></div>`).join('');
  h += '<h4>Pad (mở bằng Chrome, không cài gì)</h4>';
  if (!X()) h += '<div class="muted">Chỉ có trong bản .exe.</div>';
  else if (!C.lan) h += '<div class="cpr"><span>Pad nhận số liệu từ laptop rồi tự vẽ cảnh 3D.</span><button class="btn sm pri" data-a="lan">Bật</button></div>';
  else {
    const P = C.dev.filter((d) => !d.tv), ips = C.lan.ips; if (C.sel >= ips.length) C.sel = 0;
    h += `<ol class="cpl"><li>Cho Pad và laptop vào chung một Wi-Fi (không cần Internet). Máy nào có mục «Chia sẻ kết nối qua USB» thì cắm dây cũng được.</li><li>Quét mã bằng camera của Pad, hoặc gõ địa chỉ vào Chrome.</li><li>Lần đầu Windows hỏi quyền mạng: tích cả hai ô rồi bấm «Cho phép».</li></ol>`;
    if (!ips.length) h += '<div class="note bad">Laptop chưa nối mạng nào với Pad. Làm bước 1 trước, địa chỉ sẽ tự hiện.</div>';
    else h += `<div class="cpq"><div class="qr">${qrSvg(urlOf(ips[C.sel].ip))}</div><div>${ips.map((q, i) => `<button class="cpa ${i === C.sel ? 'on' : ''}" data-a="ip" data-i="${i}"><span class="muted">${q.ten}</span><b class="mono">${urlOf(q.ip).slice(7)}</b></button>`).join('')}${ips.length > 1 ? '<div class="muted">Địa chỉ này không vào được thì thử địa chỉ kia.</div>' : ''}</div></div>`;
    h += P.map((d) => `<div class="cpr"><span>Pad${P.length > 1 ? ' ' + d.no : ''} đang xem</span><span class="muted">${d.fps === null ? 'đang nối…' : d.fps + ' hình/giây · ' + d.w + ' × ' + d.h}</span></div>`).join('') + '<div class="cpr"><span class="muted">Tắt thì Pad ngừng nhận hình.</span><button class="btn sm" data-a="lanoff">Tắt</button></div>';
  }
  h += `<label class="cpk"><input type="checkbox" data-a="keep" ${(A.set.cast || {}).keep ? 'checked' : ''}> Vẫn giữ cảnh 3D trên laptop khi đang chiếu</label>`;
  if (h !== panSig) { panSig = h; el.innerHTML = h; }
}
async function refresh() { if (!X()) return; const i = await X().info(); if (!i) return; C.displays = i.displays; C.tv = i.tv; C.lan = i.lan; C.dev = i.dev; changed(); }
async function act(a, t) {
  C.err = ''; const x = X(); let r = null;
  if (a === 'x') { C.open = false; panel(); return; }
  if (a === 'ip') { C.sel = +t.dataset.i; panel(); return; }
  if (a === 'keep') { (A.set.cast || (A.set.cast = {})).keep = t.checked; saveSet(); changed(); return; }
  if (a === 'pop') { C.pop = window.open(location.href.split('#')[0] + '#chieu', 'mpchieu', 'width=1280,height=720'); if (!C.pop) C.err = 'Trình duyệt chặn cửa sổ mới. Cho phép cửa sổ bật lên rồi bấm lại.'; C.last = 0; changed(); return; }
  if (a === 'popoff') { if (C.pop) C.pop.close(); C.pop = null; C.dev = []; changed(); return; }
  if (a === 'tv') { const d = C.displays.find((q) => String(q.id) === t.dataset.id); r = d ? await x.tv(d.id) : null; } else if (a === 'tvoff') r = await x.tv(null);
  else if (a === 'lan') r = await x.lan(true); else if (a === 'lanoff') r = await x.lan(false);
  if (r && r.loi) C.err = 'Không bật được: ' + r.loi; await refresh();
}
export function initCast() {
  const b = $('#castBtn'); b.onclick = () => { C.open = !C.open; panel(); if (C.open) refresh(); };
  $('#castPan').addEventListener('click', (e) => { const t = e.target.closest('[data-a]'); if (t && t.dataset.a !== 'keep') act(t.dataset.a, t); }); $('#castPan').addEventListener('change', (e) => { if (e.target.dataset.a === 'keep') act('keep', e.target); });
  const el = $('#castBar'); for (const t of ['click', 'input', 'change']) el.addEventListener(t, onBar);
  if (X()) {
    X().on((v) => { if (v.k === 'dev') C.dev = v.list; else if (v.k === 'tv') C.tv = v.id; else if (v.k === 'man') C.displays = v.displays; changed(); });
    setInterval(() => { if (C.open) refresh(); }, 2500); refresh();
  }
  // cửa sổ phụ (mở app bằng trình duyệt): trả gói nặng khi được hỏi, nhận số hình / giây
  addEventListener('message', (e) => { const m = e.data; if (!C.pop || e.source !== C.pop || !m) return; if (m.chieu === 'get') { const q = C.blobs[m.name]; if (q && q.v === m.v) C.pop.postMessage({ chieu: 'blob', name: m.name, data: q.data }, '*'); } else if (m.chieu === 'hi') { C.dev = [{ id: 'tv', tv: true, no: 0, fps: m.s.fps, w: m.s.w, h: m.s.h }]; changed(); } });
  changed();
}
