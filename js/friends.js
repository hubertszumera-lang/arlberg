// Znajomi na mapie. Pozycja jest szyfrowana w telefonie, klucz jest tylko w linku zaproszenia.
// Baza: p/<id> ostatnia pozycja, i/<id> zaproszenia dla właściciela, w/<id> tajny klucz zapisu (nikt go nie odczyta).
import { SERVER } from './serwer.js';
import { isPic, tag } from './photo.js';
const KEY = 'arlberg.znajomi', enc = new TextEncoder(), dec = new TextDecoder(), C = () => globalThis.crypto.subtle;
export const OLD = 12 * 36e5, EVERY = 15000;
export const b64u = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const rnd = n => crypto.getRandomValues(new Uint8Array(n)), join = (...a) => { const o = new Uint8Array(a.reduce((s, x) => s + x.byteLength, 0)); let i = 0; for (const x of a) { o.set(new Uint8Array(x), i); i += x.byteLength; } return o; };
const aes = k => C().importKey('raw', k, 'AES-GCM', false, ['encrypt', 'decrypt']);
async function lock(k, o) { const iv = rnd(12); return b64u(join(iv, await C().encrypt({ name: 'AES-GCM', iv }, await aes(k), enc.encode(JSON.stringify(o))))); }
async function open(k, s) { const b = raw(s); return JSON.parse(dec.decode(await C().decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await aes(k), b.slice(12)))); }

const EC = { name: 'ECDH', namedCurve: 'P-256' };
const shared = async (prv, pub, e) => new Uint8Array(await C().digest('SHA-256', join(await C().deriveBits({ name: 'ECDH', public: await C().importKey('raw', pub, EC, false, []) }, prv, 256), e))).slice(0, 16);
// Wizytówka: czyta ją tylko właściciel zaproszenia, inni znajomi nie.
export async function seal(pub, o) { const p = await C().generateKey(EC, false, ['deriveBits']), e = new Uint8Array(await C().exportKey('raw', p.publicKey)); return `${b64u(e)}.${await lock(await shared(p.privateKey, raw(pub), e), o)}`; }
export async function unseal(prv, s) { const [e, c] = s.split('.'), E = raw(e); return open(await shared(await C().importKey('jwk', prv, EC, false, ['deriveBits']), E, E), c); }
export async function identity() { const p = await C().generateKey(EC, true, ['deriveBits']); return { id: b64u(rnd(16)), key: b64u(rnd(16)), w: b64u(rnd(16)), pub: b64u(await C().exportKey('raw', p.publicKey)), prv: await C().exportKey('jwk', p.privateKey) }; }
export const code = (me, name) => `z=${b64u(join(raw(me.id), raw(me.key), raw(me.pub)))}.${b64u(enc.encode(name))}`;
export function parse(s) {
  const m = /z=([\w-]{130})\.([\w-]{1,200})/.exec(s); if (!m) return null;
  try { const b = raw(m[1]); if (b[32] !== 4) return null; return { id: b64u(b.slice(0, 16)), key: b64u(b.slice(16, 32)), pub: b64u(b.slice(32)), name: clean(dec.decode(raw(m[2]))) }; } catch { return null; }
}
export const clean = s => String(s ?? '').replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 24);
const isCard = c => c && [c.id, c.key].every(x => /^[\w-]{22}$/.test(x)) && /^[\w-]{87}$/.test(c.pub);

let st = { me: null, name: '', live: false, stats: true, fin: null, pic: '', picAt: '', friends: [], olds: [], out: [], del: [] };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { /* tryb prywatny */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* do zamknięcia */ } };
export const state = () => st, on = !!SERVER, last = new Map(), stats = new Map(); let net = null; export const offline = () => net === false;

async function call(method, path, body) {
  try { const r = await fetch(`${SERVER}/${path}.json${method === 'GET' ? '' : '?print=silent'}`, { method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(12000), cache: 'no-store' }); net = true; if (!r.ok) throw new Error(`serwer ${r.status}`); return method === 'GET' ? r.json() : null; }
  catch (e) { if (!/^serwer/.test(e.message)) net = false; throw e; }
}
const NOW = { '.sv': 'timestamp' }, proof = me => ({ [`w/${me.id}`]: { k: me.w, t: NOW } });
export async function me() { if (!st.me) { st.me = await identity(); save(); } return st.me; }
export function rename(n) { n = clean(n); if (!n || n === st.name) return; st.name = n; save(); }
export async function link(base) { return `${base}#${code(await me(), st.name)}`; }

// --- moje statystyki: s ostatni dzień (u: kiedy), z sezon. r zjazdy, d metry w dół, k dystans w m, m maks. w 0,1 m/s, j dni
let extra = null, ending = null;
export const pack = (s, u, z) => { const f = x => ({ r: Math.round(x.runs), d: Math.round(x.drop), k: Math.round(x.dist), m: Math.round(x.max * 10), ...(x.days ? { j: x.days } : {}) }); return { ...(s ? { s: f(s), u: Math.round(u) } : {}), z: f(z) }; };
export const setExtra = x => { extra = x; }; export const getExtra = () => ({ ...(st.stats && extra ? extra : {}), ...(st.pic ? { f: tag(st.pic) } : {}) });
export async function setPic(s) { st.pic = s; save(); if (st.live) await flush(); }
const count = x => x && ['r', 'd', 'k', 'm'].every(k => Number.isFinite(x[k]) && x[k] >= 0 && x[k] < 1e9) ? { runs: x.r, drop: x.d, dist: x.k, max: Math.min(x.m / 10, 99), days: Number.isFinite(x.j) ? x.j : 0 } : null;

// --- moja pozycja
let sent = 0, busy = false, ver = 0;
export async function send(p, force) {
  if (!on || !st.live || !st.name || busy || (!force && Date.now() - sent < EVERY)) return; busy = true; ending = st.fin = null; flush(); const v = ver;
  try { const m = await me(), d = await lock(raw(m.key), { a: +p.lat.toFixed(5), o: +p.lon.toFixed(5), h: p.alt == null ? null : Math.round(p.alt), v: +(p.spd ?? 0).toFixed(1), t: p.t, n: st.name, ...getExtra() }); if (v !== ver) return; sent = Date.now(); await call('PATCH', '', { ...proof(m), [`p/${m.id}`]: { d, t: NOW } }); if (v !== ver) { if (ending && m === st.me) { st.fin = ending; save(); await flush(); } else await hide(m); } } catch { /* następna próba za chwilę */ } finally { busy = false; }
}
// Usuwa pozycję z serwera. Bez zasięgu zapamiętuje i ponawia.
export async function hide(m = st.me) { ver++; sent = 0; ending = null; st.fin = null; if (!m || !on) return; if (!st.del.some(x => x.id === m.id)) st.del.push({ id: m.id, w: m.w }); save(); await flush(); }
// Koniec jazdy: pozycja znika, zostają same statystyki (jeśli są włączone).
export async function end() {
  if (!on || !st.live || !st.name) return; if (!st.stats || !extra) return hide(); await me(); ver++; sent = 0; st.fin = ending = { n: st.name, t: Date.now(), ...getExtra() }; save(); await flush();
}
export async function setStats(v, riding) { st.stats = v; save(); if (!riding) await end(); }
let fl = null; const flush = () => fl ??= (async () => {
  for (const x of [...st.del]) { await call('PATCH', '', { ...proof(x), [`p/${x.id}`]: null }); st.del = st.del.filter(y => y !== x); save(); call('PATCH', '', { ...proof(x), [`a/${x.id}`]: null }).catch(() => {}); if (st.me?.id === x.id) st.picAt = ''; }
  if (st.live && st.me && st.picAt !== `${st.me.id}|${st.pic && tag(st.pic)}`) { const k = `${st.me.id}|${st.pic && tag(st.pic)}`, m = st.me; await call('PATCH', '', { ...proof(m), [`a/${m.id}`]: st.pic ? { d: await lock(raw(m.key), { p: st.pic }), t: NOW } : null }).then(() => { st.picAt = k; save(); }).catch(() => {}); }
  if (st.fin) { const x = st.fin, m = await me(), d = await lock(raw(m.key), x); await call('PATCH', '', { ...proof(m), [`p/${m.id}`]: { d, t: NOW } }); if (st.fin === x) { st.fin = null; save(); } }
  for (const x of [...st.out]) { await call('PUT', `i/${x.to}/${x.from}`, x.card); st.out = st.out.filter(y => y !== x); save(); }
})().catch(() => {}).finally(() => fl = null);
export async function live(v) { st.live = v; save(); if (!v) await hide(); }

// --- znajomi
async function card(f, old) { const m = await me(); st.out.push({ to: f.id, from: b64u(rnd(16)), card: await seal(f.pub, { id: m.id, key: m.key, pub: m.pub, n: st.name, old }) }); save(); }
export async function add(f) {
  const m = await me(); if (f.id === m.id || st.olds.some(o => o.id === f.id)) return 'self'; const x = st.friends.find(y => y.id === f.id); if (x) return 'known';
  st.friends.push({ id: f.id, key: f.key, pub: f.pub, name: f.name || '?' }); save(); await card(f); await flush(); return 'ok';
}
// Usunięty znajomy zna mój stary klucz, więc zmieniam klucz i wysyłam nowy pozostałym.
export async function remove(id) {
  st.friends = st.friends.filter(f => f.id !== id); last.delete(id); stats.delete(id); const o = await me(); st.me = await identity(); st.olds = [o, ...st.olds].slice(0, 5); save();
  for (const f of st.friends) await card(f, o.id); await hide(o);
}
async function inbox(m) {
  const a = await call('GET', `i/${m.id}`), names = []; if (!a) return names; const gone = proof(m);
  for (const [k, s] of Object.entries(a)) {
    gone[`i/${m.id}/${k}`] = null; let c; try { c = await unseal(m.prv, s); } catch { continue; } if (!isCard(c) || c.id === st.me.id) continue;
    const f = st.friends.find(f => f.id === c.id || (c.old && f.id === c.old)), n = clean(c.n) || '?';
    if (f) { last.delete(f.id); Object.assign(f, { id: c.id, key: c.key, pub: c.pub, name: n }); } else if (st.friends.length < 30) { st.friends.push({ id: c.id, key: c.key, pub: c.pub, name: n }); names.push(n); }
  }
  save(); await call('PATCH', '', gone).catch(() => {}); return names;
}
let syncing = null;
// Pobiera pozycje i nowe zaproszenia. Zwraca imiona nowych znajomych.
export const sync = (box = false) => syncing ??= (async () => {
  if (!on) return []; if (st.del.length || st.out.length || st.fin) await flush(); let names = [];
  if (box && st.me) for (const m of [st.me, ...st.olds]) names.push(...await inbox(m).catch(() => []));
  await Promise.all(st.friends.map(async f => {
    let x; try { x = await call('GET', `p/${f.id}`); } catch { return; } if (!x) { last.delete(f.id); stats.delete(f.id); return; }
    try { const q = await open(raw(f.key), x.d); if (!Number.isFinite(q.t)) throw 0; const s = count(q.s), z = count(q.z); if (s || z) stats.set(f.id, { s, u: +q.u || 0, z }); else stats.delete(f.id);
      if (![q.a, q.o].every(Number.isFinite) || Math.abs(q.a) > 90 || Math.abs(q.o) > 180 || Date.now() - q.t > OLD) last.delete(f.id); else last.set(f.id, { lat: q.a, lon: q.o, alt: Number.isFinite(q.h) ? q.h : null, spd: +q.v || 0, t: q.t }); const g = typeof q.f === 'string' ? q.f.slice(0, 12) : ''; if (g !== (f.pf ?? '')) { let p = ''; if (g) try { p = (await open(raw(f.key), (await call('GET', `a/${f.id}`)).d)).p; } catch { p = null; } if (p !== null) { f.pic = isPic(p) ? p : ''; f.pf = g; save(); } }
      const n = clean(q.n); if (n && n !== f.name) { f.name = n; save(); } } catch { last.delete(f.id); }
  })); return names;
})().finally(() => syncing = null);
export async function wipe() { const m = st.me; st = { me: null, name: '', live: false, stats: true, fin: null, pic: '', picAt: '', friends: [], olds: [], out: [], del: [] }; extra = null; last.clear(); stats.clear(); save(); if (m) await hide(m); }
export const nativeConfig = () => on && st.live && st.name && st.me ? { url: `${SERVER}/.json?print=silent`, uid: st.me.id, w: st.me.w, key: b64uTo64(st.me.key), name: st.name } : { url: '' };
const b64uTo64 = s => btoa(String.fromCharCode(...raw(s)));
