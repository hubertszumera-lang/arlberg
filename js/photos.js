// Zdjęcia pod dniem. Przyjmujemy tylko te zrobione w czasie jazdy i przy śladzie, więc obrazki z wiadomości odpadają.
// Kopie zostają w telefonie: nie trafiają na konto ani do kopii zapasowej.
import * as store from './store.js';
import { native } from './native.js';
import { dist } from './geo.js';
const HOUR = 36e5, FAR = 1500, MAX = 60, big = (d, p) => `foto/${d.id}/${p.k}`, small = (d, p) => `${big(d, p)}/s`;
// EXIF z JPEG: czas zrobienia i GPS.
export function exif(buf) {
  const v = new DataView(buf); if (v.byteLength < 12 || v.getUint16(0) !== 0xFFD8) return {}; let o = 2;
  while (o + 4 < v.byteLength) { const m = v.getUint16(o), n = v.getUint16(o + 2); if (m === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) { try { return tiff(v, o + 10); } catch { return {}; } } if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) break; o += 2 + n; } return {};
}
function tiff(v, b) {
  const le = v.getUint16(b) === 0x4949, u16 = p => v.getUint16(p, le), u32 = p => v.getUint32(p, le), out = {};
  const dir = p => { const m = new Map(); for (let i = 0, n = u16(p); i < n; i++) m.set(u16(p + 2 + i * 12), p + 2 + i * 12); return m; }, text = e => { const n = u32(e + 4), p = n > 4 ? b + u32(e + 8) : e + 8; let s = ''; for (let i = 0; i < n - 1; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; }, rat = e => { const p = b + u32(e + 8); return [0, 1, 2].map(i => u32(p + i * 8) / (u32(p + i * 8 + 4) || 1)); };
  const top = dir(b + u32(b + 4)); if (top.has(0x8769)) { const x = dir(b + u32(top.get(0x8769) + 8)), m = x.has(0x9003) && /^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/.exec(text(x.get(0x9003))), z = x.has(0x9011) && /^([+-])(\d\d):(\d\d)/.exec(text(x.get(0x9011))); if (m) { const q = m.slice(1).map(Number); out.t = z ? Date.UTC(q[0], q[1] - 1, ...q.slice(2)) - (z[1] === '-' ? -1 : 1) * (z[2] * 60 + +z[3]) * 6e4 : +new Date(q[0], q[1] - 1, ...q.slice(2)); } }
  if (top.has(0x8825)) { const g = dir(b + u32(top.get(0x8825) + 8)); if (g.has(2) && g.has(4)) { const [a, c] = [rat(g.get(2)), rat(g.get(4))], f = q => q[0] + q[1] / 60 + q[2] / 3600; out.lat = f(a) * (g.has(1) && text(g.get(1))[0] === 'S' ? -1 : 1); out.lon = f(c) * (g.has(3) && text(g.get(3))[0] === 'W' ? -1 : 1); if (!Number.isFinite(out.lat) || !Number.isFinite(out.lon) || (!out.lat && !out.lon)) { delete out.lat; delete out.lon; } } } return out;
}
const at = (pts, t) => { let a = 0, b = pts.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (pts[m].t <= t) a = m; else b = m; } return Math.abs(pts[a].t - t) < Math.abs(pts[b].t - t) ? pts[a] : pts[b]; };
// Dlaczego zdjęcie nie pasuje do dnia: 'time' brak czasu albo inny dzień, 'far' zrobione gdzie indziej. null: pasuje.
export function why(pts, x) {
  if (!Number.isFinite(x.t) || x.t < pts[0].t - HOUR || x.t > pts.at(-1).t + HOUR) return 'time'; if (x.lat == null) return null; let d = Infinity; const s = Math.max(1, Math.floor(pts.length / 1500)); for (let i = 0; i < pts.length; i += s) d = Math.min(d, dist(pts[i], x)); return d > FAR ? 'far' : null;
}
async function draw(blob, side, q) { const b = await createImageBitmap(blob, { imageOrientation: 'from-image' }), k = Math.min(1, side / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * k)); c.height = Math.max(1, Math.round(b.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, c.width, c.height); b.close?.(); const o = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if (!o) throw new Error('obraz'); return o.arrayBuffer(); }
async function keep(day, pts, blob, x) {
  const L = day.photos ??= []; if (L.length >= MAX || L.some(p => Math.abs(p.t - x.t) < 500)) return false; const p = { k: Math.random().toString(36).slice(2, 9), t: Math.round(x.t) }, q = x.lat != null ? x : at(pts, x.t); p.lat = +q.lat.toFixed(5); p.lon = +q.lon.toFixed(5);
  await store.saveTile(big(day, p), await draw(blob, 1800, .82)); await store.saveTile(small(day, p), await draw(blob, 260, .8)); L.push(p); L.sort((a, b) => a.t - b.t); return true;
}
// Wybrane ręcznie (Safari). Zwraca { n dodane, no pominięte }.
export async function pick(day, pts, files) { let n = 0, no = 0; for (const f of files) try { const x = exif(await f.slice(0, 262144).arrayBuffer()); if (why(pts, x)) { no++; continue; } if (await keep(day, pts, f, x)) n++; } catch { no++; } if (n) await store.saveDay(day); return { n, no }; }
// Z galerii iPhone'a: część natywna szuka po czasie i miejscu, my zapisujemy pomniejszone kopie.
export async function scan(day, pts, ask = true) {
  if (!native || pts.length < 2) return null; const s = Math.max(1, Math.floor(pts.length / 600)), track = pts.filter((_, i) => i % s === 0).map(p => [p.lat, p.lon]), r = await native('photos', { from: pts[0].t - HOUR / 2, to: pts.at(-1).t + HOUR / 2, track, far: FAR, ask }); if (r.status !== 'ok') return { status: r.status, n: 0 }; let n = 0;
  for (const x of r.list.slice(0, MAX)) { if ((day.photos ?? []).some(p => Math.abs(p.t - x.t) < 500) || (day.nophoto ?? []).includes(Math.round(x.t))) continue; const b = await native('photo', { id: x.id, side: 1800 }).catch(() => null); if (!b) continue; if (await keep(day, pts, new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'image/jpeg' }), x)) n++; }
  if (n) await store.saveDay(day); return { status: 'ok', n };
}
const url = async k => { const b = await store.tile(k).catch(() => null); return b ? URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })) : null; };
export const thumb = (d, p) => url(small(d, p)), full = (d, p) => url(big(d, p));
export async function drop(d, p) { d.photos = d.photos.filter(x => x !== p); (d.nophoto ??= []).push(p.t); await store.removeTiles([big(d, p), small(d, p)]); await store.saveDay(d); }
export const clear = d => store.removeTiles((d.photos ?? []).flatMap(p => [big(d, p), small(d, p)]));
export const bare = ({ photos, nophoto, ...d }) => d; // dzień bez zdjęć: do kopii i na konto
