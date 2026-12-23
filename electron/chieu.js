// Máy chủ nội bộ để chiếu cảnh 3D (Node thuần): phục vụ trang app cho cửa sổ TV (127.0.0.1) và Pad (mạng USB / Wi-Fi), đẩy số liệu qua EventSource.
// Mọi đường dẫn phải mang mã 6 số; gõ sai mã nhiều lần thì chặn địa chỉ đó một lúc. Không nhận lệnh điều khiển tàu từ mạng.
const http = require('http'), os = require('os'), crypto = require('crypto');

const VIRT = /vethernet|virtualbox|vmware|loopback|wsl|hyper-v|tailscale|zerotier|docker|bluetooth/i;
// địa chỉ laptop trong mạng nội bộ: [{ ip, ten: 'Wi-Fi' | 'Dây USB / mạng dây' }], Wi-Fi trước
function addresses(ifs = os.networkInterfaces()) {
  const out = []; for (const [name, list] of Object.entries(ifs)) for (const q of list || []) { if (q.internal || (q.family !== 'IPv4' && q.family !== 4) || VIRT.test(name) || q.address.startsWith('169.254.')) continue; out.push({ ip: q.address, ten: /wi-?fi|wlan|wireless|wlp/i.test(name) ? 'Wi-Fi' : 'Dây USB / mạng dây' }); }
  return out.sort((a, b) => (b.ten === 'Wi-Fi') - (a.ten === 'Wi-Fi'));
}

class CastServer {
  // html(): nội dung trang app; onChange(danh sách máy đang nối)
  constructor({ html, code, onChange }) { this.html = html; this.code = code || String(crypto.randomInt(100000, 1000000)); this.onChange = onChange || (() => {}); this.cl = new Map(); this.blobs = Object.create(null); this.state = null; this.bad = new Map(); this.srv = {}; this.sig = ''; this.timer = null; }
  listen(kind, host, port) { // kind: 'local' | 'lan'; cổng bận thì thử cổng kế tiếp
    if (this.srv[kind]) return Promise.resolve(this.srv[kind].address().port);
    return new Promise((ok, no) => {
      let tries = 0; const go = (p) => { const s = http.createServer((q, r) => { q.on('error', () => {}); r.on('error', () => {}); try { this.handle(q, r); } catch (e) { if (!r.headersSent) r.writeHead(400); r.end(); } }); // yêu cầu hỏng từ mạng không được làm văng app
        s.keepAliveTimeout = 60000; s.on('error', (e) => { if (e.code === 'EADDRINUSE' && p && tries++ < 20) go(p + 1); else no(e); }); s.listen(p, host, () => { this.srv[kind] = s; if (!this.timer) { this.timer = setInterval(() => this.tick(), 1000); if (this.timer.unref) this.timer.unref(); } ok(s.address().port); }); }; go(port);
    });
  }
  stop(kind) { const s = this.srv[kind]; if (!s) return; this.srv[kind] = null; const lan = kind === 'lan'; for (const [id, c] of this.cl) if (c.lan === lan) { c.res.end(); this.cl.delete(id); } s.close(); if (s.closeAllConnections) s.closeAllConnections(); this.changed(); }
  close() { this.stop('lan'); this.stop('local'); clearInterval(this.timer); this.timer = null; }
  list() { const now = Date.now(); return [...this.cl].map(([id, c]) => ({ id, tv: c.tv, no: c.no, ip: c.ip, fps: now - c.at < 6000 ? c.fps : null, w: c.w || 0, h: c.h || 0 })); }
  changed() { const s = JSON.stringify(this.list()); if (s !== this.sig) { this.sig = s; this.onChange(this.list()); } }
  tick() { for (const c of this.cl.values()) if (Date.now() - c.push > 1000) c.res.write(': \n\n'); this.changed(); } // giữ kết nối khi laptop chưa có số liệu mới
  push(str) { this.state = str; const d = 'data: ' + str + '\n\n', now = Date.now(); for (const c of this.cl.values()) { if (c.res.writableLength > 200000) continue; c.push = now; c.res.write(d); } } // máy nhận không kịp thì bỏ bớt gói, không dồn
  blob(name, ver, data) { if (!['ship', 'terr', 'objs'].includes(name)) return; this.blobs[name] = { ver, data: Buffer.isBuffer(data) ? data : typeof data === 'string' ? Buffer.from(data) : Buffer.from(data.buffer || data, data.byteOffset || 0, data.byteLength) }; }
  handle(q, r) {
    const ip = (q.socket.remoteAddress || '').replace('::ffff:', ''), lan = !!(this.srv.lan && q.socket.server === this.srv.lan) || ip !== '127.0.0.1', b = this.bad.get(ip), end = (c, t) => { r.writeHead(c, { 'content-type': 'text/plain; charset=utf-8' }); r.end(t); };
    if (b && b.n >= 20 && Date.now() - b.t < 60000) return end(429, 'Sai mã nhiều lần, thử lại sau một phút');
    const u = new URL(q.url, 'http://x'), m = /^\/(\d{6})(?:\/(.*))?$/.exec(u.pathname);
    if (!m || m[1] !== this.code) { if (m) this.bad.set(ip, { n: (b && Date.now() - b.t < 60000 ? b.n : 0) + 1, t: Date.now() }); return end(404, 'Sai địa chỉ — xem lại địa chỉ và mã ở nút «Chiếu 3D» trên laptop'); }
    const p = m[2] || '';
    if (p === '' && q.method === 'GET') { const cfg = JSON.stringify({ base: '/' + this.code + '/', tv: u.searchParams.has('tv') && !lan }); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' }); return r.end(this.html().replace('<head>', '<head><script>window.__CHIEU=' + cfg + '</script>')); }
    if (p === 'sse' && q.method === 'GET') {
      const id = String(u.searchParams.get('id') || '').replace(/[^\w-]/g, '').slice(0, 24); if (!id) return end(400, 'thiếu id');
      const old = this.cl.get(id); if (old) old.res.end(); if (!old && this.cl.size >= 6) return end(503, 'Đã đủ số màn hình');
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' }); q.socket.setNoDelay(true); r.write('retry: 1000\n\n');
      const used = new Set([...this.cl.values()].filter((c) => !c.tv).map((c) => c.no)); let no = 1; while (used.has(no)) no++; const c = { res: r, tv: id === 'tv' && !lan, no: old ? old.no : no, ip, lan, fps: null, at: 0, push: Date.now() }; this.cl.set(id, c);
      if (this.state) r.write('data: ' + this.state + '\n\n'); q.on('close', () => { if (this.cl.get(id) === c) { this.cl.delete(id); this.changed(); } }); return this.changed();
    }
    if (p.startsWith('d/') && q.method === 'GET') { const o = this.blobs[p.slice(2)]; if (!o || (u.searchParams.has('v') && +u.searchParams.get('v') !== o.ver)) return end(404, 'chưa có'); r.writeHead(200, { 'content-type': 'application/octet-stream', 'cache-control': 'no-store', 'content-length': o.data.length }); return r.end(o.data); }
    if (p === 'hi' && q.method === 'POST') { let s = ''; q.on('data', (d) => { s += d; if (s.length > 2000) q.destroy(); }); q.on('end', () => { try { const v = JSON.parse(s), c = this.cl.get(String(v.id)); if (c) { c.fps = Math.max(0, Math.min(999, Math.round(+v.fps || 0))); c.w = Math.round(+v.w || 0); c.h = Math.round(+v.h || 0); c.at = Date.now(); } } catch (e) { /* bỏ qua */ } r.writeHead(204); r.end(); }); return undefined; }
    return end(404, 'không có');
  }
}
module.exports = { CastServer, addresses };
