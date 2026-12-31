// Opinia o aplikacji: gwiazdki i opis. Trafia do bazy, z której czyta tylko jej właściciel. Bez zasięgu czeka w telefonie.
import { SERVER } from './serwer.js';
import { lang } from './i18n.js';
const KEY = 'arlberg.opinia', DAY = 864e5; let st = { done: false, next: 0, out: [] };
try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { /* tryb prywatny */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* do zamknięcia */ } };
export const on = !!SERVER, due = () => on && !st.done && Date.now() >= st.next;
export const later = () => { st.next = Date.now() + 3 * DAY; save(); };
export const never = () => { st.done = true; save(); };
let busy = null; export const flush = () => busy ??= (async () => {
  for (const x of on ? [...st.out] : []) { const { id, ...o } = x, r = await fetch(`${SERVER}/o/${id}.json?print=silent`, { method: 'PUT', body: JSON.stringify({ ...o, t: { '.sv': 'timestamp' } }), signal: AbortSignal.timeout(12000) }); if (!r.ok && r.status !== 401) throw 0; st.out = st.out.filter(y => y !== x); save(); if (!r.ok) return 'no'; }
  return 'ok';
})().catch(() => 'wait').finally(() => busy = null);
export function send(stars, text) { st.done = true; st.out.push({ id: [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''), g: stars, x: text.trim().slice(0, 1000), l: lang() }); save(); return flush(); }
