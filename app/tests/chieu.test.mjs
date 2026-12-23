// Máy chủ nội bộ chiếu cảnh 3D (electron/chieu.js) — chạy thật trên 127.0.0.1
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRequire } from 'node:module';

const { CastServer, addresses } = createRequire(import.meta.url)('../../electron/chieu.js');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const get = (port, path, o = {}) => new Promise((ok, no) => { const q = http.request({ host: '127.0.0.1', port, path, method: o.method || 'GET', agent: false }, (r) => { const b = []; r.on('data', (d) => b.push(d)); r.on('end', () => ok({ code: r.statusCode, body: Buffer.concat(b), type: r.headers['content-type'] })); }); q.on('error', no); q.end(o.body); });
const sse = (port, path) => new Promise((ok, no) => { const q = http.get({ host: '127.0.0.1', port, path, agent: false }, (r) => { const s = { code: r.statusCode, txt: '', end: false, close: () => q.destroy() }; r.on('data', (d) => { s.txt += d; }); r.on('end', () => { s.end = true; }); r.on('error', () => { s.end = true; }); ok(s); }); q.on('error', no); });
async function up(kind = 'local') { let seen = []; const S = new CastServer({ html: () => '<html><head><title>x</title></head></html>', code: '123456', onChange: (l) => { seen = l; } }), port = await S.listen(kind, '127.0.0.1', 0); return { S, port, seen: () => seen }; }

test('trang chiếu: đúng mã thì có trang + cấu hình, sai mã thì 404; cửa sổ TV chỉ nhận từ máy này', async () => {
  const { S, port } = await up(); try {
    const a = await get(port, '/123456/?tv=1'); assert.equal(a.code, 200); assert.match(a.type, /text\/html/); assert.match(a.body.toString(), /window\.__CHIEU=\{"base":"\/123456\/","tv":true\}/);
    assert.equal((await get(port, '/999999/')).code, 404); assert.equal((await get(port, '/')).code, 404); assert.equal((await get(port, '/123456/../../etc/passwd')).code, 404); assert.equal((await get(port, '/123456/lenh', { method: 'POST', body: '{}' })).code, 404, 'không có đường nhận lệnh');
  } finally { S.close(); }
  const L = await up('lan'); try { assert.match((await get(L.port, '/123456/?tv=1')).body.toString(), /"tv":false/, 'máy trong mạng không nhận vai TV'); } finally { L.S.close(); }
});

test('gõ sai mã 20 lần thì chặn địa chỉ đó, kể cả khi gõ đúng', async () => {
  const { S, port } = await up(); try { for (let i = 0; i < 20; i++) assert.equal((await get(port, '/' + (200000 + i) + '/')).code, 404); assert.equal((await get(port, '/123456/')).code, 429); S.bad.get('127.0.0.1').t -= 61000; assert.equal((await get(port, '/123456/')).code, 200, 'một phút sau thì vào lại được'); } finally { S.close(); }
});

test('đẩy số liệu: vào sau vẫn có gói mới nhất, báo khung hình / giây, rời đi thì tự khỏi danh sách', async () => {
  const { S, port, seen } = await up(); try {
    S.push('{"a":1}'); const p = await sse(port, '/123456/sse?id=pad-1'); await wait(60); assert.match(p.txt, /data: \{"a":1\}\n\n/); S.push('{"a":2}'); await wait(60); assert.match(p.txt, /data: \{"a":2\}\n\n/);
    assert.equal(seen().length, 1); assert.equal(seen()[0].no, 1); assert.equal((await get(port, '/123456/hi', { method: 'POST', body: JSON.stringify({ id: 'pad-1', fps: 59.7, w: 2200, h: 1467 }) })).code, 204); assert.deepEqual([S.list()[0].fps, S.list()[0].w], [60, 2200]);
    assert.equal((await get(port, '/123456/hi', { method: 'POST', body: 'hỏng {' })).code, 204, 'gói hỏng không làm sập máy chủ');
    p.close(); await wait(80); assert.equal(seen().length, 0);
  } finally { S.close(); }
});

test('gói nặng theo số phiên bản, đúng từng byte; tên lạ thì bỏ', async () => {
  const { S, port } = await up(); try {
    const d = new Uint8Array(5000).map((_, i) => i * 7); S.blob('terr', 3, d); S.blob('ship', 1, '{"tàu":1}'); S.blob('khac', 1, 'x'); const r = await get(port, '/123456/d/terr?v=3'); assert.equal(r.code, 200); assert.ok(r.body.equals(Buffer.from(d)));
    assert.equal((await get(port, '/123456/d/terr?v=2')).code, 404); assert.equal((await get(port, '/123456/d/ship')).body.toString(), '{"tàu":1}'); assert.equal((await get(port, '/123456/d/khac')).code, 404); assert.equal((await get(port, '/123456/d/constructor')).code, 404);
  } finally { S.close(); }
});

test('yêu cầu hỏng, gói quá dài từ mạng: máy chủ vẫn sống', async () => {
  const { S, port } = await up(); try {
    assert.equal((await get(port, '//')).code, 400); await get(port, '/123456/hi', { method: 'POST', body: 'x'.repeat(200000) }).catch(() => 0); assert.equal((await get(port, '/123456/')).code, 200);
  } finally { S.close(); }
});

test('tối đa 6 màn hình; nối lại cùng tên thì giữ số; tắt máy chủ thì ngắt hết', async () => {
  const { S, port, seen } = await up(); const L = []; try {
    for (let i = 0; i < 6; i++) L.push(await sse(port, '/123456/sse?id=p' + i)); assert.deepEqual(S.list().map((c) => c.no), [1, 2, 3, 4, 5, 6]); assert.equal((await get(port, '/123456/sse?id=p9')).code, 503);
    L.push(await sse(port, '/123456/sse?id=p2')); await wait(60); assert.equal(S.list().length, 6); assert.equal(S.list().find((c) => c.id === 'p2').no, 3);
  } finally { S.close(); } await wait(60); assert.equal(seen().length, 0); assert.ok(L.every((p) => p.end)); await assert.rejects(get(port, '/123456/'));
});

test('cổng bận thì sang cổng kế tiếp', async () => {
  const A = await up(), B = new CastServer({ html: () => '', code: '111111' }); try { const p = await B.listen('lan', '127.0.0.1', A.port); assert.ok(p > A.port && p <= A.port + 20); } finally { A.S.close(); B.close(); }
});

test('địa chỉ cho Pad: dây trước, Wi-Fi sau, bỏ mạng ảo và địa chỉ tự cấp', () => {
  const q = (address, internal = false) => [{ address, family: 'IPv4', internal }], L = addresses({ 'Wi-Fi': q('192.168.1.7'), 'vEthernet (WSL)': q('172.20.0.1'), Loopback: q('127.0.0.1', true), 'Ethernet 3': q('192.168.42.10'), 'Ethernet 2': q('169.254.3.3'), 'VirtualBox Host-Only': q('192.168.56.1') });
  assert.deepEqual(L, [{ ip: '192.168.42.10', ten: 'Dây USB / mạng dây' }, { ip: '192.168.1.7', ten: 'Wi-Fi' }]);
});
