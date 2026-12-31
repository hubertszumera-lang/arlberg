// Rejony narciarskie: wbudowany Ski Arlberg i dowolne inne, pobierane na telefon.
import { makeLine, makeElev, setOrigin } from './geo.js';
import * as store from './store.js';
import { S } from './settings.js';
import { native } from './native.js';

export const WORLD = native ? 'https://hubertszumera-lang.github.io/arlberg/world/' : 'world/';
const TERRAIN = 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/';
export const CELL = .5;
export const HOME = { id: 'arlberg', name: 'Ski Arlberg', cc: 'AT', box: [10.04, 47.075, 10.325, 47.29], view: [[10.09, 47.1], [10.285, 47.272]] };
const json = async u => { const r = await fetch(u); if (!r.ok) throw new Error(`${r.status} ${u}`); return r.json(); };
const xy = (lon, lat, z) => { const n = 2 ** z, r = lat * Math.PI / 180; return [(lon + 180) / 360 * n, (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n]; };
export function tilesOf([w, s, e, n]) {
  const out = []; for (let z = 9; z <= 13; z++) { const [x0, y0] = xy(w, n, z), [x1, y1] = xy(e, s, z); for (let x = Math.floor(x0); x <= Math.floor(x1); x++) for (let y = Math.floor(y0); y <= Math.floor(y1); y++) out.push(`${z}/${x}/${y}`); }
  return out;
}
const bundled = new Set(tilesOf(HOME.box));
const grab = async u => { const r = await fetch(u); if (!r.ok) throw new Error('teren'); return r.arrayBuffer(); };
// Kafel terenu dla mapy: z aplikacji, z pobranego rejonu albo z internetu.
export async function tile(k) {
  if (bundled.has(k)) return grab(`data/dem/${k}.png`);
  const t = await store.tile(k).catch(() => null); if (t) return t.slice(0);
  if (S.saver || !navigator.onLine) throw new Error('brak terenu'); return grab(`${TERRAIN}${k}.png`);
}

// --- otwieranie
const open = new Map();
export function env(id) {
  if (!open.has(id)) open.set(id, load(id).catch(e => { open.delete(id); throw e; })); return open.get(id);
}
async function load(id) {
  let r, geo, elev;
  if (id === HOME.id) {
    const f = n => json(`data/${n}`), [m, b, lifts, pistes, points] = await Promise.all([f('elev.json'), fetch('data/elev.bin').then(r => r.arrayBuffer()), f('lifts.geojson'), f('pistes.geojson'), f('points.geojson')]);
    r = HOME; geo = { lifts, pistes, points }; elev = [m, b];
  } else { r = await store.region(id); if (!r) throw new Error('Tego rejonu nie ma już w telefonie.'); geo = r.geo; elev = r.elev; }
  const origin = [(r.box[0] + r.box[2]) / 2, (r.box[1] + r.box[3]) / 2]; setOrigin(origin);
  const m = elev[0], data = new Int16Array(elev[1]);
  return { id, name: r.name, cc: r.cc, box: r.box, view: r.view ?? [[r.box[0], r.box[1]], [r.box[2], r.box[3]]], origin, geo, grid: { m, data }, elev: makeElev(m, data), lifts: geo.lifts.features.map(makeLine), pistes: geo.pistes.features.map(makeLine) };
}
export const list = async () => [{ ...HOME, builtin: true, n: [361, 87] }, ...(await store.regions().catch(() => [])).map(({ id, name, cc, box, size, n }) => ({ id, name, cc, box, size, n }))];
export const inside = (b, lon, lat) => lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3];
export const findAt = async (lon, lat) => (await list()).find(r => inside(r.box, lon, lat));

// --- spis ośrodków świata: [nazwa, kraj, w, s, e, n, trasy, wyciągi]
let idx; export const index = () => idx ??= json(`${WORLD}index.json`).catch(e => { idx = null; throw e; });
export const area = a => ({ name: a[0], cc: a[1], box: a.slice(2, 6), n: a.slice(6, 8) });
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/Ł/g, 'L').toLowerCase();
export async function search(q, here) {
  const a = await index(), w = norm(q).split(/[\s-]+/).filter(Boolean), d = x => here ? Math.hypot((x[2] + x[4]) / 2 - here.lon, ((x[3] + x[5]) / 2 - here.lat) * 1.5) : 0;
  return a.filter(x => { const n = norm(`${x[0]} ${x[8] ?? ''}`); return w.every(t => n.includes(t)); }).sort((x, y) => w.length ? (norm(y[0]).startsWith(w[0]) - norm(x[0]).startsWith(w[0])) || y[6] + y[7] - x[6] - x[7] : here ? d(x) - d(y) : y[6] + y[7] - x[6] - x[7]).slice(0, 40).map(area);
}
export async function nearest(lon, lat) {
  let b = null, bd = .12; for (const x of await index()) { const dx = Math.max(x[2] - lon, 0, lon - x[4]) * Math.cos(lat * Math.PI / 180), dy = Math.max(x[3] - lat, 0, lat - x[5]), d = Math.hypot(dx, dy); if (d < bd) { bd = d; b = x; } } return b && area(b);
}

export function decode(s) {
  const out = []; let i = 0, x = 0, y = 0;
  const n = () => { let r = 0, k = 0, b; do { b = s.charCodeAt(i++) - 63; r |= (b & 31) << k; k += 5; } while (b >= 32); return r & 1 ? ~(r >> 1) : r >> 1; };
  while (i < s.length) { y += n(); x += n(); out.push([x / 1e5, y / 1e5]); } return out;
}
const pad = ([w, s, e, n], m = 1200) => { const dy = m / 111195, dx = dy / Math.cos((s + n) / 2 * Math.PI / 180); return [w - dx, s - dy, e + dx, n + dy]; };
export const estimate = box => tilesOf(pad(box)).length * .1; // MB
const touches = (co, b) => co.some(c => inside(b, c[0], c[1]));

// Pobiera rejon ze spisu i zapisuje go w telefonie.
export async function download(a, tick = () => {}) {
  const box = pad(a.box), cells = [], f = v => Math.floor(v / CELL);
  for (let x = f(box[0] - .1); x <= f(box[2] + .1); x++) for (let y = f(box[1] - .1); y <= f(box[3] + .1); y++) cells.push(`${x}_${y}`);
  const got = await Promise.all(cells.map(async c => { const r = await fetch(`${WORLD}${c}.json`); if (r.status === 404) return null; if (!r.ok) throw new Error('mapa'); return r.json(); }));
  const d = { pistes: [], lifts: [], points: [] };
  for (const g of got) if (g) {
    for (const [c, ref, name, s] of g.p) { const co = decode(s); if (touches(co, box)) d.pistes.push({ c, ref, name, co }); }
    for (const [k, name, s] of g.l) { const co = decode(s); if (touches(co, box)) d.lifts.push({ k, name, co }); }
    for (const [name, h, lon, lat] of g.k) if (inside(box, lon, lat)) d.points.push({ k: 'peak', name, h, co: [lon, lat] });
    for (const [name, lon, lat] of g.t) if (inside(box, lon, lat)) d.points.push({ k: 'town', name, co: [lon, lat] });
  }
  return build({ id: `r${a.box.map(v => Math.round(v * 1e3)).join('_')}`, name: a.name, cc: a.cc, box, view: [[a.box[0], a.box[1]], [a.box[2], a.box[3]]], ...d }, tick);
}

const F = (type, coordinates, p) => { const properties = {}; for (const k in p) if (p[k] != null && p[k] !== '') properties[k] = p[k]; return { type: 'Feature', properties, geometry: { type, coordinates } }; };
const fc = features => ({ type: 'FeatureCollection', features });
// Z tras i wyciągów robi gotowy rejon: pobiera teren, liczy wysokości i kierunki.
export async function build(r, tick) {
  if (!r.pistes.length && !r.lifts.length) throw new Error('W tym miejscu nie ma tras ani wyciągów.');
  const keys = tilesOf(r.box); if (keys.length > 420) throw new Error('Ten obszar jest za duży. Wybierz mniejszy rejon.');
  const top = new Map(); let done = 0, size = 0; const q = [...keys];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let k; (k = q.shift());) {
      let b = await store.tile(k).catch(() => null);
      if (!b) for (let i = 0; !b; i++) try { b = await grab(bundled.has(k) ? `data/dem/${k}.png` : `${TERRAIN}${k}.png`); } catch (e) { if (i > 2) throw new Error('Połączenie się przerwało. Spróbuj ponownie, pobrane części zostaną.'); await new Promise(r => setTimeout(r, 800)); }
      if (k.startsWith('13/')) top.set(k, await heights(b)); await store.saveTile(k, b); size += b.byteLength; tick(++done / keys.length);
    }
  }));
  const at = (lon, lat) => { const [x, y] = xy(lon, lat, 13), px = Math.floor(x * 256), py = Math.floor(y * 256), t = top.get(`13/${px >> 8}/${py >> 8}`); return t ? t[(py & 255) * 256 + (px & 255)] : 0; };
  const [w, s, e, n] = r.box, nx = Math.min(1000, Math.ceil((e - w) * 111195 * Math.cos((s + n) / 2 * Math.PI / 180) / 38)), ny = Math.min(1000, Math.ceil((n - s) * 111195 / 38));
  const data = new Int16Array(nx * ny); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) data[j * nx + i] = Math.round(at(w + (e - w) * i / (nx - 1), n - (n - s) * j / (ny - 1)) * 2);
  const line = (x, up, id) => { let co = x.co, a = at(...co[0]), b = at(...co.at(-1)); if (up ? a > b + 3 : a < b) { co = [...co].reverse(); [a, b] = [b, a]; } return [co, { id, ...(up ? { bot: Math.round(a), top: Math.round(b) } : { top: Math.round(a), bot: Math.round(b) }) }]; };
  const pistes = fc(r.pistes.map((p, i) => { const [co, o] = line(p, false, i); return F('LineString', co, { ...o, c: p.c, ref: p.ref, name: p.name }); }));
  const lifts = fc(r.lifts.map((l, i) => { const [co, o] = line(l, true, i); return F('LineString', co, { ...o, k: l.k, name: l.name }); }));
  const points = fc(r.points.map(p => F('Point', p.co, { k: p.k, name: p.name, h: p.k === 'peak' ? Math.round(p.h || at(...p.co)) : null })));
  await store.saveRegion({ id: r.id, name: r.name, cc: r.cc, box: r.box, view: r.view, size, n: [pistes.features.length, lifts.features.length], geo: { pistes, lifts, points }, elev: [{ w, s, e, n, nx, ny, scale: .5 }, data.buffer] });
  open.delete(r.id); return r.id;
}
async function heights(buf) {
  const bmp = await createImageBitmap(new Blob([buf], { type: 'image/png' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bmp, 0, 0); bmp.close?.();
  const d = x.getImageData(0, 0, 256, 256).data, h = new Float32Array(65536); for (let i = 0, k = 0; k < 65536; i += 4, k++) h[k] = d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; return h;
}
export async function remove(id) {
  const rest = new Set((await list()).filter(r => r.id !== id && !r.builtin).flatMap(r => tilesOf(r.box))), me = await store.region(id); open.delete(id);
  await store.removeRegion(id, tilesOf(me.box).filter(k => !rest.has(k)));
}

// --- pliki: wysłanie rejonu znajomym i wczytanie GeoJSON z OpenStreetMap
export async function exportFile(id) {
  const { geo, name, cc, box, view } = await store.region(id);
  return new File([JSON.stringify({ arlberg: 'rejon', name, cc, box, view, geo })], `${norm(name).replace(/[^a-z0-9]+/g, '-') || 'rejon'}-mapa.json`, { type: 'application/json' });
}
const COL = { novice: 'green', easy: 'blue', intermediate: 'red', advanced: 'black', expert: 'black', extreme: 'black', freeride: 'route' };
const LIFT = new Set(['gondola', 'cable_car', 'chair_lift', 'mixed_lift', 't-bar', 'platter', 'j-bar', 'drag_lift', 'rope_tow', 'magic_carpet']);
export async function importFile(o, title, tick) {
  const geo = o?.arlberg === 'rejon' ? o.geo : null, all = geo ? [...geo.pistes.features, ...geo.lifts.features, ...geo.points.features] : o?.features; if (!Array.isArray(all)) throw new Error('To nie jest plik z mapą rejonu.');
  const d = { pistes: [], lifts: [], points: [] }; let b = [180, 90, -180, -90];
  const ok = c => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[1]) < 85, str = s => s == null ? null : String(s).slice(0, 80);
  for (const f of all) {
    const p = { ...f?.properties, ...f?.properties?.tags }, g = f?.geometry; if (!g) continue;
    if (g.type === 'Point' && ok(g.coordinates) && (p.k === 'peak' || p.k === 'town' || p.natural === 'peak') && p.name) { d.points.push({ k: p.k === 'town' ? 'town' : 'peak', name: str(p.name), h: +(p.h ?? p.ele) || 0, co: g.coordinates.slice(0, 2) }); continue; }
    for (const co0 of g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : []) {
      const co = co0.filter(ok).map(c => c.slice(0, 2)); if (co.length < 2) continue;
      const k = p.aerialway ?? p.k, piste = p['piste:type'] === 'downhill' || p['piste:type'] === 'connection' || (geo && p.c);
      if (LIFT.has(k)) d.lifts.push({ k, name: str(p.name), co }); else if (piste) d.pistes.push({ c: geo ? String(p.c) : COL[p['piste:difficulty']] ?? 'link', ref: str(p['piste:ref'] ?? p.ref), name: str(p['piste:name'] ?? p.name), co }); else continue;
      for (const c of co) b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[0]), Math.max(b[3], c[1])];
    }
  }
  if (b[0] > b[2]) throw new Error('W tym pliku nie ma tras ani wyciągów.');
  return build({ id: `f${Date.now()}`, name: str(o.name) || title, cc: str(o.cc) ?? '', box: pad(b), view: [[b[0], b[1]], [b[2], b[3]]], ...d }, tick);
}
export const SOS = cc => ({ AT: ['Ratownictwo górskie', '140'], CH: ['Rega', '1414'], PL: ['GOPR i TOPR', '985'], US: ['Numer alarmowy', '911'], CA: ['Numer alarmowy', '911'], JP: ['Pogotowie', '119'], KR: ['Pogotowie', '119'], AU: ['Numer alarmowy', '000'], NZ: ['Numer alarmowy', '111'] })[cc] ?? null;
