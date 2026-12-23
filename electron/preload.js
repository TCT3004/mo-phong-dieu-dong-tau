// Cầu nối hẹp cho cửa sổ chính: chỉ các việc của «Chiếu 3D» (xem main.js, chieu.js)
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mpChieu', {
  info: () => ipcRenderer.invoke('chieu:info'),
  tv: (id) => ipcRenderer.invoke('chieu:tv', id), // mở cửa sổ chiếu ở màn hình id; null = tắt
  lan: (on) => ipcRenderer.invoke('chieu:lan', !!on), // bật / tắt máy chủ cho Pad
  push: (s) => ipcRenderer.send('chieu:push', s),
  blob: (name, ver, data) => ipcRenderer.send('chieu:blob', name, ver, data),
  on: (cb) => { ipcRenderer.on('chieu:ev', (e, v) => cb(v)); }
});
