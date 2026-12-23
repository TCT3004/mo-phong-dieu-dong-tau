const { app, BrowserWindow, Menu, ipcMain, screen, powerSaveBlocker } = require('electron');
const fs = require('fs'), path = require('path'), { CastServer, addresses } = require('./chieu.js');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
let win = null, tvWin = null, tvId = null, srv = null, blocker = null;
const send = (v) => { if (win && !win.isDestroyed()) win.webContents.send('chieu:ev', v); };

// ---------- «Chiếu 3D» ----------
// màn hình ngoài: mọi màn hình trừ màn hình đang có cửa sổ chính
function displays() { const me = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()).id : null; return screen.getAllDisplays().filter((d) => d.id !== me).map((d) => ({ id: d.id, ten: d.label || '', w: Math.round(d.size.width * d.scaleFactor), h: Math.round(d.size.height * d.scaleFactor) })); }
const codeFile = () => path.join(app.getPath('userData'), 'chieu.json');
function server() {
  if (srv) return srv; let code = null; try { code = JSON.parse(fs.readFileSync(codeFile(), 'utf8')).code; } catch (e) { /* lần đầu */ }
  let html = null; srv = new CastServer({ html: () => html || (html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8')), code: /^\d{6}$/.test(code || '') ? code : null, onChange: (list) => send({ k: 'dev', list }) });
  if (srv.code !== code) try { fs.writeFileSync(codeFile(), JSON.stringify({ code: srv.code })); } catch (e) { /* bỏ qua */ } // giữ mã giữa các lần mở để Pad lưu được địa chỉ
  return srv;
}
function awake() { const on = !!(tvWin || (srv && srv.srv.lan)); if (on && blocker === null) blocker = powerSaveBlocker.start('prevent-display-sleep'); else if (!on && blocker !== null) { powerSaveBlocker.stop(blocker); blocker = null; } }
function closeTv() { const w = tvWin; tvWin = null; tvId = null; if (w && !w.isDestroyed()) w.destroy(); awake(); send({ k: 'tv', id: null }); }
async function openTv(id) {
  const d = screen.getAllDisplays().find((q) => q.id === id); if (!d) return { loi: 'Không thấy màn hình đó nữa' };
  if (tvWin) closeTv(); const port = await server().listen('local', '127.0.0.1', 0);
  // không nhận bàn phím để phím tắt điều động luôn ở laptop; luôn nằm trên để che thanh tác vụ của TV
  const w = new BrowserWindow({ ...d.bounds, show: false, frame: false, resizable: false, movable: false, focusable: false, skipTaskbar: true, backgroundColor: '#000000', title: 'Cảnh 3D', webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false } });
  tvWin = w; tvId = id; w.setAlwaysOnTop(true, 'screen-saver'); w.setBounds(d.bounds); w.once('ready-to-show', () => { if (!w.isDestroyed()) { w.showInactive(); w.setBounds(d.bounds); } });
  w.on('closed', () => { if (tvWin === w) { tvWin = null; tvId = null; awake(); send({ k: 'tv', id: null }); } }); w.webContents.on('render-process-gone', () => { if (tvWin === w) closeTv(); });
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); w.loadURL('http://127.0.0.1:' + port + '/' + srv.code + '/?tv=1'); awake(); send({ k: 'tv', id }); return { id };
}
const mine = (e) => win && e.sender === win.webContents;
ipcMain.handle('chieu:info', (e) => { if (!mine(e)) return null; const s = server(), lan = s.srv.lan; return { displays: displays(), tv: tvId, lan: lan ? { port: lan.address().port, code: s.code, ips: addresses() } : null, dev: s.list() }; });
ipcMain.handle('chieu:tv', (e, id) => { if (!mine(e)) return null; if (id === null) { closeTv(); return { id: null }; } return openTv(id).catch((err) => { closeTv(); return { loi: String(err.message || err) }; }); });
ipcMain.handle('chieu:lan', async (e, on) => { if (!mine(e)) return null; const s = server(); try { if (on) await s.listen('lan', '0.0.0.0', 8686); else s.stop('lan'); } catch (err) { return { loi: String(err.message || err) }; } awake(); return { on: !!on }; });
ipcMain.on('chieu:push', (e, s) => { if (mine(e) && srv) srv.push(s); });
ipcMain.on('chieu:blob', (e, name, ver, data) => { if (mine(e)) server().blob(name, ver, data); });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  const w = win = new BrowserWindow({ width: 1500, height: 950, backgroundColor: '#0B1116', title: 'Mô phỏng điều động tàu', webPreferences: { contextIsolation: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') } });
  w.maximize();
  w.loadFile('index.html');
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') w.setFullScreen(!w.isFullScreen()); });
  w.on('closed', () => { win = null; closeTv(); if (srv) srv.close(); app.quit(); });
  // rút dây TV: đóng cửa sổ chiếu ngay (Windows sẽ đẩy nó sang laptop che hết màn hình); đổi độ phân giải thì chỉnh lại cho kín
  screen.on('display-removed', (e, d) => { if (d.id === tvId) closeTv(); send({ k: 'man', displays: displays() }); });
  screen.on('display-added', () => send({ k: 'man', displays: displays() }));
  screen.on('display-metrics-changed', (e, d) => { if (tvWin && d.id === tvId) tvWin.setBounds(d.bounds); send({ k: 'man', displays: displays() }); });
});
app.on('window-all-closed', () => app.quit());
