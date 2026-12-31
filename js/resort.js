// Karta ośrodka: liczby, papierowa mapka, stromizna na tle Europy i śnieg.
import { index, WORLD } from './region.js';
import * as store from './store.js';
import { S } from './settings.js';
import { t, locale } from './i18n.js';
import { U, num, alt, esc } from './fmt.js';
import { places } from './meteo.js';
const EU = new Set('AT CH DE FR IT ES AD PT GB IE NO SE FI IS DK EE LV LT PL CZ SK HU SI HR BA RS ME MK AL GR BG RO UA MD BY LI TR XK LU BE NL RU'.split(' ')), COL = ['blue', 'red', 'black'];
let mem = null;
async function table() { // po pierwszym pobraniu działa też bez internetu
  if (mem) return mem; try { const [a, b] = await Promise.all([index(), fetch(`${WORLD}info.json`).then(r => { if (!r.ok) throw 0; return r.json(); })]); mem = { a, b }; store.saveTile('spis', new TextEncoder().encode(JSON.stringify(mem)).buffer).catch(() => {}); return mem; }
  catch (e) { const x = await store.tile('spis').catch(() => null); if (!x) throw e; return mem = JSON.parse(new TextDecoder().decode(x)); }
}
export const all = async () => (await table()).a;
const mean = L => { const o = new Array(18).fill(0); for (const r of L) for (const h of r[9]) h.forEach((v, i) => o[i] += v / L.length); return o; };
export async function info(e) {
  const { a, b } = await table(); let i = a.findIndex(x => x[0] === e.name && x[1] === e.cc); if (i < 0) { const m = [(e.box[0] + e.box[2]) / 2, (e.box[1] + e.box[3]) / 2]; i = a.findIndex(x => m[0] > x[2] && m[0] < x[4] && m[1] > x[3] && m[1] < x[5]); } if (i < 0) return null;
  const eu = EU.has(e.cc), set = b.filter((r, k) => r[2] && (!eu || EU.has(a[k][1]))), home = b.filter((r, k) => r[2] && a[k][1] === e.cc), r = b[i], rank = q => { const L = set.filter(x => x[q]); return r[q] ? Math.round(L.filter(x => x[q] < r[q]).length / L.length * 100) : null; };
  return { r, eu, map: r[0] ? `https://skimap.org/skiareas/view/${r[0]}` : null, site: /^https?:\/\//.test(r[1]) ? r[1] : null, pitch: r[2], pct: rank(2), by: [3, 4, 5].map(q => ({ v: r[q], pct: rank(q), all: set.map(x => x[q]).filter(Boolean) })), hist: r[9], avgC: mean(home), avgE: mean(set), n: home.length };
}
export const search = (e, land) => `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${e.name} ${land} piste map trail map`)}`;
const smooth = p => p.reduce((s, q, i) => { if (!i) return `M${q}`; const a = p[i - 2] ?? p[i - 1], b = p[i - 1], c = p[i + 1] ?? q; return `${s}C${(b[0] + (q[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (q[1] - a[1]) / 6).toFixed(1)} ${(q[0] - (c[0] - b[0]) / 6).toFixed(1)} ${(q[1] - (c[1] - b[1]) / 6).toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`; }, '');
const deg = v => `${num(v, 1)}°`;
export function profile(d, land) {
  const W = 320, H = 150, B = H - 22, cum = [0, 1, 2].map(k => d.hist[0].map((_, i) => d.hist.slice(0, k + 1).reduce((s, h) => s + h[i], 0))), top = Math.max(...cum[2], ...d.avgC, ...d.avgE) * 1.06 || 1, X = i => (i + .5) / 18 * W, Y = v => B - v / top * (B - 6), P = a => [[0, Y(a[0])], ...a.map((v, i) => [X(i), Y(v)]), [W, B]];
  const area = (hi, lo) => `${smooth(P(hi))}L${lo ? smooth(P(lo).reverse()).slice(1) : `${W} ${B}L0 ${B}`}Z`;
  return `<svg class="slope" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Rozkład stromizny tras')}">${[0, 5, 10, 15, 20, 25, 30, 35, 40].map(v => `<path class="g" d="M${v / 45 * W} 4V${B}"/><text x="${v / 45 * W + (v ? 0 : 1)}" y="${H - 6}" ${v ? 'text-anchor="middle"' : ''}>${v}°</text>`).join('')}
    <path class="c2" d="${area(cum[2], cum[1])}"/><path class="c1" d="${area(cum[1], cum[0])}"/><path class="c0" d="${area(cum[0])}"/><path class="ac" d="${smooth(P(d.avgC))}"/><path class="ae" d="${smooth(P(d.avgE))}"/></svg><p class="key"><span><i class="ac"></i>${t('średnia: {0}', esc(land))}</span><span><i class="ae"></i>${d.eu ? t('średnia: Europa') : t('średnia: świat')}</span></p>`;
}
// Chmura punktów: każdy punkt to jeden ośrodek.
export function swarm(c, all, v, color, dot) {
  const w = c.clientWidth || 300, h = 64, r = devicePixelRatio || 1; c.width = w * r; c.height = h * r; const x = c.getContext('2d'); x.scale(r, r); const X = q => 6 + (Math.min(q, 40) / 40) * (w - 12), bins = new Map(), S0 = 3.1; for (const q of all) { const k = Math.round(X(q) / S0); bins.set(k, (bins.get(k) ?? 0) + 1); }
  const most = Math.max(...bins.values()), st = Math.min(S0, (h - 8) / most); x.fillStyle = color; x.globalAlpha = .38; for (const [k, n] of bins) for (let i = 0; i < n; i++) { x.beginPath(); x.arc(k * S0, h / 2 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * st, 1.35, 0, 7); x.fill(); }
  if (v) { x.globalAlpha = 1; x.fillStyle = dot.paper; x.beginPath(); x.arc(X(v), h / 2, 10.5, 0, 7); x.fill(); x.fillStyle = color; x.beginPath(); x.arc(X(v), h / 2, 8, 0, 7); x.fill(); }
}
const word = p => p >= 66 ? t('bardziej strome') : p <= 34 ? t('łagodniejsze') : t('typowe');
export const names = () => [t('Niebieskie i zielone'), t('Czerwone'), t('Czarne')];
export const steep = d => `<h3>${t('Stromizna według koloru')}</h3>${d.by.map((b, i) => b.v ? `<div class="sw-row"><p><i class="${COL[i]}"></i><b>${names()[i]}</b><span>${deg(b.v)}, ${word(b.pct)}</span></p><canvas data-sw="${i}" role="img" aria-label="${names()[i]}: ${deg(b.v)}, ${d.eu ? t('bardziej strome niż w {0}% ośrodków w Europie', b.pct) : t('bardziej strome niż w {0}% ośrodków na świecie', b.pct)}"></canvas></div>` : '').join('')}<p class="mut fine">${d.eu ? t('Mała kropka to jeden ośrodek w Europie, duża to ten.') : t('Mała kropka to jeden ośrodek na świecie, duża to ten.')}</p>`;
export const lead = d => d.pitch ? (d.eu ? t('Typowe nachylenie to {0}, więcej niż w {1}% ośrodków w Europie.', deg(d.pitch), d.pct) : t('Typowe nachylenie to {0}, więcej niż w {1}% ośrodków na świecie.', deg(d.pitch), d.pct)) : t('Za mało tras, żeby policzyć stromiznę.');
// Śnieg na szczycie: tydzień wstecz i tydzień do przodu.
export async function snow(e) {
  const p = places(e, null); if (!p || !S.weather || S.saver) return ''; const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${p.top.lat.toFixed(2)}&longitude=${p.top.lon.toFixed(2)}&elevation=${p.top.h}&daily=snowfall_sum&past_days=7&forecast_days=7&timezone=auto`); if (!r.ok) throw new Error('pogoda');
  const { time, snowfall_sum: v } = (await r.json()).daily, max = Math.max(5, ...v), sum = a => a.reduce((s, x) => s + (x ?? 0), 0); if (!Array.isArray(v) || v.length < 8) return '';
  return `<h2>${t('Śnieg na szczycie')}</h2><div class="card"><p>${t('Ostatnie 7 dni: {0} cm. Najbliższe 7 dni: {1} cm.', num(sum(v.slice(0, 7))), num(sum(v.slice(7))))}</p><div class="snow">${v.map((x, i) => `<div class="${i < 7 ? '' : 'f'} ${i === 7 ? 'now' : ''}"><b>${x >= .5 ? num(x) : ''}</b><i style="height:${Math.max(2, (x ?? 0) / max * 76).toFixed(0)}px"></i><small>${i === 7 ? t('dziś') : new Date(`${time[i]}T12:00`).toLocaleDateString(locale(), { weekday: 'narrow' })}</small></div>`).join('')}</div><p class="mut fine">${t('Świeży śnieg w cm według modelu Open-Meteo, {0}.', `${alt(p.top.h)} ${U.h}`)}</p></div>`;
}
// Własne zdjęcie mapki, trzymane w telefonie.
const KEY = e => `mapka/${e.id}`; export const own = e => store.tile(KEY(e)).then(b => b ? new Blob([b], { type: 'image/jpeg' }) : null).catch(() => null);
export async function setOwn(e, file) { const b = await createImageBitmap(file, { imageOrientation: 'from-image' }), k = Math.min(1, 3200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close?.(); const o = await new Promise(r => c.toBlob(r, 'image/jpeg', .86)); if (!o) throw new Error('obraz'); await store.saveTile(KEY(e), await o.arrayBuffer()); }
// Przybliżanie palcami.
export function zoomer(box, img) {
  let s = 1, x = 0, y = 0; const P = new Map(); let q = null; const put = () => img.style.transform = `translate(${x}px,${y}px) scale(${s})`, clamp = () => { const w = img.offsetWidth * s, h = img.offsetHeight * s, W = box.clientWidth, H = box.clientHeight; x = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, x)); y = h <= H ? (H - h) / 2 : Math.min(0, Math.max(H - h, y)); put(); };
  const mid = () => { const a = [...P.values()], r = box.getBoundingClientRect(); return { x: a.reduce((s, p) => s + p.x, 0) / a.length - r.left, y: a.reduce((s, p) => s + p.y, 0) / a.length - r.top, d: a.length > 1 ? Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) : 0 }; }, zoom = (k, c) => { const n = Math.max(1, Math.min(9, s * k)); x = c.x - (c.x - x) * n / s; y = c.y - (c.y - y) * n / s; s = n; };
  box.onpointerdown = e => { box.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); q = mid(); }; box.onpointermove = e => { if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); const c = mid(); x += c.x - q.x; y += c.y - q.y; if (c.d && q.d) zoom(c.d / q.d, c); q = c; clamp(); };
  box.onpointerup = box.onpointercancel = e => { P.delete(e.pointerId); q = P.size ? mid() : null; }; box.onwheel = e => { e.preventDefault(); const r = box.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, { x: e.clientX - r.left, y: e.clientY - r.top }); clamp(); }; box.ondblclick = e => { const r = box.getBoundingClientRect(); zoom(s > 1.5 ? 1 / s : 3, { x: e.clientX - r.left, y: e.clientY - r.top }); clamp(); };
  if (img.complete) clamp(); else img.onload = clamp;
}
