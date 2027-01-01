// Ekran jazdy w trakcie nagrywania: „Teraz” z kafelkami i „Statystyki”, czyli zjazdy po kolei jak na koniec dnia.
// Każda część ma własny element i zmienia się tylko wtedy, gdy zmieni się jej treść. Dzięki temu przycisk nie znika spod palca.
import { t } from './i18n.js';
import { U, num, kmh, alt, km, hm, dur, ms, esc, toV } from './fmt.js';
import { speedColor, look } from './map.js';
import { nextSun } from './scene.js';
import { HILL } from './wrapped.js';
const I = (d, c = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${c}">${d}</svg>`, L = '<path d="m15 5-7 7 7 7"/>', R = '<path d="m9 5 7 7-7 7"/>';
export const order = res => (res?.segs ?? []).map((g, i) => ({ g, i })).filter(x => x.g.type === 'run');
// Zjazd trwa, gdy jest ostatni i kończy się na najnowszym punkcie.
const going = (res, x, live) => live && x.i === res.segs.length - 1 && res.pts.at(-1).t - x.g.t1 < 15000;

// Prędkość jako kolorowa góra, wysokość jako cienka linia. Rozciąga się na szerokość karty.
export function chart(pts, g, h = 74) {
  const { a, b } = g, W = 300, t0 = pts[a].t, T = pts[b].t - t0 || 1, s = look().s, k = Math.max(1, Math.floor((b - a) / 140)), id = `lg${a}x${h}`; let top = toV(5), lo = Infinity, hi = -Infinity; for (let i = a; i <= b; i++) { top = Math.max(top, toV(pts[i].v)); lo = Math.min(lo, pts[i].hs); hi = Math.max(hi, pts[i].hs); }
  let up = '', hl = '', st = '', was = -1; for (let i = a; i <= b; i += k) { const p = pts[i], f = (p.t - t0) / T, x = (f * W).toFixed(1); up += `${up ? 'L' : 'M'}${x},${(h - toV(p.v) / (top * 1.08) * (h - 6)).toFixed(1)}`; hl += `${hl ? 'L' : 'M'}${x},${(6 + (hi - p.hs) / (hi - lo || 1) * (h - 16)).toFixed(1)}`; if (f - was > .012) { st += `<stop offset="${f.toFixed(3)}" stop-color="${speedColor(p.v, s)}"/>`; was = f; } }
  return `<svg class="lc" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0">${st}</linearGradient></defs><path d="M0,${h}${up.replace('M', 'L')}L${W},${h}Z" fill="url(#${id})" opacity=".3" stroke="none"/><path d="${hl}" class="hl"/><path d="${up}" stroke="url(#${id})" class="up"/></svg>`;
}
const cell = (k, l, v, u) => `<div class="k-${k}"><dt>${l}</dt><dd>${v}${u ? ` <small>${u}</small>` : ''}</dd></div>`, names = (g, badge, dn) => g.pistes.filter(p => !p.off).slice(0, 3).map(badge).join('') || `<b>${dn ? t('Zjazd') : t('Odcinek')}</b>`;

// --- „Teraz”
export function last(res, { badge, live, dn }) {
  const x = order(res).at(-1); if (!x) return ''; const { g, i } = x, on = going(res, x, live), [d, u] = km(g.dist).split(' ');
  return `<button class="lrun" data-run="${i}"><span class="lh"><small>${on ? `<i class="on"></i>${t('Trwa zjazd')}` : `${t('Ostatni zjazd')}, ${hm(g.t0)}`}</small>${I(R)}</span><span class="ln">${names(g, badge, dn)}</span>${chart(res.pts, g, 58)}<span class="lq"><b class="k-sp">${kmh(g.max)}<small>${U.v}</small></b><b class="k-dr">${alt(dn ? g.drop : g.climb ?? 0)}<small>${U.h} ${dn ? t('w dół') : t('w górę')}</small></b><b class="k-di">${d}<small>${u}</small></b><b class="k-ti">${ms(g.t1 - g.t0)}</b></span></button>`;
}
// Na co poszedł dzień: jazda, wyciągi i postoje.
export function split(res, now) {
  const s = res?.stats; if (!s?.t0) return ''; const sum = k => res.segs.filter(g => g.type === k).reduce((n, g) => n + g.t1 - g.t0, 0), all = Math.max(1, now - s.t0), ski = sum('run'), up = sum('lift'), rest = Math.max(0, all - ski - up), P = [['di', 'jazda', ski], ['ti', 'wyciągi', up], ['au', 'postoje', rest]]; if (all < 12e4) return '';
  return `<div class="tile"><small>${t('Czas na stoku: {0}', dur(all))}</small><div class="sp">${P.map(([k, , v]) => `<i class="k-${k}" style="flex:${(v / all).toFixed(3)}"></i>`).join('')}</div><div class="sl">${P.map(([k, n, v]) => `<span class="k-${k}"><i></i>${t(n)} <b>${dur(v)}</b></span>`).join('')}</div></div>`;
}
let day = { k: '' }; function light(e, now) { // wschód i zachód liczymy raz na dzień i rejon
  const d = new Date(now); d.setHours(0, 0, 0, 0); const k = `${e.id}|${+d}`; if (day.k !== k) { const a = nextSun(+d, e.origin[1], e.origin[0]), b = a && nextSun(a.t + 60000, e.origin[1], e.origin[0]); day = { k, up: a && !a.set ? a.t : null, down: b?.set ? b.t : null }; } return day;
}
export function sunTile(e, now) {
  const q = e && light(e, now); if (!q?.up || !q.down) return ''; const f = (now - q.up) / (q.down - q.up), on = f >= 0 && f <= 1, left = on ? q.down - now : 0, a = Math.PI * (1 - Math.min(1, Math.max(0, f))), x = 60 + 50 * Math.cos(a), y = 56 - 46 * Math.sin(a);
  return `<div class="tile"><small>${on ? t('Do zachodu') : t('Słońce')}</small><svg class="arc" viewBox="0 0 120 62" aria-hidden="true"><path d="M10 56a50 46 0 0 1 100 0" class="t"/>${on ? `<path d="M10 56A50 46 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" class="v"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7"/>` : ''}<path d="M2 57h116" class="t"/></svg><b>${on ? dur(Math.round(left / 6e4) * 6e4) : f < 0 ? t('Wschód {0}', hm(q.up)) : t('Zachód {0}', hm(q.down))}</b>${on ? `<small>${t('Zachód {0}', hm(q.down))}</small>` : ''}</div>`;
}
export function wxTile(w) { if (!w) return ''; const f = U.h === 'ft'; return `<button class="tile" data-a="wx"><small>${t('Pogoda na {0}', `${alt(w.top)} ${U.h}`)}</small><span class="wt1">${num(f ? w.temp * 1.8 + 32 : w.temp).replace('-', '−')}°</span><b>${t(w.kind)}</b><small>${t('wiatr {0}', `${kmh(w.wind)} ${U.v}`)}${w.fresh >= 1 ? `, ${t('świeży śnieg {0} cm', num(w.fresh))}` : ''}</small></button>`; }
export function highTile(res, h) {
  if (!res?.pts.length || h == null) return ''; let lo = h, hi = h; for (const p of res.pts) { if (p.hs < lo) lo = p.hs; if (p.hs > hi) hi = p.hs; } const f = (h - lo) / (hi - lo || 1);
  return `<div class="tile hi"><small>${t('Jesteś na')}</small><span class="wt1">${alt(h)}<em>${U.h}</em></span><div class="ga"><i style="left:${(f * 100).toFixed(0)}%"></i></div><small class="lr"><span>${alt(lo)}</span><span>${alt(hi)} ${U.h}</span></small></div>`;
}
// Suma metrów w dół jako kolejne góry: najpierw Giewont, na końcu Everest.
export function hill(m, dn) {
  const i = HILL.findIndex(x => m < x[1]), x = HILL[i < 0 ? HILL.length - 1 : i], f = Math.min(1, m / x[1]), done = HILL[i < 0 ? HILL.length - 1 : i - 1], y = 54 - 46 * f;
  return `<div class="tile"><small>${dn ? t('Zjechane jak z góry') : t('W górę jak na')}</small><svg class="mt" viewBox="0 0 120 58" aria-hidden="true"><defs><clipPath id="mtc"><rect x="0" y="${y.toFixed(1)}" width="120" height="58"/></clipPath></defs><path d="M6 54 42 22l12 11L74 8l40 46Z" class="t"/><path d="M6 54 42 22l12 11L74 8l40 46Z" class="v" clip-path="url(#mtc)"/></svg><b>${esc(x[0])}: ${num(f * 100)}%</b><small>${done && i !== 0 ? `${esc(done[0])} ✓` : t('{0} z {1}', alt(m), `${alt(x[1])} ${U.h}`)}</small></div>`;
}
export const crew = (list, face) => list.length ? `<div class="tile crew"><small>${t('Ekipa na stoku')}</small>${list.slice(0, 4).map(x => `<button data-f="${x.f.id}">${face(x.f)}<span><b>${esc(x.f.name)}</b><small>${x.info}</small></span>${I(R)}</button>`).join('')}</div>` : `<button class="tile inv" data-a="inv">${I('<circle cx="9" cy="8" r="3.600"/><path d="M2.500 20c0-4 3-6.200 6.500-6.200s6.500 2.200 6.500 6.200M19 8v6M16 11h6"/>')}<span><b>${t('Jeździsz z kimś?')}</b><small>${t('Zaproś znajomego i zobacz go na mapie.')}</small></span>${I(R)}</button>`;

// --- „Statystyki”
// Wybrany zjazd trzymamy po czasie startu, bo po nowej analizie numery mogą się przesunąć. Bez wyboru: zawsze najnowszy.
export const chosen = (res, sel) => { const a = order(res); return a.find(x => x.g.t0 === sel) ?? a.at(-1) ?? null; };
export function run(res, sel, { badge, live, dn, mark }) {
  const a = order(res), x = chosen(res, sel); if (!x) return `<div class="tile none">${I('<path d="M3 19 10 6l4 7 2-3 5 9z"/>')}<b>${t('Tu pojawią się Twoje zjazdy')}</b><small>${t('Pierwszy zobaczysz po chwili jazdy w dół.')}</small></div>`;
  const { g, i } = x, n = a.findIndex(o => o.i === i), on = going(res, x, live), [d, u] = km(g.dist).split(' '), top = k => a.length > 1 && a.every(o => o.i === i || o.g[k] < g[k]), won = [top('max') && ['sp', 'Najszybszy dziś'], top('dist') && ['di', 'Najdłuższy dziś'], top(dn ? 'drop' : 'climb') && ['dr', dn ? 'Najwięcej w dół' : 'Najwięcej w górę']].filter(Boolean);
  return `<div class="tile big1"><div class="lnav"><button data-step="-1" aria-label="${t('Poprzedni')}" ${n ? '' : 'disabled'}>${I(L)}</button><div><b>${dn ? t('Zjazd {0} z {1}', n + 1, a.length) : t('Odcinek {0} z {1}', n + 1, a.length)}</b><small>${on ? `<i class="on"></i>${t('Trwa zjazd')}` : `${hm(g.t0)}–${hm(g.t1)}`}</small></div><button data-step="1" aria-label="${t('Następny')}" ${n < a.length - 1 ? '' : 'disabled'}>${I(R)}</button></div>
    <div class="ln">${names(g, badge, dn)}${mark(g)}</div>${chart(res.pts, g, 96)}
    <dl class="six">${cell('sp', t('maks.'), kmh(g.max), U.v)}${cell('ru', t('średnio'), kmh(g.avg), U.v)}${cell('dr', dn ? t('w dół') : t('w górę'), alt(dn ? g.drop : g.climb ?? 0), U.h)}${cell('di', t('dystans'), d, u)}${cell('ti', t('czas'), ms(g.t1 - g.t0))}${cell('up', t('nachylenie'), num(Math.abs(g.h0 - g.h1) / (g.dist || 1) * 100), '%')}</dl>
    ${won.length ? `<div class="won1">${won.map(([k, s]) => `<span class="k-${k}">★ ${t(s)}</span>`).join('')}</div>` : ''}
    <div class="row ic"><button class="tint" data-lp="${i}">${I('<path class="f" d="M7 4.500v15l12.500-7.500z"/>')}${t('Odtwórz')}</button><button data-lm="${i}">${I('<path d="M12 21s-6.500-5.600-6.500-11a6.500 6.500 0 0 1 13 0c0 5.400-6.500 11-6.500 11Z"/><circle cx="12" cy="10" r="2.400"/>')}${t('Na mapie')}</button></div></div>`;
}
const MET = { max: [v => toV(v), v => `${kmh(v)}`, 'Prędkość maks.'], drop: [v => v, v => alt(v), 'Metry w dół'], climb: [v => v, v => alt(v), 'Metry w górę'], dist: [v => v, v => km(v).split(' ')[0], 'Dystans'] };
export function bars(res, sel, met, dn) {
  const a = order(res); if (a.length < 2) return ''; const M = dn ? ['max', 'drop', 'dist'] : ['max', 'climb', 'dist'], m = M.includes(met) ? met : M[0], x = chosen(res, sel), top = Math.max(...a.map(o => MET[m][0](o.g[m] ?? 0)), 1e-9);
  return `<div class="tile"><div class="chips">${M.map(k => `<label><input type="radio" name="lmet" value="${k}" ${k === m ? 'checked' : ''}><span>${t(MET[k][2])}</span></label>`).join('')}</div><div class="lb ${a.length > 14 ? 'many' : ''}" role="group" aria-label="${t('Wybierz zjazd')}">${a.map((o, n) => `<button data-run="${o.i}" ${o.i === x?.i ? 'aria-current="true"' : ''} aria-label="${t('Zjazd {0} z {1}', n + 1, a.length)}"><small>${MET[m][1](o.g[m] ?? 0)}</small><i style="height:${Math.max(4, MET[m][0](o.g[m] ?? 0) / top * 100).toFixed(0)}%;--k:${speedColor(o.g.max)}"></i><em>${n + 1}</em></button>`).join('')}</div></div>`;
}
