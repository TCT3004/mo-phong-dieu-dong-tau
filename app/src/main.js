import { A, $, $$, clock, newSim, substep, DT, sunEl, appWind, saveSet, rebuildModel, loadObjs, checkOrigin, refreshDepth, trapped } from './app.js';
import { uiConfirm } from './dialog.js';
import { waveK } from './motion.js';
import { initCast, castFrame, castIdle, castOn, castHides3D } from './ui_cast.js';
import { castRole, startCastClient } from './cast_client.js';
import { CS, ensureAround } from './chartsys.js';
import { View3D } from './view3d.js';
import { getFleetShip } from './fleet.js';
import { Sound } from './audio.js';
import { windageState } from './windage.js';
import { initShip, initChart, initEnv, initSet, drawChart, pickStart, initCharts, chartView, pdfChartAdded, pdfTest } from './ui_setup.js';
import { shipDrawTest } from './ui_shipdraw.js';
import { initRun, rebuildRun, uiTick, runState, lineSegs3D, paneCvs, consoleFrame, fillRoutes, runKey } from './ui_run.js';
import { initReplay, replayFrame, saveSession, restoreSessions, R } from './ui_replay.js';

const TABS = [['ship', '1 · Thông số tàu'], ['chart', '2 · Cảng & luồng (hải đồ)'], ['run', '3 · Điều động'], ['env', '4 · Môi trường & kịch bản'], ['rep', '5 · Xem lại'], ['set', 'Cài đặt']];
$('#app').innerHTML = `<header class="hdr"><div><h1>MÔ PHỎNG ĐIỀU ĐỘNG TÀU</h1><div class="sub" id="hdrSub"></div></div><nav class="tabs" id="tabs" aria-label="Các tab">${TABS.map((t) => `<button data-tab="${t[0]}">${t[1]}</button>`).join('')}</nav>
<div style="display:flex;align-items:center;gap:8px"><button class="btn" id="castBtn" title="Chiếu cảnh 3D ra TV hoặc Pad, laptop làm bàn điều khiển">Chiếu 3D</button><div class="mono" id="hdrClock" style="font-size:16px;font-weight:600;padding:6px 10px;background:#111A20;border:1px solid #22303A;border-radius:6px">00:00:00</div><button class="btn" id="runBtn" aria-label="Chạy / tạm dừng" title="Chạy / tạm dừng (phím cách)" style="min-width:44px">▶</button><div class="seg" id="spdSeg"></div></div></header>
<div id="alarmBar" role="alert">BÁO ĐỘNG CHUNG ĐANG PHÁT — bấm «Tắt báo động» để dừng</div>
${TABS.map((t) => `<main class="pane" id="p-${t[0]}"></main>`).join('')}<div id="castPan" style="display:none"></div>`;

A.snd = new Sound();
// bare: màn hình chiếu — dựng khung nhìn và tàu, địa hình / cầu bến nhận từ laptop
function mkView(bare) {
  if (A.gl) A.gl.remove();
  A.gl = document.createElement('canvas'); A.gl.className = 'gl';
  try { A.view = new View3D(A.gl, A.set.quality); A.view.buildShip(A.M); if (bare !== true) { terrain(); A.view.buildObjects(A.W); refreshMoored(); } }
  catch (e) { A.view = null; console.error(e); }
  mountGL();
}
function mountGL() { const h = A.tab === 'rep' ? $('#glHoldR') : $('#glHold3'); if (h && A.gl && A.gl.parentNode !== h) h.insertBefore(A.gl, h.firstChild); }
function go(tab) {
  A.tab = tab; $$('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab)); $$('.pane').forEach((p) => p.classList.toggle('on', p.id === 'p-' + tab));
  if (tab === 'chart') requestAnimationFrame(() => drawChart());
  if (tab === 'env') initEnv();
  if (tab === 'rep') initReplay();
  if (tab !== 'run' && A.sim && !(castOn() && tab !== 'rep')) A.sim.running = false; // đang chiếu 3D thì sang tab khác bài vẫn chạy (trừ tab Xem lại)
  mountGL(); hdr();
}
// đặt điểm xuất phát trong đảo: tàu nằm im, không nhận lệnh; nhắc chọn lại
let trapOpen = false;
function showTrap() {
  if (trapOpen) return; trapOpen = true;
  uiConfirm('Điểm xuất phát nằm trong đảo, tàu không đi đâu được.\nChọn lại vị trí xuất phát nhé.', { title: 'Mắc bẫy rồi nhé!', ok: 'Chọn lại', cancel: 'Để vậy' }).then((ok) => { trapOpen = false; if (ok) pickStart(); });
}
// địa hình 3D quanh tàu
let terrGen = 0;
// tàu đậu ở cảng trong 3D: lấy thông số các tàu trong kho mà tàu đậu dùng tới
async function refreshMoored() { if (!A.view) return; const list = A.W.objs.ships || [], pmap = {}; for (const r of new Set(list.map((q) => q.ref))) { const p = await getFleetShip(r); if (p) pmap[r] = p; } A.view.setMoored(list, pmap); }
function terrain() { if (!A.view || !A.sim) return; const S = A.sim.S; terrGen = CS.provider.gen; A.view.buildTerrain(A.W, S.x, S.y); }
function hdr() {
  const s = A.sim; $('#hdrSub').textContent = (A.p.name || 'Tàu') + ' · ' + A.W.chartName(s.S.x, s.S.y) + ' · ' + (A.env.name || '');
  $('#runBtn').textContent = s.running ? '⏸' : '▶'; $('#runBtn').classList.toggle('pri', !s.running && A.tab === 'run');
  $('#spdSeg').innerHTML = [1, 2, 4, 8].map((k) => `<button data-v="${k}" class="${s.speed === k ? 'on' : ''}">×${k}</button>`).join('');
}
$('#tabs').onclick = (e) => { const t = e.target.dataset.tab; if (t) go(t); };
$('#runBtn').onclick = () => { if (A.tab !== 'run' && !(castOn() && A.tab !== 'rep')) go('run'); A.sim.running = !A.sim.running; A.snd.init(); hdr(); };
$('#spdSeg').onclick = (e) => { const v = e.target.dataset.v; if (v) { A.sim.speed = +v; hdr(); } };
document.addEventListener('pointerdown', () => { if (A.tab === 'run') A.snd.init(); }, { passive: true });
// phím tắt ở tab 3: phím cách chạy / tạm dừng; mũi tên trái/phải chế độ lái; lên/xuống nấc máy
const typing = (t) => t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
document.addEventListener('keydown', (e) => {
  if (A.tab !== 'run' || typing(e.target) || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) { A.sim.running = !A.sim.running; A.snd.init(); hdr(); } return; }
  if (e.key.startsWith('Arrow')) { e.preventDefault(); if (!e.repeat) runKey(e.key); }
}, true);
document.addEventListener('keyup', (e) => { if (A.tab === 'run' && e.code === 'Space' && !typing(e.target)) e.preventDefault(); }, true);

function applyScale() { const u = A.set.uiScale, z = u === 'auto' || !u ? Math.max(0.55, Math.min(1.15, Math.min(innerWidth / 1500, innerHeight / 860))) : u / 100; document.body.style.zoom = z; $('#app').style.height = (innerHeight / z) + 'px'; $('#app').style.width = (innerWidth / z) + 'px'; }
if (!castRole()) window.addEventListener('resize', applyScale);
Object.assign(A.hooks, {
  go, mountGL, scaleChanged: applyScale,
  simReset() { if (A.snd) A.snd.alarm(false); },
  // va vào đảo: phát báo động chung (tắt bằng nút «Tắt báo động»), bài vẫn chạy
  shoreHit() { A.sim.alarm = true; A.snd.alarm(true); },
  trap: showTrap,
  // vừa chọn vị trí xuất phát: nạp độ sâu quanh đó rồi xem có rơi vào đảo không
  startPicked() { const s = A.sim; if (!s || s.t >= 2) return; ensureAround(s.S.x, s.S.y, 3000).then(() => { if (A.sim === s && trapped()) showTrap(); }); },
  shipEdited() { initShip(); A.hooks.shipChanged(); },
  shipTab() { initShip(); },
  resetToStart(save) { if (save) saveSession(); newSim(); if (A.view) A.view.buildShip(A.M); rebuildRun(); hdr(); A.hooks.chartsChanged(); },
  shipChanged() { rebuildModel(); newSim(); if (A.view) A.view.buildShip(A.M); rebuildRun(); hdr(); },
  // kho hải đồ đổi (thêm / xóa tờ): nạp lưới độ sâu quanh tàu rồi dựng lại địa hình, cầu bến
  chartsChanged() { const S = A.sim.S; ensureAround(S.x, S.y, 30000).then(() => { A.W.rebuild(); if (!A.sim.running) refreshDepth(); terrain(); if (A.view) A.view.buildObjects(A.W); refreshMoored(); hdr(); }); },
  depthChanged() { terrain(); },
  pdfChartAdded,
  objsChanged() { if (A.view) A.view.buildObjects(A.W); refreshMoored(); fillRoutes(); },
  envChanged() { if (A.tab === 'env') initEnv(); },
  qualityChanged() { mkView(); },
  volChanged() { A.snd.setVol({ master: A.set.volMaster / 100, engine: A.set.volEngine / 100, bell: A.set.volBell / 100, env: (A.set.volEnv === undefined ? 70 : A.set.volEnv) / 100 }); A.snd.bellType = A.set.bellType || 'electric'; },
  startScenario() { saveSession(); newSim(); if (A.view) A.view.buildShip(A.M); rebuildRun(); go('run'); A.sim.running = true; A.snd.init(); hdr(); A.hooks.chartsChanged(); }
});

if (castRole()) { // trang màn hình chiếu (TV / Pad): chỉ dựng khung tab 3 rồi nhận số liệu từ laptop
  rebuildModel(); newSim(); initRun(); A.tab = 'run'; $('#p-run').classList.add('on');
  startCastClient({ mkView: () => mkView(true) });
} else {
  applyScale(); rebuildModel(); loadObjs(); newSim();
  initShip(); initChart(); initRun(); initEnv(); initSet(); mkView(); A.hooks.volChanged();
  go('run'); initCast();
  restoreSessions(); initCharts();
}
// gốc tọa độ dời (bắt đầu bài mới / tàu đi xa): dựng lại cảnh 3D theo gốc mới
CS.originSubs.add(() => { if (A.view) { A.view.buildObjects(A.W); A.view.terrC = null; } });

// đồng hồ riêng của sóng: chạy nhanh gấp «Nhịp sóng và lắc» (Cài đặt, mặc định ×2) lần giờ bài; giờ bài, tốc độ tàu, dòng chảy không đổi
const wv = { sim: null, last: 0, wt: 0 };
let last = performance.now(), acc = 0, lastUi = 0, lastEns = -1e9, ensPos = null;
// giữ lưới độ sâu quanh tàu (±50 km, đủ cho radar 24 Hl) và địa hình 3D theo tàu
function keepWorld(ts) {
  const S = A.sim.S;
  if (ts - lastEns > 2000 || !ensPos || Math.hypot(S.x - ensPos[0], S.y - ensPos[1]) > 5000) {
    lastEns = ts; ensPos = [S.x, S.y]; ensureAround(S.x, S.y, 50000).then(() => { if (!A.sim.running) refreshDepth(); if (CS.provider.gen !== terrGen && A.W.objs.berths.length) { A.W.rebuild(); if (A.view) A.view.buildObjects(A.W); } });
    if (A.tab === 'run') { const keep = CS.frame.worldToMerc(S.x - 90000, S.y - 90000).concat(CS.frame.worldToMerc(S.x + 90000, S.y + 90000)); CS.provider.drop(keep); }
  }
  const v = A.view; if (!v) return;
  const far = !v.terrC || Math.hypot(S.x - v.terrC[0], S.y - v.terrC[1]) > v.terrD * 0.5;
  let fresh = false; if (CS.provider.gen !== terrGen && v.terrC) { const a = CS.frame.worldToMerc(v.terrC[0] - 26000, v.terrC[1] - 26000), b = CS.frame.worldToMerc(v.terrC[0] + 26000, v.terrC[1] + 26000); fresh = CS.provider.loadedSince(terrGen, [a[0], a[1], b[0], b[1]]); if (!fresh) terrGen = CS.provider.gen; }
  if (far || fresh) terrain();
}
function frame(ts) {
  requestAnimationFrame(frame);
  const dtR = Math.min(0.1, (ts - last) / 1000); last = ts; const s = A.sim;
  for (const v of CS.views) if (v.dirty && v.redraw && v.cv.offsetParent) v.redraw();
  const live = A.tab === 'run' || (castOn() && A.tab !== 'rep'); // đang chiếu: bài chạy ở mọi tab trừ Xem lại
  if (live || A.tab === 'chart') keepWorld(ts);
  if (live) {
    if (s.running && trapped()) { s.running = false; hdr(); showTrap(); }
    if (s.running) { acc += dtR * s.speed; let n = 0; while (acc >= DT && n < 90) { substep(); acc -= DT; n++; } if (n >= 90) acc = 0; if (checkOrigin()) hdr(); }
    if (A.view) {
      const ds = s.day0 + s.t, e = s.e;
      const segs = lineSegs3D(), trl = s.traffic ? s.traffic.list : [];
      A.view.setSegs(segs); A.view.setTraffic(trl);
      const aw = appWind(e, s.S);
      // vị trí và nhịp sóng vẽ tới đúng lúc này (phần giờ chưa đủ một bước 0,1 s thì nối tiếp theo tốc độ) nên hình không giật theo bước tính
      const S = s.S, tS = s.t + acc, sn = Math.sin(S.psi), cs = Math.cos(S.psi), vE = S.u * sn + S.v * cs + S.cE, vN = S.u * cs - S.v * sn + S.cN;
      if (wv.sim !== s) { wv.sim = s; wv.last = tS; } wv.wt += Math.max(0, tS - wv.last) * waveK(A.set); wv.last = tS;
      const st = { x: S.x + vE * acc, y: S.y + vN * acc, psi: S.psi + S.r * acc, delta: S.delta }, ve = { wt: wv.wt, awTo: aw.to, awKn: aw.kn, sunEl: sunEl(ds, A.env.light), sunAz: 2 * Math.PI * (ds / 86400), vis: e.vis, tide: e.tide, waveH: e.waveH, waveD: e.waveD, waveT: e.waveT, rain: e.rain, cloud: e.cloud, flash: e.flash, bolt: e.wx ? e.wx.bolt : null, wDir: e.wDir, wKn: e.wKn, t: tS, lights: s.lights, daySec: ds, spd: s.S.u, prop: s.S.n.reduce((a, b) => a + b, 0) / s.S.n.length / (A.M.nMax || 1) };
      A.view.update(st, runState.view, ve);
      A.view.anchors3D(s.anchors, s.h);
      if (A.tab === 'run' && !castHides3D()) A.view.render(runState.view === 'bridge' ? paneCvs() : null);
      castFrame(ts, { st, e: ve, segs, tr: trl, anchors: s.anchors, h: s.h });
    }
    if (s.wx) for (const ev of s.wx.takeEvents()) A.snd.thunder(ev.dist, s.speed);
    if (s.traffic) for (const ev of s.traffic.takeEvents()) A.snd.hornFar(ev.pat, Math.hypot(ev.x - s.S.x, ev.y - s.S.y)); // còi tàu khác (đổi hướng, sương mù)
    if (A.tab === 'run') consoleFrame(dtR);
    if (ts - lastUi > 150) { lastUi = ts; uiTick(A.tab === 'run'); $('#hdrClock').textContent = clock(s.day0 + s.t); $('#runBtn').textContent = s.running ? '⏸' : '▶'; $('#alarmBar').style.display = s.alarm ? 'block' : 'none'; const M = A.M; A.snd.engine(s.S.n.reduce((a, b) => a + Math.abs(b), 0) / M.nE / M.nMax); A.snd.weather(s.e.rain || 0, s.e.wKn || 0); }
  } else if (A.tab === 'rep') replayFrame(dtR);
  if (!live && A.snd.amb) A.snd.weather(0, 0);
  if (A.tab === 'rep') castIdle(ts, 'Laptop đang xem lại bài');
}
if (!castRole()) requestAnimationFrame(frame);
window.__A = A; window.__R = R; window.__W = windageState; window.__chartView = chartView; window.__CS = CS; window.__pdf = pdfTest; window.__sd = shipDrawTest;
