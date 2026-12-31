// Konto i kopia w chmurze: dni ze śladem, cele, ustawienia i profil. Bez konta aplikacja działa tak samo.
import { SERVER, API_KEY, GOOGLE, AUTH, TOKEN, SITE } from './serwer.js';
import * as store from './store.js';
import { native } from './native.js';
import { bare } from './photos.js';
const KEY = 'arlberg.konto'; let st = { uid: null, email: '', refresh: '', last: null, gone: [], cfg: 0, at: 0 }, tok = null;
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { /* tryb prywatny */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* do zamknięcia */ } };
export const on = !!(SERVER && API_KEY), user = () => st.uid ? { uid: st.uid, email: st.email, at: st.at } : null, other = () => st.last && st.last !== st.uid;
let flag = !!globalThis.ARLBERG_GOOGLE; export const google = () => on && !!GOOGLE && flag;
export const ready = on && !flag ? fetch(`${native ? SITE : ''}world/flagi.json`, { cache: 'no-store', signal: AbortSignal.timeout(8000) }).then(r => r.json()).then(j => flag = j.google === true).catch(() => false) : Promise.resolve(flag);
const SAY = { EMAIL_EXISTS: 'Konto z tym adresem już istnieje. Zaloguj się.', INVALID_LOGIN_CREDENTIALS: 'Zły adres lub hasło.', INVALID_PASSWORD: 'Zły adres lub hasło.', EMAIL_NOT_FOUND: 'Zły adres lub hasło.', INVALID_EMAIL: 'Sprawdź adres e-mail.', MISSING_PASSWORD: 'Wpisz hasło.', WEAK_PASSWORD: 'Hasło musi mieć co najmniej 6 znaków.', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'To hasło jest za słabe.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Za dużo prób. Spróbuj za kilka minut.', USER_DISABLED: 'To konto jest wyłączone.', CREDENTIAL_TOO_OLD_LOGIN_AGAIN: 'Zaloguj się jeszcze raz i powtórz.', OPERATION_NOT_ALLOWED: 'Ten sposób logowania nie jest jeszcze włączony.' };
async function auth(what, body) {
  let r; try { r = await fetch(`${AUTH}/accounts:${what}?key=${API_KEY}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) }); } catch { throw new Error('Brak połączenia. Sprawdź internet.'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(SAY[String(j.error?.message ?? '').split(' ')[0]] ?? 'Nie udało się zalogować. Spróbuj ponownie.'); return j;
}
const enter = j => { st.uid = j.localId; st.email = j.email ?? ''; st.refresh = j.refreshToken; tok = { t: j.idToken, x: Date.now() + (+j.expiresIn - 120) * 1000 }; save(); return user(); };
export const login = async (email, password) => enter(await auth('signInWithPassword', { email, password, returnSecureToken: true }));
export const signup = async (email, password) => enter(await auth('signUp', { email, password, returnSecureToken: true }));
export const reset = (email, lang) => auth('sendOobCode', { requestType: 'PASSWORD_RESET', email }).then(() => lang);
async function token() {
  if (tok && tok.x > Date.now()) return tok.t; if (!st.refresh) throw new Error('konto');
  const r = await fetch(`${TOKEN}?key=${API_KEY}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(st.refresh)}`, signal: AbortSignal.timeout(20000) });
  if (r.status === 400) { st.uid = null; st.refresh = ''; save(); throw new Error('wygasło'); } if (!r.ok) throw new Error('konto'); const j = await r.json(); st.refresh = j.refresh_token; tok = { t: j.id_token, x: Date.now() + (+j.expires_in - 120) * 1000 }; save(); return tok.t;
}

// --- Google: strona login.html odbiera odpowiedź i oddaje ją aplikacji
const NONCE = 'arlberg.nonce';
export async function withGoogle() {
  const n = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''), state = `${native ? 'app' : 'web'}.${n}`, url = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: GOOGLE, redirect_uri: `${native ? SITE : new URL('./', location.href).href}login.html`, response_type: 'id_token', scope: 'openid email profile', nonce: n, state, prompt: 'select_account' })}`;
  localStorage.setItem(NONCE, JSON.stringify({ n, state })); if (!native) { location.href = url; return null; } return finish(await native('google', { url }));
}
export async function finish(hash) {
  const q = new URLSearchParams(String(hash).replace(/^.*#/, '')), id = q.get('id_token'); let w = {}; try { w = JSON.parse(localStorage.getItem(NONCE) ?? '{}'); } catch { /* brak */ } localStorage.removeItem(NONCE); if (!id) return null;
  const part = id.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), claim = JSON.parse(atob(part)); if (!w.n || q.get('state') !== w.state || claim.nonce !== w.n) throw new Error('Nie udało się zalogować. Spróbuj ponownie.');
  return enter(await auth('signInWithIdp', { postBody: new URLSearchParams({ id_token: id, providerId: 'google.com', nonce: w.n }).toString(), requestUri: SITE, returnSecureToken: true }));
}

// --- kopia
async function db(method, path, body) { const r = await fetch(`${SERVER}/u/${st.uid}/${path}.json?auth=${await token()}${method === 'GET' ? '' : '&print=silent'}`, { method, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`kopia ${r.status}`); return method === 'GET' ? r.json() : null; }
const b64 = async blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob); });
export async function pack(pts) { const s = JSON.stringify(pts.map(p => [p.t, +p.lat.toFixed(6), +p.lon.toFixed(6), p.acc == null ? null : Math.round(p.acc), p.spd == null ? null : +p.spd.toFixed(2), p.alt == null ? null : +p.alt.toFixed(1)])); if (!globalThis.CompressionStream) return `j${s}`; return `g${await b64(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).blob())}`; }
export async function unpack(s) { const j = s[0] === 'j' ? s.slice(1) : await new Response(new Blob([Uint8Array.from(atob(s.slice(1)), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); return JSON.parse(j).filter(p => [p[0], p[1], p[2]].every(Number.isFinite)).map(([t, lat, lon, acc, spd, alt]) => ({ t, lat, lon, acc, spd, alt })); }
const okId = id => /^[\w-]{3,40}$/.test(id), mod = d => d.mod ?? d.end ?? d.start;
export const touch = () => { st.cfg = Date.now(); save(); }; export const forget = id => { if (st.uid) { st.gone.push(id); save(); } }, unforget = id => { st.gone = st.gone.filter(x => x !== id); save(); };
let busy = null; export const syncing = () => !!busy;
// conf: { get() → obiekt z celami, ustawieniami i profilem, put(obiekt) }. Zwraca liczbę dni pobranych z konta.
export const sync = conf => busy ??= (async () => {
  if (!st.uid || !navigator.onLine) return 0; const idx = await db('GET', 'idx') ?? {}, mine = (await store.days()).filter(d => !d.open && d.stats && okId(d.id)), local = new Map(mine.map(d => [d.id, d])); let got = 0;
  for (const id of [...st.gone]) { if (okId(id)) await db('PATCH', '', { [`idx/${id}`]: { u: Date.now(), x: 1 }, [`days/${id}`]: null }); st.gone = st.gone.filter(x => x !== id); delete idx[id]; save(); }
  for (const [id, r] of Object.entries(idx)) {
    const d = local.get(id); if (!okId(id)) continue; if (r.x) { if (d && mod(d) <= r.u) { await store.toTrash(id); local.delete(id); got++; } continue; } if (d && mod(d) >= r.u) continue;
    const x = await db('GET', `days/${id}`); if (!x?.m) continue; const m = JSON.parse(x.m); if (!m.stats || !Number.isFinite(m.start)) continue; if (!d) { await store.removeDay(id); await store.addPoints(id, await unpack(x.p)); } await store.saveDay({ ...m, id, open: false, mod: r.u, ...(d?.photos ? { photos: d.photos, nophoto: d.nophoto } : {}) }); local.delete(id); got++;
  }
  for (const [id, d] of local) { const r = idx[id]; if (r && !r.x && r.u >= mod(d)) continue; const u = mod(d), { id: _, ...m } = bare(d); await db('PATCH', '', { [`idx/${id}`]: { u }, [`days/${id}/m`]: JSON.stringify(m), ...(r && !r.x ? {} : { [`days/${id}/p`]: await pack(await store.points(id)) }) }); }
  const app = await db('GET', 'app'); if (app?.v && app.u > st.cfg) { conf.put(JSON.parse(app.v), !st.cfg); st.cfg = app.u; } else if (!app || st.cfg > app.u) { st.cfg ||= Date.now(); await db('PUT', 'app', { u: st.cfg, v: JSON.stringify(conf.get()) }); }
  st.last = st.uid; st.at = Date.now(); save(); return got;
})().finally(() => busy = null);
export async function logout() { await busy?.catch(() => {}); st = { ...st, uid: null, email: '', refresh: '', gone: [], at: 0 }; tok = null; save(); }
export const fresh = () => { st.last = null; st.cfg = 0; save(); };
export async function erase() { const t = await token(); await db('PUT', '', null); await auth('delete', { idToken: t }); await logout(); fresh(); }
