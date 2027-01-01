// Ekran „Jazda” przed startem i zakładka „Cele”: kafelki z tego, co już wiadomo, żeby nie świeciły pustką.
import { t, locale } from './i18n.js';
import { U, num, kmh, alt, km, hm, esc } from './fmt.js';
import { S } from './settings.js';
import { KIND, sun } from './scene.js';
import { pic } from './meteo.js';
import { book, facts, mini, deg, hard } from './piste.js';
import * as goals from './goals.js';
const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, R = I('<path d="m9 5 7 7-7 7"/>'), cell = (k, v, u) => `<b class="k-${k}">${v}<small>${u}</small></b>`, temp = c => `${num(S.unit === 'mi' ? c * 1.8 + 32 : c).replace('-', '−')}°`;
const wide = f => { const [v, u] = km(f).split(' '); return [v, u]; };

export function lastDay(d, { title, runs, down }) {
  if (!d) return ''; const s = d.stats, dn = down(d);
  return `<button class="lrun" data-day="${esc(d.id)}"><span class="lh"><small>${title(d.start)}</small>${R}</span><span class="lq">${dn ? cell('ru', num(s.runs), runs(s.runs)) : cell('up', alt(s.up ?? 0), `${U.h} ${t('w górę')}`)}${cell('sp', kmh(s.max), U.v)}${dn ? cell('dr', alt(s.drop), `${U.h} ${t('w dół')}`) : ''}${cell('di', ...wide(s.dist))}</span></button>`;
}
// Trasa, której jeszcze nie było. Zmienia się codziennie albo po dotknięciu „Inna”.
export function find(e, got, n) {
  const all = book(e).runs.filter(r => (r.name || r.ref) && ['green', 'blue', 'red', 'black'].includes(r.c) && facts(e, r).len > 700), isNew = all.filter(r => ![...r.keys].some(k => got.has(k))), a = isNew.length ? isNew : all; if (!a.length) return null;
  const d = new Date(), day = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate(); return { g: a[(day * 7919 + n * 104729) % a.length], fresh: isNew.length > 0 };
}
export function findCard(e, x, badge) {
  if (!x) return ''; const f = facts(e, x.g);
  return `<div class="lrun fnd"><span class="lh"><small>${x.fresh ? t('Tu jeszcze nie byłeś') : t('Trasa na dziś')}</small><button data-a="other">${I('<path d="M20 11a8 8 0 0 0-14-4.500L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4.500l2-2.500M20 20v-5h-5"/>')}${t('Inna')}</button></span><button class="fb" data-o="p${x.g.segs[0].id}"><span class="ln">${badge(x.g)}<small>${hard(x.g)}</small></span>${mini(f)}<span class="lq">${cell('sp', `${num(deg(f.max))}°`, t('najstromiej'))}${cell('di', ...wide(f.len))}${cell('dr', alt(f.drop), `${U.h} ${t('w dół')}`)}</span></button></div>`;
}
// Jutro na szczycie, z prognozy godzinowej (te same dane, co w oknie pogody).
export function tomorrow(w) {
  if (!w?.a?.length) return ''; const d0 = w.now.slice(0, 10), d = [...new Set(w.a.map(x => x.d))].find(x => x > d0), a = w.a.filter(x => x.d === d && Number.isFinite(x.temp)), b = a.filter(x => x.h >= 8 && x.h <= 16), q = b.length ? b : a; if (!q.length) return ''; const snow = a.reduce((s, x) => s + x.snow, 0), noon = q.find(x => x.h === 12) ?? q[0];
  return `<button class="tile" data-a="wxt"><small>${t('Jutro na {0}', `${alt(w.top.h)} ${U.h}`)}</small><span class="wt1">${temp(noon.temp)}${pic(noon.code, 1)}</span><b>${t(KIND(noon.code))}</b><small>${t('porywy {0}', `${kmh(Math.max(...q.map(x => x.gust)))} ${U.v}`)}${snow >= .5 ? `, ${t('śnieg {0} cm', num(snow))}` : ''}</small></button>`;
}
export function season(all, { runs, days }) {
  const a = all.filter(x => x.start >= goals.from('season') && x.stats.runs > 0); if (!a.length) return ''; const n = goals.value('days', a), s = goals.sum(a);
  return `<button class="tile" data-a="hist"><small>${t('Ten sezon razem')}</small><span class="wt1">${num(n)}<em>${days(n)}</em></span><b>${km(s.dist)}</b><small>${num(s.runs)} ${runs(s.runs)}, ${alt(s.drop)} ${U.h} ${t('w dół')}</small></button>`;
}
export function collection(got, all) {
  if (!all) return ''; const f = got / all; return `<button class="tile" data-a="col"><small>${t('Kolekcja tras')}</small><span class="wt1">${num(got)}<em>${t('z {0}', num(all))}</em></span><div class="bar"><i style="width:${Math.max(got ? 2 : 0, f * 100).toFixed(1)}%"></i></div><small>${got ? t('{0}% tras w tym rejonie', num(f * 100, f < .1 ? 1 : 0)) : t('Pierwsza czeka na Ciebie')}</small></button>`;
}
export function record(all, shortDate) {
  const x = all.filter(d => d.stats.max > 0).reduce((a, b) => b.stats.max > (a?.stats.max ?? 0) ? b : a, null); return x ? `<button class="tile" data-day="${esc(x.id)}"><small>${t('Rekord prędkości')}</small><span class="wt1 k-sp">${kmh(x.stats.max)}<em>${U.v}</em></span><small>${esc(shortDate(x.start))}</small></button>` : '';
}
export const sunUp = e => sun(Date.now(), e.origin[1], e.origin[0]).alt > -.83;

// --- zakładka „Cele”
const iso = x => { const d = new Date(x); d.setHours(0, 0, 0, 0); return d; };
export function week(all, now = Date.now()) {
  const from = iso(goals.from('week', now)), day = k => { const d = new Date(from); d.setDate(d.getDate() + k); return d; }, sum = k => goals.value('dist', all.filter(x => x.start >= +day(k) && x.start < +day(k + 1))), v = Array.from({ length: 7 }, (_, k) => sum(k)), top = Math.max(...v, 1), tot = v.reduce((a, b) => a + b, 0), old = Array.from({ length: 7 }, (_, k) => sum(k - 7)).reduce((a, b) => a + b, 0), cur = (new Date(now).getDay() + 6) % 7;
  return `<h2>${t('Ten tydzień')}</h2><div class="tile wk"><p><span class="wt1">${wide(tot)[0]}<em>${wide(tot)[1]}</em></span><small>${old ? t('poprzedni: {0}', km(old)) : ''}</small></p><div>${v.map((x, k) => `<span class="${k === cur ? 'now' : ''}"><small>${x ? wide(x)[0] : ''}</small><i style="height:${Math.max(3, x / top * 100).toFixed(0)}%"></i><em>${day(k).toLocaleDateString(locale(), { weekday: 'short' }).replace('.', '')}</em></span>`).join('')}</div></div>`;
}
export function records(all, shortDate) {
  const a = all.filter(d => d.stats.runs > 0); if (!a.length) return ''; const F = [['drop', 'dr', 'Najwięcej w dół', v => `${alt(v)} ${U.h}`], ['dist', 'di', 'Najdłuższy dystans', km], ['runs', 'ru', 'Najwięcej zjazdów', v => num(v)], ['max', 'sp', 'Prędkość maks.', v => `${kmh(v)} ${U.v}`]];
  return `<h2>${t('Rekordy jednego dnia')}</h2><ul class="rec">${F.map(([k, c, n, f]) => { const x = a.reduce((p, q) => (q.stats[k] ?? 0) > (p.stats[k] ?? 0) ? q : p); return `<li class="k-${c}"><button data-day="${esc(x.id)}"><span>${t(n)}<small>${esc(shortDate(x.start))}</small></span><b>${f(x.stats[k] ?? 0)}</b></button></li>`; }).join('')}</ul>`;
}
// Podpowiedzi celów, których jeszcze nie ma. Gdy próg już padł, proponujemy następny.
const TIP = [['days', 'season', 20, 'ti'], ['drop', 'week', 25000, 'dr'], ['dist', 'season', 5e5, 'di'], ['runs', 'day', 15, 'ru'], ['spots', 'season', 5, 'pk'], ['dist', 'week', 15e4, 'di']];
export function tips(all, fmt) {
  const has = new Set(goals.list().map(g => `${g.m}|${g.p}`)), a = TIP.filter(([m, p]) => !has.has(`${m}|${p}`)).slice(0, 3).map(([m, p, v, c]) => { const g = { m, p, v }, now = goals.progress(g, all).v; if (p !== 'day' && now >= v) g.v = v * (Math.floor(now / v) + 1); return { ...g, now, c }; }); if (!a.length) return '';
  return `<h2>${t('Podpowiedzi')}</h2><ul class="rec tip">${a.map(g => `<li class="k-${g.c}"><button data-tip="${g.m}|${g.p}|${g.v}"><span>${t(goals.PERIOD[g.p])}: ${t(goals.METRIC[g.m])}<small>${t('masz już {0}', fmt(g.m, g.now))}</small></span><b>${fmt(g.m, g.v)}</b>${I('<path d="M12 5v14M5 12h14"/>')}</button></li>`).join('')}</ul>`;
}
