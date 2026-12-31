// Cele: ile przejechać w dniu, tygodniu, miesiącu, sezonie i roku. Liczą się same z zapisanych dni i trwającej jazdy.
import { of, down } from './sports.js';
const KEY = 'arlberg.cele';
export const METRIC = { dist: 'Dystans', drop: 'Metry w dół', runs: 'Zjazdy', days: 'Dni na nartach', spots: 'Ośrodki', up: 'Metry w górę' };
export const PERIOD = { day: 'Dziś', once: 'Jutro', week: 'Tydzień', month: 'Miesiąc', season: 'Sezon', year: 'Rok' };
const ok = g => g && METRIC[g.m] && PERIOD[g.p] && Number.isFinite(g.v) && g.v > 0 && (g.p !== 'once' || Number.isFinite(g.at));
let a = []; try { a = JSON.parse(localStorage.getItem(KEY) ?? '[]').filter(ok); } catch { /* tryb prywatny */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* do zamknięcia */ } };
const order = Object.keys(PERIOD);
// „Jutro” to cel na jeden dzień (at: północ tego dnia). Po północy staje się dzisiejszy, a gdy dzień minie, znika z listy.
const midnight = (now, plus = 0) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + plus); return +d; };
export const tomorrow = (now = Date.now()) => midnight(now, 1);
export const isToday = (g, now = Date.now()) => g.p === 'day' || (g.p === 'once' && g.at === midnight(now));
export const label = (g, now = Date.now()) => g.p === 'once' && g.at === midnight(now) ? PERIOD.day : PERIOD[g.p];
export const list = (now = Date.now()) => a.filter(g => g.p !== 'once' || g.at >= midnight(now)).sort((x, y) => (isToday(y, now) - isToday(x, now)) || order.indexOf(x.p) - order.indexOf(y.p));
// Cele na dziś; jednorazowy zastępuje codzienny dla tej samej rzeczy.
export const today = (now = Date.now()) => { const L = list(now).filter(g => isToday(g, now)), once = new Set(L.filter(g => g.p === 'once').map(g => g.m)); return L.filter(g => g.p === 'once' || !once.has(g.m)); };
export const add = g => { if (!ok(g)) return false; const id = `${g.m}-${g.p}${g.p === 'once' ? `-${g.at}` : ''}`; a = a.filter(x => x.id !== id && (x.p !== 'once' || x.at >= midnight(Date.now()))); a.push({ id, m: g.m, p: g.p, v: g.v, ...(g.p === 'once' ? { at: g.at } : {}) }); save(); return true; };
export const remove = id => { a = a.filter(x => x.id !== id); save(); };
export const load = x => { if (!a.length && Array.isArray(x)) { x.filter(ok).slice(0, 30).forEach(add); } };
export const wipe = () => { a = []; save(); };
export function from(p, now = Date.now()) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  if (p === 'week') d.setDate(d.getDate() - (d.getDay() + 6) % 7); if (p === 'month') d.setDate(1); if (p === 'year') d.setMonth(0, 1); if (p === 'season') d.setFullYear(d.getFullYear() - (d.getMonth() < 6), 6, 1); return +d;
}
// Koniec okresu, żeby policzyć tempo.
export function until(p, now = Date.now()) { const d = new Date(from(p, now)); if (p === 'day') d.setDate(d.getDate() + 1); if (p === 'week') d.setDate(d.getDate() + 7); if (p === 'month') d.setMonth(d.getMonth() + 1); if (p === 'year' || p === 'season') d.setFullYear(d.getFullYear() + 1); return +d; }
const key = s => `${s.name}|${s.cc}`, dayOf = t => new Date(t).toDateString();
export function value(m, days) {
  const d = days.filter(x => x.stats); if (m === 'days') return new Set(d.filter(x => x.stats.runs > 0).map(x => dayOf(x.start))).size; if (m === 'spots') return new Set(d.flatMap(x => (x.spots ?? []).map(key))).size;
  return d.filter(x => m === 'dist' ? !of(x).motor : m === 'up' || down(x)).reduce((s, x) => s + (x.stats[m] ?? 0), 0); // dystans ze wszystkich sportów oprócz skutera
}
// Początek i koniec liczenia konkretnego celu.
export const span = (g, now = Date.now()) => g.p === 'once' ? [g.at, midnight(g.at + 36e5 * 3, 1)] : [from(g.p, now), until(g.p, now)];
export const progress = (g, days, now = Date.now()) => { const [f, u] = span(g, now), v = value(g.m, days.filter(d => d.start >= f && d.start < u && d.start <= now)); return { v, part: Math.min(1, v / g.v), done: v >= g.v }; };

// --- porównania
export const ROWS = [['max', 'Prędkość maks.'], ['avg', 'Średnia prędkość'], ['drop', 'Metry w dół'], ['dist', 'Dystans'], ['runs', 'Zjazdy'], ['lifts', 'Wyciągi'], ['ski', 'Czas jazdy'], ['high', 'Najwyższy punkt']], MOVE = [['dist', 'Dystans'], ['ski', 'Czas ruchu'], ['up', 'Metry w górę'], ['avg', 'Średnia prędkość'], ['max', 'Prędkość maks.'], ['high', 'Najwyższy punkt']];
const ADD = ['up', 'drop', 'dist', 'runs', 'lifts', 'ski'];
export function sum(days) { const s = days.map(d => d.stats), o = {}; for (const k of ADD) o[k] = s.reduce((n, x) => n + (x[k] ?? 0), 0); o.max = Math.max(0, ...s.map(x => x.max ?? 0)); o.high = Math.max(...s.map(x => x.high ?? -Infinity)); o.avg = o.ski ? o.dist / (o.ski / 1000) : 0; return o; }
export function mean(days) { const o = sum(days), n = days.length || 1; for (const k of ADD) o[k] /= n; o.max = days.reduce((s, d) => s + (d.stats.max ?? 0), 0) / n; const h = days.map(d => d.stats.high).filter(Number.isFinite); o.high = h.reduce((s, x) => s + x, 0) / (h.length || 1); return o; }
export const best = days => Object.fromEntries([...ROWS, ...MOVE].map(([k]) => [k, Math.max(...days.map(d => d.stats[k] ?? 0))]));
