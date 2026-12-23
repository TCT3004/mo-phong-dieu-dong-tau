// Hộp thoại vẽ tàu — phần thư viện (tìm, nhóm gập, ảnh nhỏ, «Của tôi»), màu riêng từng món, và thao tác trên cụm nhiều món
// (dời, xoay, nhân bản, sang mạn kia, xếp dãy, gom cụm, lưu vào thư viện). `ui_shipdraw.js` đưa vào `api` = { st, C, ship, uid, fmt, changed, fresh, apply, startPlace, note }
import { $, $$, num, esc } from './app.js';
import { uiConfirm, uiPrompt } from './dialog.js';
import { FIT_KINDS, FIT_GROUPS, mainColor, registerLib } from './shipdraw/fittings.js';
import { shipColors, resolve, partLabel } from './shipdraw/parts.js';
import { Thumbs } from './shipdraw/thumb.js';
import { unitsOf, unitsBB, memberIds, moveUnits, rotateUnits, copyUnits, mirrorUnits, arrayUnits, deleteUnits, colorUnits, clusterOf, makeCluster, breakCluster, defOf, HEX } from './shipdraw/cluster.js';

const KEY = 'mp_mylib';
const noAcc = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const hexOf = (n) => '#' + n.toString(16).padStart(6, '0');

export function shipTools(api) {
  const { fmt } = api, st = () => api.st(), T = {}; let thumbs = null, open = null, find = '';
  T.ctx = () => ({ model: st().model, geom: st().geom, ship: api.ship(), cal: api.C, uid: api.uid });
  T.units = (ids) => unitsOf(T.ctx(), ids);
  const nameOf = (u) => (u.t === 'fit' ? (FIT_KINDS[u.f.kind] || {}).name || u.f.kind : partLabel(u.t === 'solid' ? u.parts[0] : u.p));
  // ---------- thư viện «Của tôi»: localStorage `mp_mylib` = [định nghĩa] ----------
  T.mine = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const saveMine = (a) => { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch (e) { api.note('Không lưu được vào thư viện: bộ nhớ của app đã đầy. Xóa bớt chi tiết ở nhóm «Của tôi».'); return false; } };
  T.loadLib = () => registerLib(T.mine());
  T.drawLib = () => {
    const el = $('#sdLib'); if (!el) return; const own = new Set(T.mine().map((d) => 'my:' + d.id)), used = new Set((st().model.fits || []).map((f) => f.kind)), q = noAcc(find.trim());
    if (!open) open = new Set(['Của tôi']);
    const E = Object.entries(FIT_KINDS).filter(([k, K]) => (!K.my || own.has(k) || used.has(k)) && (!q || noAcc(K.name + ' ' + (K.g || '')).includes(q)));
    const btn = ([k, K]) => `<div class="flex" style="gap:3px;flex-wrap:nowrap;min-width:0"><button class="btn sm ${st().place === k ? 'pri' : ''}" data-fk="${k}" style="flex:1;min-width:0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(K.name)}</button>${own.has(k) ? `<button class="btn sm" data-mydel="${k.slice(3)}" title="Xóa khỏi thư viện của tôi" aria-label="Xóa ${esc(K.name)} khỏi thư viện" style="padding:0 6px">✕</button>` : ''}</div>`;
    const h = [...FIT_GROUPS, ''].map((g) => { const L = E.filter(([, K]) => (K.g || '') === g); if (!L.length) return ''; return `<details data-g="${esc(g)}" ${q || open.has(g) ? 'open' : ''} style="grid-column:1 / -1"><summary style="font-weight:600;cursor:pointer;color:#B8C7D1">${esc(g || 'Khác')} <span class="muted" style="font-weight:400">(${L.length})</span></summary><div class="grid" style="gap:3px;margin-top:4px;grid-template-columns:minmax(0,1fr)">${L.map(btn).join('')}</div></details>`; }).join('');
    el.innerHTML = h || '<div class="muted" style="grid-column:1 / -1">Không có chi tiết nào khớp.</div>';
  };
  T.bindLib = () => {
    const el = $('#sdLib'), fi = $('#sdLibFind'), th = $('#sdThumb'); fi.value = find; fi.oninput = () => { find = fi.value; T.drawLib(); };
    el.addEventListener('toggle', (e) => { const g = e.target.dataset && e.target.dataset.g; if (g === undefined || find.trim()) return; if (e.target.open) open.add(g); else open.delete(g); }, true);
    const hide = () => { th.style.display = 'none'; };
    el.onmouseover = (e) => {
      const b = e.target.closest('[data-fk]'); if (!b) { hide(); return; } if (th.dataset.k === b.dataset.fk && th.style.display === 'block') return; const k = b.dataset.fk, K = FIT_KINDS[k]; if (!K) return; thumbs = thumbs || new Thumbs();
      const url = thumbs.get(k, shipColors(st().model.opts)), r = b.getBoundingClientRect(); th.dataset.k = k;
      th.innerHTML = `${url ? `<img src="${url}" width="264" height="190" alt="" style="display:block;border-radius:5px;width:100%;height:auto">` : ''}<div style="margin-top:5px"><b>${esc(K.name)}</b></div><div class="muted">${K.q && K.two ? 'Kéo giữa hai điểm bấm' : `Dài ${fmt(K.l, 2)} × rộng ${fmt(K.w, 2)} × cao ${fmt(K.h, 2)} m${K.scale ? ' (co theo cỡ tàu)' : ''}`}</div>${K.tip ? `<div class="muted" style="margin-top:2px">${esc(K.tip)}</div>` : ''}`;
      // cả trang có thể đang phóng tỷ lệ (body.zoom): đổi tọa độ chuột về tọa độ trang
      th.style.display = 'block'; const z = r.width / (b.offsetWidth || 1) || 1, hh = th.offsetHeight; th.style.left = (r.right / z + 10) + 'px'; th.style.top = Math.max(8, Math.min(window.innerHeight / z - hh - 8, r.top / z - 60)) + 'px';
    };
    el.onmouseleave = hide;
    el.onclick = async (e) => {
      const d = e.target.closest('[data-mydel]');
      if (d) { const K = FIT_KINDS['my:' + d.dataset.mydel]; if (!(await uiConfirm('Xóa «' + (K ? K.name : '') + '» khỏi thư viện của tôi?\nTàu nào đã đặt chi tiết này thì vẫn giữ nguyên hình.', { ok: 'Xóa', danger: true }))) return; saveMine(T.mine().filter((q) => q.id !== d.dataset.mydel)); T.drawLib(); return; }
      const b = e.target.closest('[data-fk]'); if (!b) return; hide(); api.startPlace(st().place === b.dataset.fk ? null : b.dataset.fk);
    };
  };
  T.close = () => { if (thumbs) { thumbs.dispose(); thumbs = null; } };

  // ---------- màu riêng ----------
  // màu đang thấy của một món (khi chưa đặt màu riêng: màu theo tàu)
  const curCol = (us) => {
    for (const u of us) { const c = u.t === 'fit' ? u.f.col : u.t === 'part' ? u.p.col : (u.parts.find((p) => HEX.test(p.col || '')) || {}).col; if (HEX.test(c || '')) return { own: true, c }; }
    const sc = shipColors(st().model.opts), fix = { white: 0xb9bfc2, metal: 0x3a3f44, orange: 0xc96a28, yellow: 0xd9a62a, red: 0x9c3428, blue: 0x2c5684, green: 0x3c7350, cgrey: 0x8b9196, black: 0x1d1f21, wood: 0x6a3b22, bronze: 0xb08a3c, boot: sc.anti }, u = us[0]; if (!u) return { own: false, c: '#808080' };
    const k = u.t === 'fit' ? mainColor(u.f.kind) || 'super' : (resolve((u.t === 'solid' ? u.parts[0] : u.p).type).node || {}).color || 'super'; return { own: false, c: hexOf(sc[k] !== undefined ? sc[k] : fix[k] !== undefined ? fix[k] : sc.super) };
  };
  T.colorHTML = (ids) => {
    const us = T.units(ids).filter((u) => !(u.t === 'fit' && (FIT_KINDS[u.f.kind] || {}).nav)); if (!us.length) return ''; const c = curCol(us), sol = us.length === 1 && us[0].t === 'solid' ? us[0] : null;
    return `<div class="flex" style="gap:6px;align-items:center;margin-top:7px;flex-wrap:nowrap"><label style="display:flex;gap:6px;align-items:center;white-space:nowrap"><input type="color" id="sdOwnCol" value="${c.c}" style="width:34px;height:22px;padding:0;border:0;background:none"> ${us.length > 1 ? 'Màu cả cụm' : 'Màu riêng'}</label><button class="btn sm" id="sdOwnColX" style="flex:1" ${c.own ? '' : 'disabled'}>${c.own ? 'Trả về màu tàu' : 'Đang theo màu tàu'}</button></div>${sol && c.own ? `<label style="display:flex;gap:6px;align-items:center;margin-top:4px"><input type="checkbox" id="sdOwnRoof" ${sol.parts.some((p) => p.flat) ? '' : 'checked'}> Nóc khối này giữ màu boong</label>` : ''}`;
  };
  T.bindColor = (ids) => {
    const i = $('#sdOwnCol'), x = $('#sdOwnColX'), r = $('#sdOwnRoof'); if (!i) return; const us = () => T.units(ids);
    i.onchange = () => { colorUnits(us(), i.value); api.apply(); }; x.onclick = () => { colorUnits(us(), null); api.apply(); };
    if (r) r.onchange = () => { const u = us()[0]; for (const p of u.parts) delete p.flat; if (!r.checked) (u.parts.find((p) => HEX.test(p.col || '')) || u.parts[0]).flat = true; api.apply(); };
  };

  // ---------- thao tác trên cụm (và món đơn) ----------
  const inp = (id, lab, v, d) => `<div class="fld"><label for="${id}">${lab}</label><div class="in"><input id="${id}" value="${fmt(v, d)}"></div></div>`, val = (id, d = 0) => { const e = $('#' + id); return e ? num(e.value.replace(',', '.'), d) : d; };
  T.arr = { n: 4, dx: -2, dy: 0, dz: 0 };
  const arrayHTML = () => `<div class="lbl" style="margin-top:7px">Xếp dãy cách đều</div><div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:3px">${inp('sdAn', 'Tổng số', T.arr.n, 0)}${inp('sdAx', 'Cách dọc', T.arr.dx, 2)}${inp('sdAy', 'Ngang', T.arr.dy, 2)}${inp('sdAz', 'Cao', T.arr.dz, 2)}</div><button class="btn sm" id="sdArr" style="width:100%;margin-top:4px">Xếp dãy</button>`;
  // món đơn: xếp dãy + lưu vào thư viện (gập lại)
  T.singleHTML = () => `<details id="sdMore" ${T.more ? 'open' : ''} style="margin-top:7px"><summary class="muted" style="cursor:pointer">Xếp dãy, lưu vào thư viện</summary>${arrayHTML()}<button class="btn sm" id="sdToLib" style="width:100%;margin-top:5px">Lưu vào thư viện «Của tôi»…</button><div class="muted" style="margin-top:4px">Chọn nhiều món: giữ Ctrl rồi bấm từng món, hoặc giữ Shift rồi kéo một khung trên 3D lớn.</div></details>`;
  T.bindCommon = (ids) => {
    const m = $('#sdMore'); if (m) m.ontoggle = () => { T.more = m.open; };
    const a = $('#sdArr'); if (a) a.onclick = () => T.array(ids); const l = $('#sdToLib'); if (l) l.onclick = () => T.toLib(ids);
  };
  const badMsg = (bad, what) => { const b = bad.filter((u) => !u.mid), m = bad.filter((u) => u.mid); const t = []; if (m.length) t.push(m.length + ' món nằm giữa tàu, giữ nguyên'); if (b.length) t.push(b.length + ' món ' + what + ' được (' + [...new Set(b.map(nameOf))].slice(0, 3).join(', ') + ')'); if (t.length) api.note(t.join('; ') + '.'); };
  // chọn các món mới tạo; bộ chép từ một cụm cũng thành cụm
  const group = (ids, src) => { const c = src && src.length > 1 ? clusterOf(st().model, src[0]) : null; if (c && ids.length > 1 && src.every((i) => c.ids.includes(i))) makeCluster(T.ctx(), ids, c.name); };
  T.select = (ids) => { const s = st(); if (ids.length === 1) s.sel = ids[0]; else { s.sel = null; s.msel = ids.slice(); } s.h3sel = null; s.c3sel = null; };
  T.array = (ids) => {
    T.arr = { n: Math.max(2, Math.min(60, Math.round(val('sdAn', 4)))), dx: val('sdAx'), dy: val('sdAy'), dz: val('sdAz') }; const { n, dx, dy, dz } = T.arr; if (!dx && !dy && !dz) { api.note('Nhập khoảng cách dọc, ngang hoặc cao giữa hai món liền nhau (m).'); return; }
    api.fresh(); const r = arrayUnits(T.ctx(), T.units(ids), n, [dx, dy, dz]); for (const s of r.sets) group(s, ids); badMsg(r.bad, 'không chép'); api.apply();
  };
  T.dup = (ids) => { api.fresh(); const us = T.units(ids), bb = unitsBB(T.ctx(), us), r = copyUnits(T.ctx(), us, [-(bb ? Math.max(1, Math.round((bb[3] - bb[0]) * 1.1 * 2) / 2) : 2), 0, 0]); group(r.ids, ids); badMsg(r.bad, 'không chép'); if (r.ids.length) T.select(r.ids); api.apply(); };
  T.mir = (ids) => { api.fresh(); const r = mirrorUnits(T.ctx(), T.units(ids)); group(r.ids, ids); badMsg(r.bad, 'không lật'); if (r.ids.length) T.select(r.ids); api.apply(); };
  T.del = (ids) => { api.fresh(); deleteUnits(T.ctx(), T.units(ids)); st().sel = null; api.apply(); };
  T.move = (ids, d) => { api.fresh(); moveUnits(T.ctx(), T.units(ids), d); api.apply(); };
  T.rot = (ids, deg) => { api.fresh(); const us = T.units(ids), bb = unitsBB(T.ctx(), us); if (!bb) return; badMsg(rotateUnits(T.ctx(), us, deg, (bb[0] + bb[3]) / 2, (bb[1] + bb[4]) / 2), 'không xoay'); api.apply(); };
  T.toLib = async (ids) => {
    const us = T.units(ids); if (!us.length) return; const c = clusterOf(st().model, ids[0]), name = await uiPrompt('Tên chi tiết trong thư viện «Của tôi»:', c ? c.name : us.length === 1 ? nameOf(us[0]) : 'Cụm của tôi'); if (!name || !name.trim()) return;
    api.fresh(); const r = defOf(T.ctx(), T.units(ids), name.trim()); if (!r || !r.def) { api.note('Món này chưa lưu được vào thư viện (chỉ lưu khối và chi tiết thư viện).'); return; }
    if (!saveMine([...T.mine(), r.def])) return; registerLib([r.def]); if (open) open.add('Của tôi'); T.drawLib(); api.note('Đã lưu «' + r.def.name + '» vào thư viện, nhóm «Của tôi» — dùng được cho mọi tàu trên máy này.'); if (r.bad.length) badMsg(r.bad, 'không lưu');
  };
  T.panel = (el, ids) => {
    const us = T.units(ids), cl = clusterOf(st().model, ids[0]), whole = cl && ids.every((i) => cl.ids.includes(i)) && cl.ids.length === ids.length, bb = st().geom ? unitsBB(T.ctx(), us) : null, cnt = new Map(); for (const u of us) { const n = nameOf(u); cnt.set(n, (cnt.get(n) || 0) + 1); }
    el.innerHTML = `${whole ? `<div class="flex" style="gap:5px;align-items:center;flex-wrap:nowrap"><b style="white-space:nowrap">Cụm</b><input id="sdClName" class="cell" value="${esc(cl.name)}" maxlength="40" aria-label="Tên cụm" style="flex:1;min-width:0;text-align:left;height:28px"></div>` : `<b>Đang chọn ${us.length} món</b>`}
    <div class="muted" style="margin-top:3px;max-height:54px;overflow:auto">${[...cnt].map(([n, k]) => esc(n) + (k > 1 ? ' ×' + k : '')).join(' · ')}${bb ? `<br>Khung ${fmt(bb[3] - bb[0])} × ${fmt(bb[4] - bb[1])} × ${fmt(bb[5] - bb[2])} m` : ''}</div>
    <button class="btn sm ${whole ? '' : 'pri'}" id="sdClMk" style="width:100%;margin-top:6px">${whole ? 'Bỏ cụm (từng món rời ra)' : 'Gom thành cụm'}</button>
    ${T.colorHTML(ids)}
    <div class="lbl" style="margin-top:7px">Dời (m)</div><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr)) auto;gap:4px;margin-top:3px;align-items:end">${inp('sdMx', 'Dọc', 0, 2)}${inp('sdMy', 'Ngang', 0, 2)}${inp('sdMz', 'Cao', 0, 2)}<button class="btn sm" id="sdMv" style="height:34px">Dời</button></div>
    <div style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:4px;margin-top:5px;align-items:end">${inp('sdRa', 'Xoay quanh tâm (°)', 90, 0)}<button class="btn sm" id="sdRl" style="height:34px" title="Xoay về mạn trái">↺ Trái</button><button class="btn sm" id="sdRr" style="height:34px" title="Xoay về mạn phải">↻ Phải</button></div>
    <div class="flex" style="gap:5px;margin-top:6px"><button class="btn sm" id="sdMDup" style="flex:1">Nhân bản</button><button class="btn sm" id="sdMMir" style="flex:1">Sang mạn kia</button></div>
    ${arrayHTML()}
    <button class="btn sm" id="sdToLib" style="width:100%;margin-top:6px">Lưu vào thư viện «Của tôi»…</button><button class="btn sm warn" id="sdMDel" style="width:100%;margin-top:5px">Xóa ${us.length} món</button>
    <div class="muted" style="margin-top:5px">Trên 3D lớn: kéo một món là cả ${whole ? 'cụm' : 'nhóm'} đi theo; điểm tím xoay, điểm xanh lá nâng / hạ. Ctrl + bấm: thêm / bớt món.${whole ? ' Alt + bấm: chọn riêng một món trong cụm.' : ''}</div>`;
    const nm = $('#sdClName'); if (nm) nm.onchange = () => { const v = nm.value.trim(); if (v) { cl.name = v; api.changed(); } };
    $('#sdClMk').onclick = () => { if (whole) breakCluster(st().model, cl.id); else makeCluster(T.ctx(), us.map((u) => u.id)); const keep = ids.slice(); api.changed(); T.select(keep); api.apply(); };
    T.bindColor(ids); T.bindCommon(ids);
    $('#sdMv').onclick = () => T.move(ids, [val('sdMx'), val('sdMy'), val('sdMz')]); $('#sdRl').onclick = () => T.rot(ids, -val('sdRa', 0)); $('#sdRr').onclick = () => T.rot(ids, val('sdRa', 0));
    $('#sdMDup').onclick = () => T.dup(ids); $('#sdMMir').onclick = () => T.mir(ids); $('#sdMDel').onclick = () => T.del(ids);
  };
  // Ctrl + bấm: thêm / bớt món (món thuộc cụm thì cả cụm)
  T.toggle = (id) => {
    const s = st(), u = T.units([id])[0]; if (!u) { api.note('Vỏ tàu, đèn vẽ ở cây chi tiết không đưa vào cụm.'); return; }
    const cl = clusterOf(s.model, u.id), add = cl ? cl.ids : [u.id], cur = new Set(T.current()); if (cur.has(u.id)) for (const i of add) cur.delete(i); else for (const i of add) cur.add(i); T.select([...cur]); if (!cur.size) s.sel = null;
  };
  // id các món đang chọn (đơn hoặc nhiều)
  T.current = () => { const s = st(); if (s.msel.length) return s.msel; const u = s.sel ? T.units([s.sel])[0] : null; return u ? [u.id] : []; };
  T.members = (ids) => memberIds(T.units(ids));
  void $$;
  return T;
}
