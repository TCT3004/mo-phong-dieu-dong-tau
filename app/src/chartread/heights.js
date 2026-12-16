// Đọc độ cao (chữ đứng) trên hải đồ raster: số có chấm «•» = độ cao đỉnh (chấm ở trái / phải / trên / dưới / chéo, chấm = vị trí đỉnh),
// số trong ngoặc «(42)», «(3.4)» = độ cao cả hòn / đá nổi. Chữ số đứng nhận dạng bằng mẫu dựng từ hải đồ thật (`classifyUpright`),
// có lớp «x» (chữ cái, ký hiệu) để không đọc tên hòn thành số; số sát tên hòn vẫn đọc (tách theo khoảng trống).
import { label } from './img.js';
import { INK } from './digits.js';

// thành phần mực → chữ (glyph), chấm tròn, chấm nhỏ (dấu thập phân). Không giãn mực (hai chữ sát nhau như «88» không dính);
// mảnh vỡ của một chữ (chồng nhau theo chiều ngang, hở dọc ≤ 3 điểm ảnh) gộp lại; chấm tròn không gộp vào chữ (chấm đỉnh ngay trên / dưới số)
function parts(ink, w, h, k) {
  const { lab, n, st } = label(ink, w, h, true), Cm = [], D = [], S = [];
  for (let i = 1; i < n; i++) {
    const x0 = st[i * 5], y0 = st[i * 5 + 1], x1 = st[i * 5 + 2] + 1, y1 = st[i * 5 + 3] + 1, dw = x1 - x0, dh = y1 - y0, ar = st[i * 5 + 4];
    const dot = dw >= 3 * k && dw <= 9 * k && dh >= 3 * k && dh <= 9 * k && ar > 0.6 * dw * dh && Math.abs(dw - dh) <= 2 * k && !(ar >= 0.97 * dw * dh && dw >= 6 * k); // ô vuông đặc (nhà) không phải chấm
    if (dot) D.push({ x: x0 + dw / 2, y: y0 + dh / 2, r: (dw + dh) / 4, x0, y0, x1, y1 });
    if (dw >= 2.5 * k && dw <= 6 * k && dh >= 2.5 * k && dh <= 6 * k && Math.abs(dw - dh) <= 1.5 * k && ar > 0.55 * dw * dh) S.push({ x: x0 + dw / 2, y: y0 + dh / 2, x0, y0, x1, y1 });
    if (!dot && dh <= 40 * k && dw <= 34 * k) Cm.push({ ids: [i], x0, y0, x1, y1 });
  }
  Cm.sort((a, b) => a.x0 - b.x0);
  const par = Cm.map((_, i) => i), f = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  for (let i = 0; i < Cm.length; i++) for (let j = i + 1; j < Cm.length && Cm[j].x0 < Cm[i].x1; j++) {
    const a = Cm[i], b = Cm[j], ov = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), vg = Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1);
    if (ov >= 0.5 * Math.min(a.x1 - a.x0, b.x1 - b.x0) && vg <= 3 * k && Math.max(a.y1, b.y1) - Math.min(a.y0, b.y0) <= 34 * k) par[f(j)] = f(i);
  }
  const M = new Map(); Cm.forEach((c, i) => { const r = f(i); const m = M.get(r); if (!m) M.set(r, { ids: c.ids.slice(), x0: c.x0, y0: c.y0, x1: c.x1, y1: c.y1 }); else { m.ids.push(...c.ids); m.x0 = Math.min(m.x0, c.x0); m.y0 = Math.min(m.y0, c.y0); m.x1 = Math.max(m.x1, c.x1); m.y1 = Math.max(m.y1, c.y1); } });
  // mảnh vỡ nằm cạnh nhau (hở ≤ 2 điểm ảnh, chồng đứng) mà gộp lại vẫn hẹp như một chữ (rộng ≤ 0,75 cao) → một chữ (số «4» đứt nét)
  const L2 = [...M.values()].sort((a, b) => a.x0 - b.x0);
  for (let i = 0; i < L2.length; i++) { const a = L2[i]; if (!a) continue;
    for (let j = i + 1; j < L2.length; j++) { const b = L2[j]; if (!b) continue; if (b.x0 - a.x1 > 2 * k) break;
      const ov = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0), uw = Math.max(a.x1, b.x1) - a.x0, uh = Math.max(a.y1, b.y1) - Math.min(a.y0, b.y0);
      const whole = (q) => q.x1 - q.x0 < 0.4 * (q.y1 - q.y0) && q.y1 - q.y0 >= 0.9 * uh; // chữ hẹp trọn vẹn («1», ngoặc) không nhận mảnh vụn; hai nửa hẹp đủ cao (số 0 mờ đứt hai bên) thì gộp
      if (ov >= 0.5 * Math.min(a.y1 - a.y0, b.y1 - b.y0) && uw <= 0.75 * uh && uh <= 34 * k && uh <= 1.1 * Math.max(a.y1 - a.y0, b.y1 - b.y0) && (whole(a) === whole(b))) { a.ids.push(...b.ids); a.x1 = Math.max(a.x1, b.x1); a.y0 = Math.min(a.y0, b.y0); a.y1 = Math.max(a.y1, b.y1); L2[j] = null; } } }
  const G = [];
  for (const g of L2.filter(Boolean)) { const gw = g.x1 - g.x0, gh = g.y1 - g.y0; if (gh >= 10 * k && gh <= 34 * k && gw >= 2 * k && gw <= 30 * k) { g.id = new Set(g.ids); G.push(g); } }
  return { G, lab, D, S };
}

// gom chữ cùng hàng thành từ: khoảng hở ≤ 0,6 chiều cao (chữ đứng số «1» có lề rộng), chồng đứng ≥ 55 %, cao tương đương (ngoặc cao hơn)
function words(G, k) {
  G.sort((a, b) => a.x0 - b.x0);
  const par = G.map((_, i) => i), f = (i) => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
  const cell = 64, grid = new Map();
  G.forEach((g, i) => { const key = ((g.x0 / cell) | 0) + ',' + ((g.y0 / cell) | 0); if (!grid.has(key)) grid.set(key, []); grid.get(key).push(i); });
  G.forEach((g, i) => {
    const cx = (g.x1 / cell) | 0, cy = (g.y0 / cell) | 0, ha = g.y1 - g.y0; let best = -1, bg = 1e9;
    for (let gx = cx - 1; gx <= cx + 1; gx++) for (let gy = cy - 1; gy <= cy + 1; gy++) for (const j of grid.get(gx + ',' + gy) || []) {
      if (j === i) continue; const q = G[j], gap = q.x0 - g.x1, hb = q.y1 - q.y0;
      if (q.x0 <= g.x0 || gap < -2 * k || gap > 0.6 * Math.max(ha, hb) + 2 * k) continue;
      const ov = Math.min(g.y1, q.y1) - Math.max(g.y0, q.y0);
      if (ov < 0.55 * Math.min(ha, hb) || Math.min(ha, hb) < 0.55 * Math.max(ha, hb)) continue;
      if (gap < bg) { bg = gap; best = j; }
    }
    if (best >= 0) par[f(best)] = f(i);
  });
  const T = new Map(); G.forEach((g, i) => { const r = f(i); if (!T.has(r)) T.set(r, []); T.get(r).push(g); });
  return [...T.values()].map((gs) => { gs.sort((a, b) => a.x0 - b.x0); return { g: gs, x0: Math.min(...gs.map((q) => q.x0)), y0: Math.min(...gs.map((q) => q.y0)), x1: Math.max(...gs.map((q) => q.x1)), y1: Math.max(...gs.map((q) => q.y1)) }; });
}

// ảnh độ đậm của một chữ (chỉ nét thuộc thành phần đó)
export function glyphImg(g, lab, dk, w) {
  const gw = g.x1 - g.x0, gh = g.y1 - g.y0, im = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const o = (y + g.y0) * w + x + g.x0; if (g.id.has(lab[o])) im[y * gw + x] = dk[o]; }
  return { im, w: gw, h: gh };
}
// chữ dính ngoặc (thường gặp: «6)», «(4»): chữ rộng hơn 0,66 chiều cao thì cắt ở cột ít mực nhất trong khoảng 30–70 % bề rộng; mảnh còn rộng hơn chiều cao thì cắt tiếp
function splitGlyph(gl, depth = 0) {
  const { im, w, h } = gl;
  if (depth > 1 || w <= (depth ? 1.0 : 0.66) * h) return [gl];
  const col = new Int32Array(w); let mx = 0; for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) if (im[y * w + x] > INK) col[x]++; if (col[x] > mx) mx = col[x]; }
  let cut = -1, cm = 1e9; for (let x = Math.floor(0.3 * w); x <= Math.ceil(0.7 * w); x++) if (col[x] < cm) { cm = col[x]; cut = x; }
  if (cut <= 0 || cut >= w - 1 || cm > 0.3 * mx) return [gl];
  const part = (a, b) => { let r0 = h, r1 = -1; for (let y = 0; y < h; y++) for (let x = a; x < b; x++) if (im[y * w + x] > INK) { if (y < r0) r0 = y; r1 = y; } if (r1 < 0) return null;
    const ww = b - a, hh = r1 - r0 + 1, o = new Float32Array(ww * hh); for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) o[y * ww + x] = im[(y + r0) * w + x + a];
    return { im: o, w: ww, h: hh, x0: gl.x0 + a, x1: gl.x0 + b, y0: gl.y0 + r0, y1: gl.y0 + r1 + 1 }; };
  const L = part(0, cut), R = part(cut, w); if (!L || !R || L.h < 0.5 * h || R.h < 0.5 * h) return [gl];
  return [...splitGlyph(L, depth + 1), ...splitGlyph(R, depth + 1)];
}
// độ nghiêng nét của một từ (hiệp phương sai x–y / phương sai y của điểm mực, trừ nét ngang): chữ đo sâu nghiêng ≈ 0,3, chữ đứng ≈ 0
function skew(W, lab, dk, w) {
  let n = 0, sx = 0, sy = 0, sxy = 0, syy = 0;
  for (const g of W.g) for (let y = g.y0; y < g.y1; y++) for (let x = g.x0; x < g.x1; x++) { const o = y * w + x; if (!g.id.has(lab[o]) || dk[o] <= INK) continue; const cx = x - (g.x0 + g.x1) / 2, cy = y - (g.y0 + g.y1) / 2; n++; sx += cx; sy += cy; sxy += cx * cy; syy += cy * cy; }
  if (n < 10) return 0; const vy = syy / n - (sy / n) ** 2; return vy > 1e-6 ? -(sxy / n - (sx / n) * (sy / n)) / vy : 0;
}

// số «1» dính nét bờ / đường bình độ (thành phần lớn nên không thành chữ): thân dọc đủ cao ngay sát trái / phải đoạn số,
// không kéo dài lên / xuống quá hàng chữ (không phải đường kẻ dài)
// số 1 của hải đồ có mỏ trên bên trái, chân không có gì lòi sang trái — phân biệt với vạch đứt, «)» và «|»
// on(x, y) → mực của chính chữ; cam(x, y) → nét cam đè; khung chữ hàng [y0, y1); sl = mép trái thân.
// Có mỏ: mực ở nửa trên lòi sang trái thân ≥ 0,12 chiều cao; hoặc mỏ bị nét cam che (thân có gờ trái ở nửa trên + nét cam ngay bên trái)
function hasFlag(on, cam, y0, y1, sl, noBot = false) {
  const hh = y1 - y0, d = Math.max(2, Math.round(0.12 * hh)), lx = sl - Math.round(0.3 * hh);
  let top = 0, bot = 0, prot = 0, lin = 0;
  for (let y = y0; y < y1; y++) {
    if (y < y0 + 0.45 * hh) { for (let x = lx; x <= sl - d; x++) { if (on(x, y)) top++; else if (cam(x, y)) lin++; } if (on(sl - 1, y) || on(sl - 2, y)) prot++; }
    else if (y >= y0 + 0.75 * hh) for (let x = lx; x <= sl - d; x++) if (on(x, y)) bot++;
  }
  return (top >= 2 || (prot >= 2 && lin >= 3)) && (noBot || bot <= 1);
}
// ảnh chữ r (im, w, h, x0, y0 trong khối, id = nhãn mảnh mực) có thân dọc + mỏ số 1; ngoài khung chữ chỉ tính mực cùng mảnh và nét cam
function stemFlag(r, B) {
  const own = (x, y) => x >= 0 && y >= 0 && x < r.w && y < r.h && r.im[y * r.w + x] > INK;
  const at = (x, y) => { const X = r.x0 + x, Y = r.y0 + y; return !B || X < 0 || Y < 0 || X >= B.w || Y >= B.h ? -1 : Y * B.w + X; };
  const on = (x, y) => { if (own(x, y)) return true; const j = at(x, y); return j >= 0 && !!r.id && !!B.ink[j] && r.id.has(B.lab[j]); };
  const cam = (x, y) => { const j = at(x, y); return j >= 0 && !!B.line && !!B.line[j] && !B.ink[j]; };
  let sl = -1;
  for (let x = 0; x < r.w && sl < 0; x++) { let n = 0; for (let y = 0; y < r.h; y++) if (own(x, y)) n++; if (n >= 0.6 * r.h) sl = x; }
  if (sl < 0) return false;
  // thân nối dài lên trên và xuống dưới (mực hoặc nét cam ngay sát) là một đoạn của nét đường / khung, không phải số 1
  let sr = sl; while (sr + 1 < r.w) { let n = 0; for (let y = 0; y < r.h; y++) if (own(sr + 1, y)) n++; if (n < 0.6 * r.h) break; sr++; }
  const cont = (y0, y1) => { let c = 0; for (let x = sl; x <= sr; x++) { let hit = false; for (let y = y0; y <= y1 && !hit; y++) { const j = at(x, y); hit = j >= 0 && (!!B.ink[j] || (!!B.line && !!B.line[j])); } if (hit) c++; } return c >= 0.5 * (sr - sl + 1); };
  if (B && cont(-3, -1) && cont(r.h, r.h + 2)) return false;
  return hasFlag(on, cam, 0, r.h, sl);
}
function stemAt(ink, line, lab, w, h, xa, xb, y0, y1, k) {
  // thân: cột mực (kể cả đoạn bị nét cam chạy dọc đè lên) cao ≥ 0,82 chiều cao chữ, mực thật ≥ 0,18
  const hh = y1 - y0, cnt = (x, a, b, L) => { let c = 0; for (let y = Math.max(0, a); y < Math.min(h, b); y++) if (ink[y * w + x] || (L && line && line[y * w + x])) c++; return c; };
  const col = (x) => cnt(x, y0, y1, true) >= 0.82 * hh && cnt(x, y0, y1, false) >= 0.18 * hh;
  let best = null;
  for (let x = Math.max(0, xa); x < Math.min(w, xb); x++) {
    if (!col(x)) continue;
    let x1 = x; while (x1 + 1 < Math.min(w, xb) && col(x1 + 1)) x1++;
    const sw = x1 - x + 1; if (sw >= 1.5 * k && sw <= 0.3 * hh) {
      let out = 0; for (let xx = x; xx <= x1; xx++) out = Math.max(out, cnt(xx, y0 - Math.round(0.35 * hh), y0 - 2), cnt(xx, y1 + 2, y1 + Math.round(0.35 * hh)));
      // mỏ phải liền với đầu thân (không lấy nhầm mực của chữ số bên cạnh); thân thẳng cột nên không cần xét chân (nét bờ có thể dính chân)
      let own = 0; for (let y = y0; y < y0 + 0.3 * hh && !own; y++) for (let xx = x; xx <= x1 && !own; xx++) if (ink[y * w + xx]) own = lab[y * w + xx];
      const ok = (xx, yy) => xx >= 0 && xx < w && yy >= 0 && yy < h;
      if (own && out < 0.25 * hh && hasFlag((xx, yy) => ok(xx, yy) && !!ink[yy * w + xx] && lab[yy * w + xx] === own, (xx, yy) => ok(xx, yy) && !!line && !!line[yy * w + xx] && !ink[yy * w + xx], y0, y1, x, true)) best = { x0: x, x1: x1 + 1 };
    }
    x = x1;
  }
  return best;
}
// chấm gần một từ: trong vùng nở 1,3 chiều cao chữ sang hai bên, 1,5 lên trên / xuống dưới; khoảng cách theo mép khung
function dotDist(W, d, hh) {
  const dx = d.x < W.x0 ? W.x0 - d.x : d.x > W.x1 ? d.x - W.x1 : 0, dy = d.y < W.y0 ? W.y0 - d.y : d.y > W.y1 ? d.y - W.y1 : 0;
  if (dx === 0 && dy === 0) return -1;
  if (dx > 1.3 * hh || dy > 1.5 * hh) return -1;
  return Math.hypot(dx, dy * 1.2);
}

// đọc một từ thành các đoạn số: [{ txt, a, b (chỉ số chữ), paren }]
function parseWord(W, C, S, hh) {
  const g = W.g, out = []; let cur = null;
  const flush = () => { if (cur && cur.txt && !cur.bad) out.push(cur); cur = null; };
  for (let i = 0; i < g.length; i++) {
    const c = C[i].c, gapL = i ? g[i].x0 - g[i - 1].x1 : 1e9;
    if (cur && gapL > 0.6 * hh) flush();
    // số dính liền chữ cái (không có khoảng trống) là một phần của tên / ghi chú, không phải độ cao
    const let0 = i && C[i - 1].c === 'x' && g[i - 1].y1 - g[i - 1].y0 >= 0.8 * hh; // chữ cái cỡ chữ (không phải mẩu nét vụn)
    if (c === '|') { flush(); continue; } // vạch đứng không phải số 1 (vạch đứt, nét đường) — chỉ ngắt số
    if (c === 'x') { if (cur && gapL < 0.25 * hh && g[i].y1 - g[i].y0 >= 0.8 * hh) cur.bad = true; flush(); continue; }
    if (!cur && let0 && gapL < 0.25 * hh) { cur = { txt: '', a: i, b: i, open: false, bad: true }; }
    if (c === '(') { flush(); cur = { txt: '', a: i, b: i, open: true, glued: !!(let0 && gapL < 0.25 * hh) }; continue; }
    if (c === ')') { if (cur && cur.open && cur.txt) { cur.close = true; cur.b = i; } flush(); continue; }
    if (!cur) cur = { txt: '', a: i, b: i, open: false };
    // dấu thập phân: chấm nhỏ sát chân, giữa chữ trước và chữ này
    if (cur.txt && i && cur.txt.indexOf('.') < 0 && S.some((s) => s.x0 >= g[i - 1].x1 - 1 && s.x1 <= g[i].x0 + 1 && s.y > W.y0 + 0.65 * hh && s.y < W.y1 + 2)) cur.txt += '.';
    cur.txt += c; cur.b = i;
  }
  flush();
  // dấu chấm lẻ không thành dạng «d.d» (vệt bẩn giữa hai chữ số) thì bỏ
  for (const s of out) if (s.txt.indexOf('.') >= 0 && !/^\d{1,3}\.\d$/.test(s.txt)) s.txt = s.txt.replace('.', '');
  // ngoặc dính chữ cái phía trước với số nhỏ là đặc tính đèn («Fl.R(2)»), không phải độ cao; tên hòn dính ngoặc («Cặp(52)») vẫn đọc
  for (const s of out) if (s.glued && /^\d$/.test(s.txt)) s.bad = true;
  return out.filter((s) => !s.bad && /^\d{1,4}(\.\d)?$/.test(s.txt)).map((s) => ({ ...s, paren: !!(s.open && s.close) }));
}

// đọc độ cao trong một khối. B = { dk, ink, cls, w, h, line? (nét màu, để nối chữ bị nét đè cắt) }; classify(img, w, h) → { c: '0'..'9' | '(' | ')' | 'x', sim }; inCore(x, y)
// collect (tùy chọn, cho công cụ dựng mẫu): nhận mọi chữ của từ ứng viên
// nét cam (đường bình độ) vẽ đè cắt ngang chữ số: điểm ảnh nét cam có mực đen ở cả hai phía (dọc / ngang / chéo), đoạn cam giữa hai
// phía ngắn (≤ 6k) → coi là mực (nối lại chữ bị cắt). Chỉ nối khi hai mảnh gộp lại vẫn cỡ một chữ (không nối chữ vào nét bờ / chữ bên cạnh).
// Trả { ink, dk } mới (không sửa mảng gốc)
export function bridgeLines(ink, dk, line, w, h, k) {
  const ink2 = ink.slice(), dk2 = dk.slice(), mx = Math.max(3, Math.round(6 * k)), DIR = [[1, 0], [0, 1], [1, 1], [1, -1]];
  const { lab, n, st } = label(ink, w, h, true), par = new Int32Array(n), bx = new Int32Array(n * 4);
  for (let i = 0; i < n; i++) { par[i] = i; bx.set([st[i * 5], st[i * 5 + 1], st[i * 5 + 2] + 1, st[i * 5 + 3] + 1], i * 4); }
  const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
  const join = (a, b) => { a = find(a); b = find(b); if (a === b) return true;
    const x0 = Math.min(bx[a * 4], bx[b * 4]), y0 = Math.min(bx[a * 4 + 1], bx[b * 4 + 1]), x1 = Math.max(bx[a * 4 + 2], bx[b * 4 + 2]), y1 = Math.max(bx[a * 4 + 3], bx[b * 4 + 3]);
    if (y1 - y0 > 34 * k || x1 - x0 > 30 * k) return false; par[b] = a; bx.set([x0, y0, x1, y1], a * 4); return true; };
  const walk = (x, y, dx, dy) => { for (let s = 1; s <= mx; s++) { const xx = x + dx * s, yy = y + dy * s; if (xx < 0 || yy < 0 || xx >= w || yy >= h) return null; const j = yy * w + xx;
    if (ink[j]) return [s, lab[j]]; if (!line[j]) return null; } return null; };
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (ink[i] || !line[i]) continue;
    for (const [dx, dy] of DIR) { const a = walk(x, y, dx, dy); if (!a) continue; const b = walk(x, y, -dx, -dy); if (b && a[0] + b[0] <= mx && join(a[1], b[1])) { ink2[i] = 1; dk2[i] = 255; break; } } }
  return { ink: ink2, dk: dk2 };
}
export function readHeights(B, k, classify, inCore, collect) {
  const { cls, w, h } = B, { ink, dk } = B.line ? bridgeLines(B.ink, B.dk, B.line, w, h, k) : B, { G, lab, D, S } = parts(ink, w, h, k), Wd = words(G, k), hts = [];
  const BB = { ink, line: B.line, lab, w, h };
  const isLand = (x, y, r) => { let c = 0, n = 0; for (let yy = Math.max(0, y - r); yy <= Math.min(h - 1, y + r); yy++) for (let xx = Math.max(0, x - r); xx <= Math.min(w - 1, x + r); xx++) { n++; if (cls[yy * w + xx] === 3) c++; } return c > 0.15 * n; };
  // chấm đỉnh dùng được: nằm trên đất, không thuộc đường chấm chấm (≥ 2 chấm khác trong 14 điểm ảnh)
  const okDot = D.map((d) => { let nb = 0; for (const e of D) if (e !== d && Math.hypot(e.x - d.x, e.y - d.y) < 14 * k) nb++; return nb < 2 && isLand(Math.round(d.x), Math.round(d.y), Math.round(6 * k)); });
  // ứng viên: từ có chấm tròn gần, hoặc chữ đầu / cuối dạng ngoặc (hẹp, cao hơn chữ giữa)
  const cand = [];
  for (const W of Wd) {
    if (W.g.length > 30) continue;
    const hs = W.g.map((q) => q.y1 - q.y0).sort((a, b) => a - b), hh = hs[hs.length >> 1];
    // chiều cao chữ số tham chiếu: trung vị các chữ không hẹp (bỏ ngoặc, «1»)
    const hw = W.g.filter((q) => q.x1 - q.x0 >= 0.4 * (q.y1 - q.y0)).map((q) => q.y1 - q.y0).sort((a, b) => a - b), hmin = hw.length ? hw[hw.length >> 1] : hs[0];
    const pl = (q) => (q.x1 - q.x0) < 0.5 * (q.y1 - q.y0) && q.y1 - q.y0 > 1.08 * hmin;
    const paren = W.g.length >= 3 && (pl(W.g[0]) || pl(W.g[W.g.length - 1]));
    // ngoặc dính cả hai đầu («(9» «7)»): chữ đầu / cuối rộng, từ ngắn
    const wide = (q) => q.x1 - q.x0 > 0.75 * (q.y1 - q.y0);
    const pw = !paren && W.g.length <= 4 && (wide(W.g[0]) || wide(W.g[W.g.length - 1]));
    const dots = D.map((d, j) => [okDot[j] ? dotDist(W, d, hh) : -1, j]).filter((p) => p[0] >= 0);
    if (!paren && !pw && !dots.length) continue;
    cand.push({ W, hh, hmin, dots });
  }
  const used = new Set(), found = [];
  for (const c of cand) {
    const W0 = c.W; if (Math.abs(skew(W0, lab, dk, w)) > 0.13) continue; // chữ nghiêng (số đo sâu, tên luồng)
    // chỉ tách chữ dính ở số trong ngoặc: có «(» đầu mà chữ cuối rộng (dính «)»), hoặc có «)» cuối mà chữ đầu rộng (dính «(»)
    const gi = W0.g.map((g) => Object.assign(glyphImg(g, lab, dk, w), { x0: g.x0, x1: g.x1, y0: g.y0, y1: g.y1, id: g.id })), n = gi.length;
    const pl = (q) => q.w < 0.5 * q.h && q.h > 1.08 * c.hmin, gl = [];
    const par0 = n >= 2 && (pl(gi[0]) || pl(gi[n - 1]));
    // thử tách chữ đầu / cuối rộng: mảnh trái là «(» / mảnh phải là «)» thì nhận cách tách
    const tryEnd = (q, left) => { if (q.w <= 0.66 * q.h) return null; const P = splitGlyph(q); if (P.length < 2) return null; const e = left ? P[0] : P[P.length - 1], o = left ? P[1] : P[P.length - 2]; if (e.h < 1.08 * o.h) return null; const r = classify(e.im, e.w, e.h); return r.c === (left ? '(' : ')') && r.conf >= 0.8 ? P : null; }; // ngoặc cao hơn chữ số
    gi.forEach((q, i) => {
      if (par0 && !pl(q) && q.h > 1.08 * c.hmin) { gl.push(...splitGlyph(q)); return; }
      if (!par0 && (i === 0 || i === n - 1)) { const P = (i === 0 && tryEnd(q, true)) || (i === n - 1 && tryEnd(q, false)); if (P) { gl.push(...P); return; } }
      gl.push(q);
    });
    const W = Object.assign({}, W0, { g: gl });
    const hd = Math.min(...gl.map((q) => q.h));
    const C = gl.map((r) => { const q = classify(r.im, r.w, r.h); if (collect) collect(r, q, W, r); // «ngoặc» thấp bằng chữ số là số 1 (ngoặc thật cao hơn chữ số)
      if ((q.c === '(' || q.c === ')') && r.h <= 1.06 * hd && r.w < 0.45 * r.h && q.sim >= 0.75) return stemFlag(r, BB) ? { c: '1', conf: q.conf, sim: q.sim } : { c: '|', conf: 0, sim: 0 };
      if (q.c !== 'x' && (q.conf < 0.8 || q.sim < 0.75)) return { c: 'x', conf: q.conf, sim: q.sim };
      return q; });
    // số «1» bị nét bờ / đường bình độ đè làm méo: thân dọc hẹp, cao bằng chữ số, sát một chữ số và không sát chữ cái
    const isStem = (r) => { if (r.w > 0.35 * r.h || r.h < 0.85 * c.hmin) return false; let mx = 0; for (let x = 0; x < r.w; x++) { let n = 0; for (let y = 0; y < r.h; y++) if (r.im[y * r.w + x] > INK) n++; if (n > mx) mx = n; } return mx >= 0.8 * r.h; };
    const dig = (i) => i >= 0 && i < C.length && /\d/.test(C[i].c), gap = (i, j) => gl[j].x0 - gl[i].x1;
    for (let i = 0; i < C.length; i++) if (C[i].c === 'x' && isStem(gl[i])) {
      const L = i > 0 ? gap(i - 1, i) : 1e9, R = i < C.length - 1 ? gap(i, i + 1) : 1e9;
      const nearDig = (dig(i - 1) && L <= 0.6 * c.hh) || (dig(i + 1) && R <= 0.6 * c.hh), nearLet = (i > 0 && C[i - 1].c === 'x' && L < 0.25 * c.hh) || (i < C.length - 1 && C[i + 1].c === 'x' && R < 0.25 * c.hh);
      if (nearDig && !nearLet && stemFlag(gl[i], BB)) C[i] = { c: '1', conf: 0.8, sim: 0.75 };
    }
    for (const s of parseWord(W, C, S, c.hh)) {
      let sx0 = W.g[s.a].x0, sx1 = W.g[s.b].x1; const sy0 = Math.min(...W.g.slice(s.a, s.b + 1).map((q) => q.y0)), sy1 = Math.max(...W.g.slice(s.a, s.b + 1).map((q) => q.y1));
      if (!s.paren && s.a === 0) { const st = stemAt(ink, B.line, lab, w, h, Math.round(sx0 - 0.7 * c.hh), sx0 - 1, sy0, sy1, k); if (st) { s.txt = '1' + s.txt; sx0 = st.x0; } }
      if (!s.paren && s.b === W.g.length - 1 && s.txt.indexOf('.') < 0) { const st = stemAt(ink, B.line, lab, w, h, sx1 + 1, Math.round(sx1 + 0.7 * c.hh), sy0, sy1, k); if (st) { s.txt += '1'; sx1 = st.x1; } }
      if (s.txt.length > 1 && s.txt[0] === '0' && s.txt[1] !== '.') continue;
      const v = parseFloat(s.txt); if (!(v > 0) || v > 3200) continue;
      const sim = Math.min(...C.slice(s.a, s.b + 1).filter((q) => q.c !== '(' && q.c !== ')').map((q) => q.sim));
      const x0 = sx0, x1 = sx1, y0 = sy0, y1 = sy1;
      if (s.paren) { found.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, v, kind: 1, sim, d: 0 }); continue; }
      // số có chấm: chấm gần đoạn số này nhất
      const seg = { x0, y0, x1, y1 }; let best = -1, bd = 1e9;
      for (const [, j] of c.dots) { const dd = dotDist(seg, D[j], c.hh); if (dd >= 0 && dd < bd) { bd = dd; best = j; } }
      if (best < 0) continue;
      if (v < 2 && Number.isInteger(v)) continue;
      found.push({ x: D[best].x, y: D[best].y, v, kind: 0, sim, d: bd, dot: best });
    }
  }
  // mỗi chấm một số (số gần chấm nhất thắng); chấm phải nằm trên / sát đất
  found.sort((a, b) => a.d - b.d);
  for (const f of found) {
    if (f.kind === 0 && f.v < 10 && f.sim < 0.85) continue; // số một chữ số có chấm mà chữ nhòe: hay là số đo sâu / ký hiệu đọc nhầm
    if (f.kind === 0) { if (used.has(f.dot)) continue; used.add(f.dot); }
    if (!inCore(f.x, f.y)) continue;
    const o = { x: f.x, y: f.y, v: f.v, kind: f.kind, sim: f.sim };
    if (f.sim < 0.85) { o.sus = true; o.why = 'mờ'; } // chữ số nhòe / lệch mẫu
    else if (Number.isInteger(f.v) && f.v >= 1900 && f.v < 2100) { o.sus = true; o.why = 'giống số năm'; } // năm xuất bản trong khung tên
    hts.push(o);
  }
  return hts;
}
