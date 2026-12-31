import { S } from './settings.js';
import { locale } from './i18n.js';
const cache = {}, F = d => cache[locale() + d] ??= new Intl.NumberFormat(locale(), { minimumFractionDigits: d, maximumFractionDigits: d });
const mi = () => S.unit === 'mi';
export const U = { get v() { return mi() ? 'mph' : 'km/h'; }, get h() { return mi() ? 'ft' : 'm'; } };
export const num = (v, d = 0) => F(d).format(v + 0 || 0);
export const toV = v => v * (mi() ? 2.236936 : 3.6);           // m/s na wybraną jednostkę
export const kmh = v => num(toV(v));
export const alt = m => num(mi() ? m * 3.28084 : m);
export const km = m => mi() ? `${num(m / 1609.344, 1)} mi` : m < 1000 ? `${num(m)} m` : `${num(m / 1000, 1)} km`;
export const hm = t => new Date(t).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
export const hms = t => new Date(t).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit', second: '2-digit' });
export const date = t => new Date(t).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
export const dur = ms => { const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
export const ms = t => { const s = Math.max(0, Math.round(t / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
