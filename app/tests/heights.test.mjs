// Đọc độ cao: nối chữ số bị nét cam (đường bình độ) cắt ngang, không nối chữ vào nét bờ; cờ nghi sai khi dựng núi
import test from 'node:test';
import assert from 'node:assert/strict';
import { bridgeLines, readHeights } from '../src/chartread/heights.js';
import { landElevation } from '../src/chartread/terrain.js';

const W = 60, H = 50;
const blank = () => ({ ink: new Uint8Array(W * H), dk: new Uint8Array(W * H), line: new Uint8Array(W * H) });
const rect = (a, x0, y0, x1, y1, v = 1) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) a[y * W + x] = v; };

test('nét cam cắt ngang thân chữ: nối lại', () => {
  const B = blank();
  rect(B.ink, 20, 5, 24, 15); rect(B.ink, 20, 18, 24, 30);   // thân số 1 bị cắt ở hàng 15–17
  rect(B.line, 10, 15, 40, 18);                               // nét cam nằm ngang đè lên
  const r = bridgeLines(B.ink, B.dk, B.line, W, H, 1);
  for (let y = 15; y < 18; y++) assert.equal(r.ink[y * W + 21], 1, 'điểm cam giữa hai mảnh thân thành mực');
  assert.equal(r.ink[16 * W + 12], 0, 'nét cam ngoài chữ giữ nguyên');
  assert.equal(B.ink[16 * W + 21], 0, 'không sửa mảng gốc');
});

test('nét cam nằm giữa chữ và nét bờ dài: không nối', () => {
  const B = blank();
  rect(B.ink, 20, 10, 24, 30);          // chữ
  rect(B.ink, 28, 0, 31, 50);           // nét bờ dài cả khung
  rect(B.line, 24, 0, 28, 50);          // nét cam chạy dọc giữa hai bên
  const r = bridgeLines(B.ink, B.dk, B.line, W, H, 1);
  for (let y = 10; y < 30; y++) for (let x = 24; x < 28; x++) assert.equal(r.ink[y * W + x], 0);
});

test('khối trống: không có độ cao', () => {
  const B = blank();
  assert.deepEqual(readHeights({ dk: B.dk, ink: B.ink, cls: new Uint8Array(W * H), line: B.line, w: W, h: H }, 1, () => ({ c: 'x', conf: 0, sim: 0 }), () => true), []);
});

test('dựng núi: số xa đất và cao bất thường bị nghi, số người dùng sửa thì không; đỉnh hòn ở chấm', () => {
  // lưới nửa độ phân giải 200 × 200 (tờ 400 × 400), một hòn tròn không có đường bình độ, chấm độ cao lệch tâm
  const W2 = 200, H2 = 200, n = W2 * H2, cls2 = new Uint8Array(n).fill(1), z0 = () => new Uint8Array(n);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) if (Math.hypot(x - 100, y - 100) < 50) cls2[y * W2 + x] = 3;
  const hts = [{ x: 220, y: 200, v: 40, kind: 0 }, { x: 20, y: 20, v: 30, kind: 0 }, { x: 180, y: 200, v: 2010, kind: 0 }, { x: 22, y: 380, v: 50, kind: 0, user: true }];
  const T = landElevation({ W2, H2, cls2, or2: z0(), thick2: z0(), thin2: z0(), white2: z0() }, hts, 2, 3, 1);
  assert.equal(hts[0].sus, undefined);
  assert.equal(hts[1].why, 'xa đất');
  assert.equal(hts[2].sus, true, 'số 2010 trên hòn nhỏ bị nghi');
  assert.equal(hts[3].sus, undefined);
  // đỉnh ở chỗ chấm (x = 220 trên tờ → 110 trên lưới), cao đúng số đọc
  let bi = -1; for (let i = 0; i < n; i++) if (T.E[i] > (bi < 0 ? -Infinity : T.E[bi])) bi = i;
  assert.ok(Math.abs((bi % W2) - 110) <= 3 && Math.abs(((bi / W2) | 0) - 100) <= 3, 'đỉnh tại ' + (bi % W2) + ',' + ((bi / W2) | 0));
  assert.ok(Math.abs(T.E[bi] - 40) < 4, 'cao ' + T.E[bi]);
});

test('hòn nhỏ mà cao (đá vôi): sườn dốc đứng ngay từ mép nước', () => {
  const W2 = 120, H2 = 120, n = W2 * H2, cls2 = new Uint8Array(n).fill(1), z0 = () => new Uint8Array(n);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) if (Math.hypot(x - 60, y - 60) < 10) cls2[y * W2 + x] = 3; // bán kính 10 ô = 40 m
  const hts = [{ x: 120, y: 120, v: 60, kind: 0 }];
  const T = landElevation({ W2, H2, cls2, or2: z0(), thick2: z0(), thin2: z0(), white2: z0() }, hts, 2, 3, 1);
  const e2 = T.E[60 * W2 + 60 + 8]; // cách mép nước 2 ô (8 m)
  assert.ok(e2 >= 3 + 0.25 * 57, 'cao ' + e2 + ' m ở 8 m trong bờ'); // dốc ≥ 2 : 1 ngay sát bờ
});
