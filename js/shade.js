// Słońce i cień na stokach: rzucany cień gór policzony z wysokości terenu dla dowolnej godziny.
import { sun } from './scene.js';
import { toLL } from './geo.js';
// Cień idzie od słońca wiersz po wierszu, więc jeden przebieg wystarcza na cały rejon.
export function shadow({ m, data }, az, alt) {
  const { nx, ny } = m, out = new Uint8Array(nx * ny); if (alt <= .3) return out.fill(1); const lat = (m.s + m.n) / 2 * Math.PI / 180, cx = (m.e - m.w) / (nx - 1) * 111195 * Math.cos(lat), cy = (m.n - m.s) / (ny - 1) * 111195, A = az * Math.PI / 180, sx = Math.sin(A) / cx, sy = -Math.cos(A) / cy, tan = Math.tan(alt * Math.PI / 180);
  const rowwise = Math.abs(sy) >= Math.abs(sx), k = rowwise ? Math.abs(sy) : Math.abs(sx), fx = sx / k, fy = sy / k, fall = Math.hypot(fx * cx, fy * cy) * tan / m.scale, n1 = rowwise ? ny : nx, n2 = rowwise ? nx : ny, dir = (rowwise ? fy : fx) < 0 ? 1 : -1, off = rowwise ? fx : fy; let prev = new Float32Array(n2).fill(-1e9), cur = new Float32Array(n2);
  for (let q = 0, i = dir > 0 ? 0 : n1 - 1; q < n1; q++, i += dir) { for (let j = 0; j < n2; j++) { const p = j + off, a = Math.floor(p), f = p - a, s = a < 0 || a + 1 >= n2 ? -1e9 : prev[a] * (1 - f) + prev[a + 1] * f, id = rowwise ? i * nx + j : j * nx + i, h = data[id], g = s - fall; if (g > h + 6) { out[id] = 1; cur[j] = g; } else cur[j] = Math.max(h, g); } [prev, cur] = [cur, prev]; }
  return out;
}
// Czy z jednego miejsca widać słońce: promień idzie nad terenem w stronę słońca, aż przejdzie ponad najwyższym szczytem.
const tops = new WeakMap(); export function sees(e, lon, lat, h, az, alt) {
  if (alt <= .3) return false; if (!tops.has(e.grid)) { let m = 0; for (const v of e.grid.data) if (v > m) m = v; tops.set(e.grid, m * e.grid.m.scale); } const hi = tops.get(e.grid), A = az * Math.PI / 180, tan = Math.tan(alt * Math.PI / 180), dy = Math.cos(A) / 111195, dx = Math.sin(A) / 111195 / Math.cos(lat * Math.PI / 180);
  for (let d = 60; d < 15000; d += d < 1500 ? 40 : 80) { const y = h + 3 + d * tan; if (y > hi) return true; const g = e.elev(lon + dx * d, lat + dy * d); if (g == null) return true; if (g > y) return false; } return true;
}
export const at = (e, t) => sun(t, e.origin[1], e.origin[0]);
export function image({ m }, mask) {
  const k = Math.max(1, Math.ceil(Math.max(m.nx, m.ny) / 620)), w = Math.floor(m.nx / k), h = Math.floor(m.ny / k), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h);
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) { const s = mask[j * k * m.nx + i * k]; d.data[o] = s ? 16 : 255; d.data[o + 1] = s ? 26 : 196; d.data[o + 2] = s ? 74 : 64; d.data[o + 3] = s ? 128 : 58; }
  x.putImageData(d, 0, 0); return c.toDataURL();
}
export const corners = ({ m }) => [[m.w, m.n], [m.e, m.n], [m.e, m.s], [m.w, m.s]];
// Ile każdej trasy jest w słońcu (0–1).
export function lit(e, mask) {
  const { m } = e.grid, get = (lon, lat) => { const i = Math.round((lon - m.w) / (m.e - m.w) * (m.nx - 1)), j = Math.round((m.n - lat) / (m.n - m.s) * (m.ny - 1)); return i < 0 || j < 0 || i >= m.nx || j >= m.ny ? null : !mask[j * m.nx + i]; }, by = new Map(); let all = 0, sunny = 0;
  for (const l of e.pistes) { if (l.c === 'link') continue; const n = Math.max(2, Math.round(l.len / 60)); let a = 0, s = 0; for (let q = 0; q <= n; q++) { const at0 = l.len * q / n; let i = 1; while (i < l.cum.length - 1 && l.cum[i] < at0) i++; const f = (at0 - l.cum[i - 1]) / (l.cum[i] - l.cum[i - 1] || 1), p = l.xy[i - 1], r = l.xy[i], v = get(...toLL(p[0] + (r[0] - p[0]) * f, p[1] + (r[1] - p[1]) * f)); if (v == null) continue; a += l.len / n; if (v) s += l.len / n; } all += a; sunny += s; if (l.ref || l.name) { const k = `${l.ref ?? ''}|${l.name ?? ''}`, o = by.get(k) ?? by.set(k, { ref: l.ref, name: l.name, c: l.c, a: 0, s: 0 }).get(k); o.a += a; o.s += s; } }
  return { part: all ? sunny / all : 0, best: [...by.values()].filter(o => o.a > 500).sort((x, y) => y.s / y.a - x.s / x.a || y.a - x.a) };
}
