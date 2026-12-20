// Thủy triều theo bảng (thuần JS): trạm chính (Hòn Dấu) mực nước từng giờ + giờ / độ cao nước lớn, nước ròng từng ngày;
// cảng phụ theo «Bảng phụ 1» (hiệu chỉnh giờ nước lớn / nước ròng, bảng đổi độ cao Hòn Dấu 4,0 … 0,0 m → độ cao cảng phụ).
// Giờ trong bảng là giờ địa phương (UTC+7); độ cao tính từ số 0 hải đồ. Thời điểm dùng ở đây: «phút địa phương» kể từ
// 1970-01-01 00:00 giờ địa phương (`localMin`), nên không phụ thuộc múi giờ của máy.
//
// File thủy triều (.json, giao riêng, không đưa lên kho mã):
// { app, loai: 'thuy-trieu', v: 1, nguon, tram: { ten, lat, lon }, thang: { 'YYYY-MM': { gio: [[24 số] × số ngày], nlnr: [[{ k: 'NL'|'NR', t: 'HH:MM', h }] × số ngày] } },
//   cang: [{ ten, lat, lon, mtb (mực nước trung bình, có thể null), dNL, dNR (phút), doi: [41 số ứng với Hòn Dấu 4,0 → 0,0 m] }] }

export const TIDE_FILE = 'thuy-trieu';
const DAYMIN = 1440;
export const localMin = (y, mo, d, h = 0, mi = 0) => Date.UTC(y, mo - 1, d) / 60000 + h * 60 + mi;
export function parseDate(s) { const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || ''); return m ? [+m[1], +m[2], +m[3]] : null; }
export const ymOf = (tMin) => { const d = new Date(tMin * 60000); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); };
export const hhmm = (tMin) => { const m = ((Math.round(tMin) % DAYMIN) + DAYMIN) % DAYMIN; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

// kiểm tra file / gộp file mới vào số liệu đang có (tháng trùng thì lấy bản mới; có bảng cảng phụ thì thay)
export function validTide(o) {
  if (!o || o.loai !== TIDE_FILE || !o.thang || typeof o.thang !== 'object') return 'Không phải file thủy triều của app';
  for (const [ym, M] of Object.entries(o.thang)) {
    const p = /^(\d{4})-(\d{2})$/.exec(ym); if (!p) return 'Tháng ghi sai: ' + ym;
    const nd = new Date(Date.UTC(+p[1], +p[2], 0)).getUTCDate();
    if (!Array.isArray(M.gio) || M.gio.length !== nd || M.gio.some((r) => !Array.isArray(r) || r.length !== 24 || r.some((v) => typeof v !== 'number'))) return `Tháng ${ym}: mực nước từng giờ phải đủ ${nd} ngày × 24 giờ`;
  }
  for (const c of o.cang || []) if (!Array.isArray(c.doi) || c.doi.length !== 41) return 'Bảng cảng phụ «' + (c.ten || '?') + '» phải có 41 cột (Hòn Dấu 4,0 → 0,0 m)';
  return '';
}
export function mergeTide(cur, add) {
  const out = { app: add.app, loai: TIDE_FILE, v: 1, nguon: add.nguon || (cur && cur.nguon) || '', tram: add.tram || (cur && cur.tram), thang: Object.assign({}, cur && cur.thang, add.thang), cang: add.cang && add.cang.length ? add.cang : (cur && cur.cang) || [] };
  return out;
}
export const tideMonths = (T) => (T && T.thang ? Object.keys(T.thang).sort() : []);
// bản sạch để lưu (bỏ bộ nhớ đệm `_…`)
export const cleanTide = (T) => (T ? Object.fromEntries(Object.entries(T).filter(([k]) => !k.startsWith('_'))) : null);

// ---------- trạm chính: đường cong qua mực nước từng giờ + nước lớn / ròng (nội suy bậc ba giữ đơn điệu, không vượt đỉnh / đáy) ----------
function mainPoints(T) {
  if (T._pts) return T._pts;
  const P = [];
  for (const ym of tideMonths(T)) {
    const [y, mo] = ym.split('-').map(Number), M = T.thang[ym];
    M.gio.forEach((r, d) => r.forEach((h, i) => P.push([localMin(y, mo, d + 1, i), h])));
    (M.nlnr || []).forEach((day, d) => (day || []).forEach((e) => { const m = /^(\d{1,2}):(\d{2})$/.exec(e.t || ''); if (m) P.push([localMin(y, mo, d + 1, +m[1], +m[2]), e.h, e.k]); }));
  }
  P.sort((a, b) => a[0] - b[0]);
  // điểm giờ tròn trùng / sát (< 3 phút) điểm nước lớn / ròng: giữ điểm nước lớn / ròng
  const Q = []; for (const p of P) { const q = Q[Q.length - 1]; if (q && p[0] - q[0] < 3) { if (p[2] && !q[2]) Q[Q.length - 1] = p; continue; } Q.push(p); }
  // độ dốc tại từng điểm (Fritsch–Carlson): điểm nước lớn / ròng và điểm đổi chiều có độ dốc 0
  const n = Q.length, m = new Float64Array(n), dl = new Float64Array(n);
  for (let i = 0; i < n - 1; i++) dl[i] = (Q[i + 1][1] - Q[i][1]) / (Q[i + 1][0] - Q[i][0]);
  for (let i = 0; i < n; i++) {
    if (Q[i][2]) { m[i] = 0; continue; }                                   // đỉnh / đáy con nước: nằm ngang
    if (i === 0 || i === n - 1) { m[i] = n > 1 ? dl[i === 0 ? 0 : n - 2] : 0; continue; }
    const a = dl[i - 1], b = dl[i]; if (a * b <= 0) { m[i] = 0; continue; }   // đổi chiều: nằm ngang (không vượt)
    const h0 = Q[i][0] - Q[i - 1][0], h1 = Q[i + 1][0] - Q[i][0], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0;
    m[i] = (w1 + w2) / (w1 / a + w2 / b);                                   // trung bình điều hòa có trọng
  }
  T._pts = { Q, m, t0: n ? Q[0][0] : 0, t1: n ? Q[n - 1][0] : 0 };
  return T._pts;
}
// mực nước trạm chính lúc tMin (m), null nếu ngoài số liệu
export function mainHeight(T, tMin) {
  const { Q, m, t0, t1 } = mainPoints(T); if (!Q.length || tMin < t0 || tMin > t1) return null;
  let lo = 0, hi = Q.length - 1; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (Q[md][0] <= tMin) lo = md; else hi = md; }
  const [xa, ya] = Q[lo], [xb, yb] = Q[hi], h = xb - xa; if (h <= 0) return ya;
  const s = (tMin - xa) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * ya + (s3 - 2 * s2 + s) * h * m[lo] + (-2 * s3 + 3 * s2) * yb + (s3 - s2) * h * m[hi];
}
// danh sách nước lớn / ròng của trạm chính đã sắp theo thời gian: [{ t, h, k }]
export function mainExtremes(T) {
  if (T._ex) return T._ex;
  T._ex = mainPoints(T).Q.filter((p) => p[2]).map((p) => ({ t: p[0], h: p[1], k: p[2] }));
  return T._ex;
}

// ---------- cảng phụ ----------
// hàng đổi độ cao làm trơn (khớp đường thẳng 5 cột quanh mỗi cột) để bỏ bậc thang do bảng làm tròn 0,1 m
const SM = new WeakMap();
function smoothRow(doi) {
  let r = SM.get(doi); if (r) return r; r = new Float64Array(41);
  for (let i = 0; i < 41; i++) {
    const a = Math.max(0, Math.min(36, i - 2)); let sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let j = a; j < a + 5; j++) { sx += j; sy += doi[j]; sxx += j * j; sxy += j * doi[j]; }
    const k = (5 * sxy - sx * sy) / (5 * sxx - sx * sx), b = (sy - k * sx) / 5; r[i] = Math.max(0, b + k * i);
  }
  SM.set(doi, r); return r;
}
// đổi độ cao Hòn Dấu → cảng phụ theo hàng `doi` (cột 4,0 → 0,0 m cách 0,1 m; ngoài khoảng thì kéo dài theo độ dốc hai đầu)
export function convHeight(doi, H) {
  if (!doi) return H; const v = smoothRow(doi), x = (4 - H) / 0.1;
  if (x <= 0) return v[0] + (v[0] - v[4]) / 4 * -x;
  if (x >= 40) return v[40] - (v[36] - v[40]) / 4 * (x - 40);
  const i = Math.floor(x), f = x - i; return v[i] + (v[i + 1] - v[i]) * f;
}
// trạm chính coi như một cảng (không hiệu chỉnh)
function ports(T) {
  if (T._ports) return T._ports;
  const L = (T.cang || []).slice(); if (T.tram) L.unshift({ ten: T.tram.ten || 'Trạm chính', lat: T.tram.lat, lon: T.tram.lon, dNL: 0, dNR: 0, doi: null, main: true });
  T._ports = L; return L;
}
// nước lớn / ròng của một cảng: giờ trạm chính dời theo hiệu chỉnh, độ cao đổi theo bảng; cặp con nước đảo thứ tự sau khi dời thì bỏ
const PE = new WeakMap();
function portEvents(T, P) {
  let c = PE.get(P); if (c && c.T === T) return c.ev;
  const ev = [];
  for (const e of mainExtremes(T)) {
    const t = e.t + (P.main ? 0 : e.k === 'NL' ? +P.dNL || 0 : +P.dNR || 0), q = { k: e.k, t, mt: e.t, h: convHeight(P.doi, e.h) };
    if (ev.length && t <= ev[ev.length - 1].t) { ev.pop(); continue; }
    ev.push(q);
  }
  PE.set(P, { T, ev }); return ev;
}
const findEv = (ev, t) => { let lo = 0, hi = ev.length - 1; if (!ev.length || t < ev[0].t) return -1; if (t >= ev[hi].t) return hi; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ev[m].t <= t) lo = m; else hi = m; } return lo; };
// mực nước tại cảng P lúc tMin: giữa hai con nước đã dời thì lấy dáng đường cong trạm chính theo tỷ lệ thời gian, rồi đổi độ cao
export function portHeight(T, P, tMin) {
  if (!P || P.main) return mainHeight(T, tMin);
  const ev = portEvents(T, P), i = findEv(ev, tMin);
  if (i < 0 || i >= ev.length - 1) { const e = ev[i < 0 ? 0 : ev.length - 1]; if (!e) return null; const H = mainHeight(T, tMin - (e.t - e.mt)); return H === null ? null : convHeight(P.doi, H); }
  const a = ev[i], b = ev[i + 1], f = (tMin - a.t) / (b.t - a.t), H = mainHeight(T, a.mt + f * (b.mt - a.mt));
  return H === null ? null : convHeight(P.doi, H);
}
// khoảng cách xấp xỉ (km)
const dkm = (la1, lo1, la2, lo2) => { const r = Math.PI / 180, x = (lo2 - lo1) * r * Math.cos((la1 + la2) / 2 * r), y = (la2 - la1) * r; return 6371 * Math.hypot(x, y); };
// hai cảng gần nhất và trọng số: w ∝ 1/d² − 1/d₃² (d₃ = cảng gần thứ ba) để khi đổi cặp cảng thì mực nước không nhảy;
// sát một cảng < 0,5 km thì chỉ cảng đó. Trọng số làm tròn 0,001
export function portMix(T, lat, lon) {
  const L = ports(T).map((p) => ({ p, d: Math.max(0.05, dkm(lat, lon, p.lat, p.lon)) })).sort((a, b) => a.d - b.d);
  if (!L.length) return [];
  if (L.length === 1 || L[0].d < 0.5) return [{ p: L[0].p, w: 1, d: L[0].d }];
  const c = L.length > 2 ? 1 / L[2].d ** 2 : 0, wa = 1 / L[0].d ** 2 - c, wb = 1 / L[1].d ** 2 - c, sw = wa + wb;
  const w = sw > 1e-12 ? Math.round(wa / sw * 1000) / 1000 : 0.5;
  return w >= 1 ? [{ p: L[0].p, w: 1, d: L[0].d }] : [{ p: L[0].p, w, d: L[0].d }, { p: L[1].p, w: 1 - w, d: L[1].d }];
}
// mực nước tại (lat, lon) lúc tMin: pha hai cảng gần nhất; null nếu ngoài số liệu
export function tideHeight(T, tMin, lat, lon, mix) {
  mix = mix || portMix(T, lat, lon); if (!mix.length) return null;
  let s = 0; for (const q of mix) { const h = portHeight(T, q.p, tMin); if (h === null) return null; s += q.w * h; }
  return s;
}
// nước lớn / ròng đã pha: cùng một con nước của trạm chính → giờ và độ cao lấy trung bình theo trọng số
const ME = new WeakMap();
export function mixEvents(T, mix) {
  const key = mix.map((q) => q.p.ten + ':' + q.w.toFixed(3)).join('|'); let c = ME.get(T); if (!c) ME.set(T, c = new Map());
  if (c.has(key)) return c.get(key);
  const lists = mix.map((q) => new Map(portEvents(T, q.p).map((e) => [e.mt, e]))), out = [];
  for (const e of mainExtremes(T)) {
    let t = 0, h = 0, ok = true;
    mix.forEach((q, j) => { const x = lists[j].get(e.t); if (!x) ok = false; else { t += q.w * x.t; h += q.w * x.h; } });
    if (ok) out.push({ k: e.k, t, h });
  }
  if (c.size > 20) c.clear(); c.set(key, out); return out;
}
// trạng thái triều tại chỗ: { h, rising, s (−1…1: mạnh nhất giữa hai con nước, dương = lên), prev, next, mix } hoặc null nếu ngoài số liệu
export function tideState(T, tMin, lat, lon, mix) {
  if (!T) return null; mix = mix || portMix(T, lat, lon); const h = tideHeight(T, tMin, lat, lon, mix); if (h === null) return null;
  const ev = mixEvents(T, mix), i = findEv(ev, tMin); if (!ev.length) return null;
  // trước con nước đầu / sau con nước cuối của số liệu: coi khoảng giữa hai con nước là 12,4 giờ (triều nhật triều)
  const prev = i >= 0 ? ev[i] : null, next = i + 1 < ev.length ? ev[i + 1] : null;
  const rising = next ? next.k === 'NL' : prev.k === 'NR';
  const f = prev && next ? (tMin - prev.t) / (next.t - prev.t) : prev ? (tMin - prev.t) / 744 : 1 - (next.t - tMin) / 744;
  return { h, rising, s: Math.sin(Math.PI * Math.max(0, Math.min(1, f))) * (rising ? 1 : -1), prev, next, mix };
}
// các con nước lớn / ròng từ t0 tới t1 tại chỗ
export function eventsBetween(T, t0, t1, lat, lon, mix) { mix = mix || portMix(T, lat, lon); return mixEvents(T, mix).filter((e) => e.t >= t0 && e.t < t1); }
