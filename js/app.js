import { createMap, look, steps, speedColor } from './map.js';
import { analyze, accept, parseGPX, toGPX } from './track.js';
import { project, near, toXY, setOrigin } from './geo.js';
import { profile } from './profile.js';
import { native, fromNative } from './native.js';
import { replay } from './replay.js';
import * as studio from './studio.js';
import { enter, snow, spin, mood, calm } from './anim.js';
import { chase } from './chase.js';
import { skyCard, sun, nextSun, weather, glow, unlock, beep, say } from './scene.js';
import * as reg from './region.js';
import * as pals from './friends.js';
import * as goals from './goals.js';
import * as badges from './badges.js';
import * as meteo from './meteo.js';
import { guide } from './guide.js';
import { PALETTE, DESIGNS, accentVars, hexOf, icon, lum, contrast } from './icons.js';
import * as resort from './resort.js';
import * as shade from './shade.js';
import { SPORTS, of as sportOf, down } from './sports.js';
import { worldMap } from './worldmap.js';
import * as photos from './photos.js';
import { gate } from './gate.js';
import * as wrapped from './wrapped.js';
import * as live from './live.js';
import * as home from './home.js';
import * as piste from './piste.js';
import * as together from './together.js';
import * as cloud from './cloud.js';
import { crop, isPic } from './photo.js';
import { panel } from './panel.js';
import * as store from './store.js';
import { S, set as setOpt, reset, onChange, FORM, all as allOpts, DEF } from './settings.js';
import { t, plu, speech, locale, statics } from './i18n.js';
import { U, num, toV, kmh, alt, km, hm, date, dur, esc } from './fmt.js';

const $ = id => document.getElementById(id), wide = matchMedia('(min-width:800px)'), night = matchMedia('(prefers-color-scheme:dark)'), root = document.documentElement;
const pad = () => wide.matches ? { left: 440, right: 80, top: 80, bottom: 40 } : { left: 24, right: 70, top: 90, bottom: $('sheet').classList.contains('play') ? Math.min($('sheet').offsetHeight + 30, innerHeight - 180) : root.dataset.sheet === 'min' ? 110 : Math.min(Math.max(innerHeight * .46, 380) + 46, innerHeight - 200) };
const M = createMap('map', pad, reg.HOME.view);
let T = null, env = null, tab = 'ride', view = null, rec = null, watch = null, here = null, lock = null, follow = true, P = null, playing = -1, wx = null;

const json = f => fetch(`data/${f}`).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
let tt; const toast = s => { $('toast').textContent = t(s); $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3800); };
const dialog = (html, acts = {}) => { $('msgBody').innerHTML = html; $('msgBody').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { $('msg').close(); acts[a]?.(); } }; if (!$('msg').open) $('msg').showModal(); };
const oops = (h, e) => dialog(`<h1>${t(h)}</h1><p>${esc(t(e.message))}</p><button class="big" data-a="x">OK</button>`);
const badge = p => p.off ? `<span class="p">${t('poza trasą')}</span>` : `<span class="p ${p.c}">${p.ref ? `<i>${esc(p.ref)}</i>` : `<i>&nbsp;</i>`}${esc(p.name ?? '')}</span>`;
const TINT = { max: 'sp', rekord: 'sp', drop: 'dr', dist: 'di', ski: 'ti', up: 'up', runs: 'ru', days: 'ti', spots: 'pk', lifts: 'up', high: 'dr', avg: 'ru' }, hueOf = l => ({ [t('maks.')]: 'sp', [t('rekord')]: 'sp', [t('w dół')]: 'dr', [t('dystans')]: 'di', [t('w ruchu')]: 'ti', [t('w górę')]: 'up', [t('ośrodki')]: 'pk', [t('kraje')]: 'dr' })[l] ?? 'ru';
const stats = (...a) => `<dl>${a.map(([l, v, u]) => `<div class="k-${hueOf(l)}"><dt>${l}</dt><dd>${v}${u ? ` <small>${u}</small>` : ''}</dd></div>`).join('')}</dl>`;
const anal = (raw, e, day) => analyze(raw, { ...(e ?? {}), kind: down(day) ? 'down' : 'move' }), runs = n => plu(n, 'zjazd'), buzz = () => native ? native('haptic').catch(() => {}) : navigator.vibrate?.(12);

// --- wygląd i ustawienia
function dress() {
  root.dataset.theme = S.theme === 'auto' ? night.matches ? 'dark' : 'light' : S.theme; root.toggleAttribute('data-big', S.big); root.style.setProperty('--f', S.font); mood(); root.toggleAttribute('data-glass', S.glass); root.toggleAttribute('data-vivid', S.vivid);
  const dark = root.dataset.theme === 'dark', css = accentVars(S.accent, dark); for (const k in css) root.style.setProperty(k, css[k]); try { localStorage.setItem(`arlberg.kolor.${root.dataset.theme}`, Object.entries(css).map(x => x.join(':')).join(';')); } catch { /* tryb prywatny */ }
  document.querySelector('meta[name=theme-color]').content = dark ? '#10181f' : '#eef4f8'; native?.('theme', { dark }).catch(() => {});
  M.theme(); legend(); P?.redraw();
}
// Ikona na stronie zmienia się w nagłówku, więc Safari weźmie ją przy dodawaniu do ekranu początkowego.
function setIcon(tell) {
  const n = `${S.icon}-${S.iconColor}`, first = n === 'szczyt-zorza'; for (const l of document.querySelectorAll('link[rel=apple-touch-icon],link[rel=icon]')) l.href = first ? 'icons/180.png' : `icons/app/${n}.png`;
  if (tell && native) native('icon', { name: first ? '' : n }).catch(() => toast('Nie udało się zmienić ikony.'));
}
const inkOn = c => contrast('#ffffff', c) >= contrast('#10202e', c) ? '#fff' : '#10202e';
function legend() { const s = look().s, k = steps(); $('legend').innerHTML = `${s.map((c, i) => `<span style="background:${c};color:${inkOn(c)}">${i < k.length ? `${i ? k[i - 1] : 0}–${k[i]}` : `${k.at(-1)}+`}</span>`).join('')}<b>${U.v}</b>`; $('legend').setAttribute('aria-label', t('Kolory prędkości w {0}', U.v)); }
let leg = false; const shown = on => { leg = !!on; $('legend').hidden = !on || !!T; };
night.addEventListener('change', dress); for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, e => e.preventDefault(), { passive: false }); // Safari: szczypanie powiększa samą mapę
onChange((k, v) => {
  if (['theme', 'accent', 'big', 'glass', 'font', 'vivid'].includes(k)) dress(); if (k === 'saver') mood(); if (k === 'icon' || k === 'iconColor') setIcon(true); if (k === 'navVoice') G.revoice(); if (k === 'ghostVoice' || k === 'lang') D.push(); if (k === 'unit' || k === 'lang') G.retitle(); if (['contours', 'names', 'ground', 'relief', 'sun'].includes(k)) M.options();
  if (k === 'lang') { gateway.repaint(); statics(); legend(); show(tab); }
  if (k === 'unit') { legend(); M.track(view ?? rec?.res ?? null); } if (k === 'ambient') { glow(null); if (v) { glow(12); setTimeout(() => { if (tab === 'set') glow(null); }, 2200); } }
  if (k === 'awake' && rec) wake(v); if (k === 'voice' && v) { unlock(); say(t('Zjazd pierwszy. Dobra robota.'), speech()); }
});

// --- rejon
async function use(id, move = true) {
  if (env?.id === id) return env; let e; try { e = await reg.env(id); } catch (x) { if (id === 'arlberg') throw x; toast(x.message); return use('arlberg', move); }
  closeTrack(); env = e; wx = null; M.got(null); M.region(e, move); $('regName').textContent = e.name; setOpt('region', id); if (tab === 'ride') drawRide(); return e;
}
let loaded = use(S.region);
const envFor = day => reg.env(day.region ?? 'arlberg').catch(() => reg.env('arlberg'));

// --- zakładki
const ORDER = [...document.querySelectorAll('nav [data-tab]')].map(b => b.dataset.tab);
function show(to) {
  closePlay(); closeSun(); closeTrack(); if (to !== 'day') noShots(); if (G.card) G.close(); const from = ORDER.indexOf(tab), go = ORDER.indexOf(to), same = tab === to; tab = to; root.toggleAttribute('data-roll', false); queueMicrotask(drawMarks); for (const s of ['ride', 'day', 'goals', 'hist', 'pals', 'set']) { $(s).hidden = s !== to; $(s).scrollTop = 0; } glow(null);
  document.querySelectorAll('nav button').forEach(b => b.dataset.tab === to ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (to !== 'hist') M.got(null);
  if (to === 'ride') { M.focus(null); drawRide(); if (rec) use(rec.day.region, false); M.track(rec?.res ?? null); shown(rec?.res?.segs.length); if (here) M.me(here, true); else M.me(null); if (rec) lightRun(false); } else if (rec) M.run(null);
  root.dataset.at = to;
  if (to === 'day') drawDay(true); if (to === 'hist') drawHist(); if (to === 'goals') drawGoals(); if (to === 'pals') { drawPals(); tally().then(drawRank); syncPals(true); } for (const b of ['bSet', 'gSet']) $(b).setAttribute('aria-pressed', to === 'set'); if (to === 'set') drawSet();
  const nv = document.querySelector('nav'), vis = [...nv.children].filter(b => !b.hidden); nv.style.setProperty('--n', vis.length); const i = vis.findIndex(b => b.dataset.tab === to); if (i >= 0) nv.style.setProperty('--i', i);
  if (!same && !(rec && to === 'ride')) enter($(to), from < 0 || go < 0 ? 0 : go > from ? 26 : -26);
}
document.querySelector('nav').onclick = e => { const to = e.target.closest('[data-tab]')?.dataset.tab; if (to) { if (native) buzz(); Pn.open(); show(to); } };
// --- panel: sam pasek, pół ekranu albo cała strona
const Pn = panel($('sheet'), { wide, change: s => { setTimeout(() => { if (!P && !T && !G.card && s !== 'full') M.map.easeTo({ padding: pad(), duration: 250 }); }, 330); speedo(); } }), setUp = on => Pn.set(on ? 'full' : 'half');
// Przycisk ustawień znika przy przewijaniu, żeby nie zasłaniał treści.
$('sheet').addEventListener('scroll', e => { if (e.target.parentNode === $('sheet')) root.toggleAttribute('data-roll', e.target.scrollTop > 24); }, { capture: true, passive: true });
// Licznik na mapie, gdy panel zjeżdża w dół. Ma kolor prędkości, a w legendzie świeci jej zakres.
function speedo() {
  const e = $('spd'), on = !!rec && !G.card && !P && !sunny && !T, p = rec?.last, stale = !rec || rec.paused || !p || Date.now() - p.t > 15000, v = p?.spd ?? 0; e.hidden = !on;
  if (on) { const html = `<b>${stale ? '–' : kmh(v)}</b>${U.v}`, c = stale || toV(v) < 3 ? '' : speedColor(v); if (e._h !== html) e.innerHTML = e._h = html; if (e._c !== c) { e._c = c; e.style.cssText = c ? `--b:${c};--t:${inkOn(c)};--r:var(--paper)` : ''; } }
  const k = stale || toV(v) < 3 ? -1 : steps().filter(x => Math.round(toV(v)) >= x).length; [...$('legend').querySelectorAll('span')].forEach((x, i) => x.classList.toggle('on', i === k));
}
// Licznik, legenda i podpis mapy trzymają się górnej krawędzi panelu, także gdy przesuwasz go palcem.
let edgeY = -1; function edge() {
  const y = wide.matches ? 0 : Math.round(innerHeight - $('sheet').getBoundingClientRect().top); if (y === edgeY) return; edgeY = y; for (const k of ['hud', 'credit']) $(k).style.transform = y ? `translateY(${-y}px)` : '';
  $('hud').style.setProperty('--lo', wide.matches ? 1 : Math.max(0, Math.min(1, (270 - y) / 110)).toFixed(2));
}
new ResizeObserver(edge).observe($('sheet')); addEventListener('resize', edge); wide.addEventListener('change', () => { edgeY = -1; edge(); });

// --- wyścig z duchem
const D = chase({ M, dialog, toast, buzz, share: (...a) => sendBox(a[0], BASE() + a[1], `${a[2]} ${BASE()}${a[1]}`, a[3], a[4]), me: () => pals.state().name, trace: () => anal(rec.all, rec.env, rec.day).pts, done: x => { rec.day.races = [...(rec.day.races ?? []), x].slice(-12); store.saveDay(rec.day).catch(() => {}); }, redraw: () => { if (tab === 'ride') drawRide(); }, pocket: () => !$('pocket').hidden });

// --- prowadzenie
const G = guide({ $, M, env: () => env, here: () => rec?.last ?? here, badge, toast, dur, find: () => $('bSearch').onclick(), watchOn: () => watchOn(), brief: q => piste.brief(env, piste.book(env).of.p.get(q.id)), sheet: on => { if (on) closeTrack(); Pn.unmini(); if (on && Pn.state === 'full') setUp(false); root.toggleAttribute('data-card', on); setTimeout(speedo); $('sheet').classList.toggle('play', on); $('ride').hidden = on || tab !== 'ride'; if (on) shown(false); } });

// --- jazda
function sky() {
  if (!env) return `<div class="hero"></div>`; const n = nextSun(Date.now(), env.origin[1], env.origin[0]), left = n && Math.round((n.t - Date.now()) / 60000);
  return `<button class="hero" data-a="wx" aria-label="${t('Pogoda godzina po godzinie')}">${skyCard(env, Date.now(), wx?.kind)}<span class="a"><span><b class="nm">${esc(env.name)}</b>${n ? `<span class="s">${n.set ? t('Zachód {0}, za {1}', hm(n.t), left < 60 ? `${left} min` : `${Math.floor(left / 60)} h ${left % 60} min`) : t('Wschód {0}', hm(n.t))}</span>` : ''}</span>${wx ? `<span class="t"><b>${num(S.unit === 'mi' ? wx.temp * 1.8 + 32 : wx.temp).replace('-', '−')}°</b>${t(wx.kind)}<br>${alt(wx.top)} ${U.h}</span>` : ''}</span><span class="more">${wx?.fresh >= 1 ? `${t('świeży śnieg {0} cm', num(wx.fresh))}` : t('Pogoda na cały dzień')} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></span></button>`;
}
// Cele dnia pod wynikami: z zapisanych dni i trwającej jazdy.
let saved = []; const reload = async () => saved = (await store.days().catch(() => [])).filter(d => !d.open && d.stats), withNow = () => rec?.res ? [{ start: rec.day.start, stats: rec.res.stats, spots: [], sport: rec.day.sport }, ...saved] : saved;
const gfmt = (m, v) => m === 'dist' ? km(v) : m === 'drop' || m === 'up' ? `${alt(v)} ${U.h}` : num(v);
const goalRow = (g, a) => { const p = goals.progress(g, a); return `<div class="goal k-${TINT[g.m]}"><span><b>${t(goals.label(g))}: ${(x => locale().startsWith('de') ? x : x.toLowerCase())(t(goals.METRIC[g.m]))}</b><span>${t('{0} z {1}', gfmt(g.m, p.v), gfmt(g.m, g.v))}</span></span><div class="bar"><i style="width:${p.part * 100}%"></i></div></div>`; };
const todays = () => { const a = withNow(); return goals.today().map(g => goalRow(g, a)).join(''); };
let cheered = new Set(); function cheer() { const a = withNow(); for (const g of goals.list()) { const k = `${g.id}|${goals.span(g)[0]}|${g.v}`; if (cheered.has(k)) continue; if (goals.progress(g, a).done) { cheered.add(k); if (rec && !cheer.first) { buzz(); toast(t('Cel osiągnięty: {0}', gfmt(g.m, g.v))); if (S.voice) say(t('Cel osiągnięty: {0}', gfmt(g.m, g.v)), speech()); } } } cheer.first = false; }
function drawRide() {
  const el = $('ride');
  if (!rec) {
    el.innerHTML = `${bit(sky)}<div class="go2"><button class="sport" data-a="sport" aria-label="${t('Sport')}: ${t(SPORTS[S.sport].n)}"><span>${SPORTS[S.sport].i}</span>${t(SPORTS[S.sport].n)}</button><button class="big" data-a="start" ${boot ? 'disabled' : ''}>${boot ? t('Chwila…') : t('Zacznij nagrywać')}</button></div>
      ${bit(D.card)}${bit(todays)}<div class="row ic"><button data-a="inf" class="k-di">${IC.map}${t('O ośrodku i mapka')}</button><button data-a="sun" class="k-au">${IC.sun}${t('Słońce i cień')}</button></div>${bit(idle)}<div class="links"><button data-a="gpx">${t('Wczytaj GPX')}</button><button data-a="demo">${t('Przykładowy dzień')}</button></div><p class="mut fine">${pals.state().live ? t('Gdy nagrywasz, znajomi widzą Twoją pozycję.') : t('Dane zostają w tym telefonie.')}</p>`;
    forecast(); if (env && !wx) { const e = env; weather(e).then(w => { if (w && env === e) { wx = w; if (tab === 'ride' && !rec) drawRide(); } }).catch(() => {}); } return;
  }
  drawLive(el);
}
// Przed startem: ostatni dzień, trasa do odkrycia, jutro na szczycie, słońce lub rekord, sezon, kolekcja i znajomi.
let wf = null, wfAt = 0, other = 0; function forecast() {
  if (!env || !S.weather || S.saver || !navigator.onLine || Date.now() - wfAt < 6e5) return; wfAt = Date.now(); const e = env; meteo.hours(e, here).then(f => { wf = { id: e.id, f }; if (tab === 'ride' && !rec && env === e) drawRide(); }).catch(() => {});
}
const gotKeys = () => new Set(saved.filter(x => (x.region ?? 'arlberg') === env.id).flatMap(x => x.got ?? [])), allKeys = () => new Set(env.pistes.filter(p => p.name || p.ref).map(key));
function idle() {
  if (!env) return ''; const got = gotKeys(), all = allKeys(), tiles = [() => wf?.id === env.id ? home.tomorrow(wf.f) : '', () => home.sunUp(env) ? live.sunTile(env, Date.now()) : home.record(saved, shortDate), () => home.season(saved.filter(down), { runs, days: n => plu(n, 'dzień') }), () => home.collection([...got].filter(k => all.has(k)).length, all.size)].map(bit).filter(Boolean);
  return `<div class="lv idle">${bit(() => home.lastDay(saved[0], { title: x => `${t('Ostatni dzień: {0}', esc(date(x)))}`, runs, down }))}${bit(() => home.findCard(env, home.find(env, got, other), badge))}${tiles.length ? `<div class="tiles${tiles.length % 2 ? ' odd' : ''}">${tiles.join('')}</div>` : ''}${bit(() => pals.on ? live.crew(crew(), face) : '')}</div>`;
}
// Ekran w trakcie nagrywania. Części zmieniają się osobno i tylko wtedy, gdy jest co zmienić.
// Dodatek, który się wywróci, zostaje pusty. Nie może zabrać ze sobą licznika ani przycisków Start, Pauza i Zakończ.
const bit = f => { try { return f(); } catch (e) { setTimeout(() => { throw e; }); return ''; } };
const lv = { tab: 'now', sel: null, met: 'max', id: '' }, part = (id, f) => { const e = $(id), html = typeof f === 'function' ? bit(f) : f; if (e && e._h !== html) { e._h = html; e.innerHTML = html; } return e; };
function drawLive(el) {
  const s = rec.res?.stats, p = rec.last, stale = !p || Date.now() - p.t > 15000, dn = down(rec.day), o = { badge, live: !rec.paused && !stale, dn, mark: g => D.mark(rec.day, g) }, res = rec.res;
  if (!$('lvTop') || lv.id !== rec.day.id) {
    if (lv.id !== rec.day.id) Object.assign(lv, { id: rec.day.id, tab: 'now', sel: null });
    el.innerHTML = `<div id="lvTop" class="lv"></div><div id="lvDuch"></div>${tabs('lvT', lv.tab, [['now', 'Teraz'], ['st', 'Statystyki']])}<div id="lvNow" class="lv" ${lv.tab === 'now' ? '' : 'hidden'}>${['Cel', 'Btn', 'Last', 'Split'].map(k => `<div id="lv${k}"></div>`).join('')}<div class="tiles">${['Sun', 'Wx', 'High', 'Hill'].map(k => `<div id="lv${k}"></div>`).join('')}</div><div id="lvCrew"></div><div class="row ic"><button data-a="nav" class="k-dr">${IC.nav}${t('Nawigacja')}</button><button data-a="inf" class="k-di">${IC.map}${t('O ośrodku i mapka')}</button></div><p class="mut fine" id="lvTip"></p></div><div id="lvSt" class="lv" ${lv.tab === 'st' ? '' : 'hidden'}><div id="lvRun"></div><div id="lvRace"></div><div id="lvBars"></div><div id="lvProf" class="tile prof" hidden></div><ol id="lvList" class="tl"></ol></div>`;
  }
  part('lvTop', `<div class="live"><b>${rec.paused || stale ? '–' : kmh(p.spd ?? 0)}</b><span>${U.v}</span><div>${rec.paused ? t('Pauza') : stale ? t('Szukam GPS…') : rec.where ?? ''}<br><span class="mut" style="font-size:15px">${p?.alt != null || rec.h ? `${alt(rec.h ?? p.alt)} ${U.h}` : ''}</span></div></div>
    ${dn ? '' : `<p class="mut">${sportOf(rec.day).i} ${t(sportOf(rec.day).n)}</p>`}${stats(dn ? [runs(s?.runs ?? 0), num(s?.runs ?? 0)] : [t('w górę'), alt(s?.up ?? 0), U.h], [t('w dół'), alt(s?.drop ?? 0), U.h], [t('dystans'), ...km(s?.dist ?? 0).split(' ')], [t('maks.'), kmh(s?.max ?? 0), U.v])}`);
  part('lvDuch', () => D.card());
  if (lv.tab === 'now') {
    part('lvCel', () => todays()); part('lvBtn', `<div class="row ic">${native ? '' : `<button data-a="pocket">${t('Schowaj do kieszeni')}</button>`}<button data-a="pause" class="k-au">${rec.paused ? IC.play : IC.pause}${rec.paused ? t('Wznów') : t('Pauza')}</button><button data-a="stop" class="k-sp">${IC.stop}${t('Zakończ dzień')}</button></div>`);
    part('lvLast', () => live.last(res, o)); part('lvSplit', () => live.split(res, rec.paused ? res?.pts.at(-1)?.t ?? Date.now() : Date.now())); part('lvSun', () => live.sunTile(env, Math.floor(Date.now() / 6e4) * 6e4)); part('lvWx', () => live.wxTile(wx)); part('lvHigh', () => live.highTile(res, rec.h ?? p?.alt)); part('lvHill', () => live.hill((dn ? s?.drop : s?.up) ?? 0, dn)); part('lvCrew', () => pals.on ? live.crew(crew(), face) : '');
    part('lvTip', `${native ? `${t('Możesz zablokować telefon i schować go do kieszeni. Nagrywanie trwa dalej.')} ${t('Nie zamykaj aplikacji przesunięciem w górę, bo to kończy pomiar.')}` : t('Nie blokuj telefonu bocznym przyciskiem, bo iPhone zatrzyma wtedy GPS.')}${pals.state().live ? `<br><i class="on"></i> ${t('Znajomi widzą Twoją pozycję.')}` : ''}`);
    if (env && Date.now() - (lv.wx ?? 0) > 6e5) { lv.wx = Date.now(); const e = env; weather(e).then(w => { if (w && env === e) wx = w; }).catch(() => {}); }
  } else drawRuns(o);
}
const crew = () => pals.state().friends.map(f => ({ f, q: pals.last.get(f.id) })).filter(x => x.q && Date.now() - x.q.t < 36e5).map(x => ({ ...x, d: rec?.last ?? here ? dist(rec?.last ?? here, x.q) : 1e9 })).sort((a, b) => a.d - b.d).map(x => ({ f: x.f, info: about(x.f) }));
// Zjazdy po kolei: wybrany na górze, pod nim porównanie, przebieg dnia i lista.
function drawRuns(o) {
  const res = rec.res, x = live.chosen(res, lv.sel); part('lvRun', () => live.run(res, lv.sel, o)); part('lvBars', () => live.bars(res, lv.sel, lv.met, o.dn)); part('lvList', () => res ? timeline(res.segs, rec.day, x?.i) : '');
  const k = x && !(o.live && x.i === res.segs.length - 1) ? x.g.t0 : 0, r = $('lvRace'); if (r._k !== k) { r._k = k; r.innerHTML = ''; if (k) D.offer(r, res.pts, x.g, nameOf(x.g)); }
  const q = $('lvProf'), n = res?.segs.length ?? 0; q.hidden = !n; if (n && q._n !== `${n}|${Math.floor(res.pts.length / 60)}` && !q.matches(':active')) { q._n = `${n}|${Math.floor(res.pts.length / 60)}`; profile(q, res, p => { if (root.dataset.sheet !== 'full') M.me(p); }); }
}
const nameOf = g => g.pistes.filter(p => !p.off && (p.name || p.ref)).slice(0, 2).map(p => [p.ref, p.name].filter(Boolean).join(' ')).join(', ');
// Wybrany zjazd świeci na mapie, a mapa przestaje jechać za Tobą, dopóki oglądasz statystyki.
function lightRun(fit) { const x = rec && lv.tab === 'st' && tab === 'ride' ? live.chosen(rec.res, lv.sel) : null; if (!x) { M.run(null); follow = true; return; } const c = rec.res.pts.slice(x.g.a, x.g.b + 1); follow = false; M.run(c); if (fit && root.dataset.sheet !== 'full') M.fit(c.map(p => [p.lon, p.lat])); }
function pickRun(i) { const g = rec?.res?.segs[i]; if (!g) return; lv.sel = live.order(rec.res).at(-1)?.i === i ? null : g.t0; drawRide(); lightRun(true); }
function liveTab(v) { lv.tab = v; $('lvNow').hidden = v !== 'now'; $('lvSt').hidden = v !== 'st'; drawRide(); enter($(v === 'now' ? 'lvNow' : 'lvSt'), v === 'now' ? -20 : 20); lightRun(true); }
// Powtórka zjazdu w trakcie nagrywania: odtwarzacz dostaje kopię dnia, a nagrywanie idzie dalej.
function playLive(i) { const full = Pn.state === 'full'; view = { day: rec.day, raw: rec.all.slice(), ...rec.res, live: { keep: view, full } }; $('ride').hidden = true; openPlay(i, true); }
$('ride').onchange = e => { if (!rec) return; if (e.target.name === 'lvT') { if (native) buzz(); liveTab(e.target.value); } if (e.target.name === 'lmet') { lv.met = e.target.value; drawRide(); } };
$('ride').addEventListener('click', e => {
  const q = e.target.closest('[data-run],[data-step],[data-lp],[data-lm],[data-i],[data-f]'); if (!rec || !q || !q.closest('#lvNow,#lvSt')) return; const { run, step, lp, lm, i, f } = q.dataset, a = live.order(rec.res), x = live.chosen(rec.res, lv.sel); if (native) buzz();
  if (f) return person(f); if (lp) return playLive(+lp); if (lm) { if (!wide.matches) setUp(false); setTimeout(() => lightRun(true), 340); return; }
  if (step) return pickRun(a[a.findIndex(o => o.i === x?.i) + +step]?.i); if (i) { if (rec.res.segs[i]?.type !== 'run') return; pickRun(+i); return $('ride').scrollTo({ top: 0, behavior: 'smooth' }); }
  if (run) { if (lv.tab === 'now') { lv.sel = null; const r = document.querySelector('[name=lvT][value=st]'); r.checked = true; return liveTab('st'); } pickRun(+run); }
});
const trackOf = id => piste.book(env).of[id[0]]?.get(+id.slice(1));
$('ride').addEventListener('click', e => {
  const q = e.target.closest('[data-day],[data-o],[data-f]'); if (rec || !q) return; if (native) buzz(); const { day, o, f } = q.dataset; if (f) return person(f); if (o) return openTrack(trackOf(o)); const d = saved.find(x => x.id === day); if (d) openDay(d);
});
$('ride').onclick = e => ({ wxt: () => { wDay = 1; openWx(); }, hist: () => { hTab = 'days'; show('hist'); }, col: () => { hTab = 'got'; show('hist'); }, other: () => { other++; drawRide(); }, nav: () => $('bGo').onclick(), inv: () => openPals().then(() => $('pals').querySelector('[data-a=invite]')?.click()), wx: () => { wDay = 0; openWx(); }, inf: openInfo, sun: openSun, sport: () => pickSport(S.sport, k => { setOpt('sport', k); drawRide(); }), start, gx: D.drop, gd: D.back, gpx: () => $('file').click(), demo, pocket, pause, stop: askStop })[e.target.closest('[data-a]')?.dataset.a]?.();

// iPhone: prędkość na ekranie blokady, w Dynamic Island i na Apple Watchu (aktywność na żywo).
function act() { if (!native) return; if (!rec) return void native('act', { on: false }).catch(() => {}); const x = rec.res?.stats, d = down(rec.day), o = sportOf(rec.day); native('act', { on: true, title: t(o.n), icon: o.i, start: rec.day.start, paused: !!rec.paused, mi: S.unit === 'mi', down: d, dist: x?.dist ?? 0, max: x?.max ?? 0, extra: d ? num(x?.runs ?? 0) : `${alt(x?.up ?? 0)} ${U.h}`, dl: t('dystans'), ml: t('maks.'), el: d ? runs(x?.runs ?? 0) : t('w górę'), pl: t('Pauza') }).catch(() => {}); }
function pickSport(cur, done) {
  dialog(`<h1>${t('Sport')}</h1><div class="sports">${Object.entries(SPORTS).map(([k, x]) => `<button data-k="${k}" ${k === cur ? 'aria-current="true"' : ''}><span>${x.i}</span>${t(x.n)}</button>`).join('')}</div><p class="mut fine">${t('Zjazdy, wyciągi i odznaki liczą sporty zjazdowe. Pozostałe mierzą dystans, tempo i metry w górę.')}</p><div class="row"><button data-a="x">${t('Anuluj')}</button></div>`);
  $('msgBody').querySelector('.sports').onclick = e => { const k = e.target.closest('[data-k]')?.dataset.k; if (k) { $('msg').close(); done(k); } };
}
const GEO = { 1: 'Brak zgody na lokalizację. Włącz ją w Ustawieniach telefonu dla tej aplikacji lub Safari i spróbuj ponownie.', 2: 'Telefon nie może teraz ustalić pozycji.', 3: 'GPS nie odpowiada. Wyjdź na otwartą przestrzeń.' };
const toPoint = g => ({ t: g.timestamp > 1e12 ? Math.round(g.timestamp) : Date.now(), lat: g.coords.latitude, lon: g.coords.longitude, acc: g.coords.accuracy, spd: g.coords.speed, alt: g.coords.altitude });
function denied() {
  watchOff(); if (rec && !rec.all.length) { store.removeDay(rec.day.id).catch(() => {}); rec = null; wake(false); closePocket(); } else if (rec) rec.paused = true;
  if (tab === 'ride') drawRide(); dialog(`<h1>${t('Lokalizacja wyłączona')}</h1><p>${t(GEO[1])}</p><button class="big" data-a="x">OK</button>`);
}
// iPhone: GPS zbiera część natywna, także przy zablokowanym ekranie; tu odbieramy zaległe punkty.
let polling = null;
const poll = () => polling ??= (async () => {
  for (let more = true; more;) {
    const r0 = rec, after = r0 ? r0.all.at(-1)?.t ?? r0.day.start - 3000 : here?.t ?? 0, r = await native('pull', { id: r0?.day.id ?? '', after });
    if (r0 !== rec) return; if (r.status === 'denied') return denied();
    if (r.status === 'reduced' && !poll.told) { poll.told = true; toast('Włącz „Dokładne położenie” w Ustawieniach, bez tego pomiar nie zadziała.'); }
    r.points.forEach((p, i) => onPos(fromNative(p), i < r.points.length - 1)); more = r.more && r.points.length > 0;
  }
})().catch(() => {}).finally(() => polling = null);
function watchOn() {
  if (watch != null) return;
  if (native) { native('start', { id: rec?.day.id ?? '' }).catch(() => {}); watch = setInterval(poll, 1000); return; }
  if (!navigator.geolocation) return toast('Ta przeglądarka nie udostępnia lokalizacji.');
  watch = navigator.geolocation.watchPosition(g => onPos(toPoint(g)), e => {
    if (e.code === 1) denied();
    else toast(GEO[e.code] ?? GEO[2]);
  }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
}
function watchOff() { if (native && watch != null) { clearInterval(watch); native('stop').catch(() => {}); } else if (watch != null) navigator.geolocation.clearWatch(watch); watch = null; }
async function wake(on) { on = on && (S.awake || !$('pocket').hidden); if (native) return void native('awake', { on }).catch(() => {}); try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; } else if (!on) { await lock?.release(); lock = null; } } catch { if (on) toast('Ustaw w telefonie autoblokadę na „Nigdy”, żeby ekran nie zgasł.'); } }

function whereAmI() {
  const a = rec.all, p = a.at(-1), env = rec.env; if (!env || !p) return ''; setOrigin(env.origin); const [x, y] = toXY(p.lon, p.lat); let i = a.length - 1; while (i > 0 && p.t - a[i].t < 25000) i--;
  const h = q => env.elev(q.lon, q.lat) ?? q.alt ?? 0, up = h(p) - h(a[i]); rec.h = h(p);
  const best = (L, m) => { let b = null, d = m; for (const l of L) if (near(l, x, y, m)) { const k = project(l, x, y).d; if (k < d) { d = k; b = l; } } return b; };
  const lift = up > 8 && best(env.lifts, 35); if (lift) return `<b style="font:600 18px Barlow">${esc(lift.name ?? t('Wyciąg'))}</b>`;
  const on = best(env.pistes, 45); return on && (on.ref || on.name) ? badge(on) : '';
}
// Kierunek jazdy z ostatnich ok. 25 m, żeby mapa nie drgała.
let from = null, course = null;
function heading(p) { if (!S.turn) return null; const [x, y] = toXY(p.lon, p.lat); if (!from || p.t - from.t > 20000) from = { x, y, t: p.t }; const dx = x - from.x, dy = y - from.y; if (Math.hypot(dx, dy) > 25) { course = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360; from = { x, y, t: p.t }; } return course; }
// Rejon dobieramy sami po pierwszej dobrej pozycji.
async function place(p) {
  const r = rec, x = await reg.findAt(p.lon, p.lat); if (rec !== r) return;
  if (x) { if (x.id !== r.day.region) { r.day.region = x.id; r.env = await reg.env(x.id); r.next = 0; store.saveDay(r.day).catch(() => {}); if (tab === 'ride') use(x.id, false); } return; }
  const n = S.saver || !down(r.day) ? null : await reg.nearest(p.lon, p.lat).catch(() => null); if (n && rec === r && $('pocket').hidden) dialog(`<h1>${t('Jesteś w rejonie {0}', esc(n.name))}</h1><p>${t('Pobrać mapę tras i wyciągów (ok. {0} MB)? Nagrywanie trwa cały czas.', num(reg.estimate(n.box)))}</p><button class="big" data-a="y">${t('Pobierz mapę')}</button><div class="row"><button data-a="n">${t('Nie teraz')}</button></div>`, { y: () => get(n) });
}
let beeped = 0; const said = r => { // podsumowanie zjazdu, gdy skończył się co najmniej 40 s temu
  const done = r.res.segs.filter(g => g.type === 'run' && r.all.at(-1).t - g.t1 > 40000), g = done.at(-1); if (done.length <= (r.said ?? 0)) return; r.said = done.length;
  if (S.voice && Date.now() - g.t1 < 6e5) say(t(S.unit === 'mi' ? 'Zjazd {0}. Maksymalnie {1} mil na godzinę. {2} stóp w dół.' : 'Zjazd {0}. Maksymalnie {1} kilometrów na godzinę. {2} metrów w dół.', done.length, kmh(g.max), alt(g.drop)), speech());
};
function onPos(p, quiet = false) {
  here = p; if (!quiet) { const w = G.pos(p); if (w) buzz(); } if (tab === 'ride' && !quiet && !P) { M.me(p, true); if (follow && (rec || watch != null)) M.follow(p, heading(p)); }
  if (!rec || rec.paused) return;
  const prev = rec.all.at(-1);
  if (p.spd == null && prev && p.t > prev.t) { const [a, b] = [toXY(prev.lon, prev.lat), toXY(p.lon, p.lat)]; p.spd = null; p.calc = Math.hypot(a[0] - b[0], a[1] - b[1]) / ((p.t - prev.t) / 1000); }
  const { calc, ...clean } = p;
  if (prev && p.t <= prev.t) return;
  rec.all.push(clean); rec.buf.push(clean); D.step(clean, quiet);
  if (accept(rec.ok, p) || ++rec.bad >= 5) rec.ok = clean, rec.bad = 0, rec.last = { ...clean, spd: p.spd ?? Math.min(calc ?? 0, 40) };
  if (quiet) { rec.next = 0; return; }
  if (!native && (p.acc ?? 99) < 100) pals.send({ ...p, spd: rec.last?.spd ?? p.spd });
  if (!rec.placed && (p.acc ?? 99) < 60) { rec.placed = true; place(p).catch(() => {}); }
  const v = rec.last?.spd ?? 0; if (!P) glow($('pocket').hidden && tab !== 'ride' ? null : v);
  if (S.limit && toV(v) > S.limit && Date.now() - beeped > 6000) { beeped = Date.now(); beep(); if (tab === 'ride') toast(t('Zwolnij: {0}', `${kmh(v)} ${U.v}`)); }
  rec.where = whereAmI(); if (rec.buf.length >= 10) flush();
  const now = performance.now(); if (now > rec.next && rec.env) { rec.res = anal(rec.all, rec.env, rec.day); if (down(rec.day)) said(rec); act(); cheer(); if (pals.state().live) tally(); rec.next = performance.now() + Math.max(5000, (performance.now() - now) * 30); if (tab === 'ride' && $('pocket').hidden && !P) { M.track(rec.res); shown(rec.res.segs.length); if (lv.tab === 'st' && lv.sel == null) lightRun(false); } }
  paint();
}
function paint() {
  speedo(); if (!rec) return; if (tab === 'ride' && !P) drawRide();
  if (!$('pocket').hidden) { const s = rec.res?.stats, p = rec.last, stale = !p || Date.now() - p.t > 15000; $('pSpeed').textContent = stale ? '–' : kmh(p.spd ?? 0); $('pState').textContent = stale ? t('Szukam GPS…') : t('Nagrywam'); $('pStats').textContent = D.text ? D.text : s ? `${s.runs} ${runs(s.runs)}, ${t('maks.')} ${kmh(s.max)} ${U.v}` : ''; $('pUnit').textContent = U.v; }
}
setInterval(() => { if (rec && !rec.paused) paint(); }, 5000);
setInterval(() => { if (!rec && tab === 'ride' && !document.hidden) drawRide(); }, 60000);
async function flush() {
  if (!rec?.buf.length) return; const r = rec, b = r.buf; r.buf = [];
  try { await store.addPoints(r.day.id, b); r.bust = 0; r.warned = false; } catch (e) { r.buf = [...b, ...r.buf]; r.bust = (r.bust ?? 0) + 1; if (!r.warned && (e?.name === 'QuotaExceededError' || r.bust > 3)) { r.warned = true; toast(e?.name === 'QuotaExceededError' ? 'Nie mogę zapisać danych w telefonie. Zwolnij miejsce.' : 'Zapis w telefonie chwilowo nie działa. Próbuję dalej, trasa nie zginie.'); } }
}
// Dopóki nie wiadomo, czy trwa nagranie, „Start” jest zablokowany: nowy dzień skasowałby punkty zebrane przez iPhone'a w tle.
let boot = true, wantStart = false; const booted = () => { if (!boot) return; boot = false; if (tab === 'ride' && !rec) drawRide(); };
async function start() {
  if (rec || boot || wantStart) return; if (native) { wantStart = true; const st = await native('state').catch(() => null); wantStart = false; if (rec) return; if (st?.on && st.id) return void resumeDay(); }
  unlock(S.voice || (D.armed && S.ghostVoice)); buzz(); D.reload(); if (native) watchOff(); const e = env, day = { id: `d${Date.now()}`, start: Date.now(), open: true, region: e?.id ?? 'arlberg', ...(S.sport === 'ski' ? {} : { sport: S.sport }) };
  rec = { day, env: e, all: [], buf: [], next: 0, ok: null, bad: 0, last: null, res: null }; if (!e) reg.env(day.region).then(x => { rec && (rec.env ??= x); }).catch(() => {}); follow = true; cheer.first = true; reload().then(cheer); beam(); act(); watchOn(); wake(true); drawRide(); navigator.storage?.persist?.().catch(() => {});
  try { await store.saveDay(day); } catch { toast('Tryb prywatny: dzień nie zapisze się po zamknięciu.'); }
}
async function pause() { if (native && !rec.paused) { await poll(); watchOff(); } if (!rec) return; rec.paused = !rec.paused; rec.last = null; flush(); act(); if (rec.paused) { wake(false); dim(); } else { beam(); watchOn(); wake(true); } drawRide(); }
function askStop() { dialog(`<h1>${t('Zakończyć dzień?')}</h1><p>${t('Nagranie zapisze się w historii.')}</p><button class="big" data-a="y">${t('Zakończ i pokaż dzień')}</button><div class="row"><button data-a="n">${t('Nagrywaj dalej')}</button></div>`, { y: stop }); }
async function stop() {
  const r = rec; if (!r) return; if (native && !r.paused) await poll(); await flush(); const e = r.env ?? await envFor(r.day).catch(() => null); rec = null; act(); speedo(); glow(null); watchOff(); wake(false); here = null;
  if (r.all.length < 2) { await store.removeDay(r.day.id).catch(() => {}); dim(); toast('Za mało danych GPS, nic nie zapisano.'); return show('ride'); }
  G.stop(); const before = new Set((await reload()).flatMap(d => (d.spots ?? []).map(badges.keyOf))), res = anal(r.all, e, r.day), day = { ...r.day, open: false, end: r.all.at(-1).t, stats: res.stats, got: gotOf(res) }; day.spots = !down(day) ? [] : await Promise.race([badges.spotsOf(res, e), new Promise((_, no) => setTimeout(no, 4000))]).catch(() => undefined);
  await store.saveDay(day).then(() => { if (r.buf.length) throw 0; }).catch(() => { toast('Nie udało się jeszcze zapisać dnia. Próbuję dalej, nie zamykaj aplikacji.'); rescue(r, day); }); dim(); await use(day.region, false); view = { day, raw: r.all, ...res }; show('day'); after(day, (day.spots ?? []).filter(x => !before.has(badges.keyOf(x))));
}
// Dzień, którego telefon nie chciał zapisać, czeka w pamięci i próbuje co kilka sekund, aż się uda.
async function rescue(r, day) { for (let n = 0; n < 400; n++) { await new Promise(ok => setTimeout(ok, Math.min(30000, 2000 + n * 1000))); try { if (r.buf.length) { const b = r.buf; await store.addPoints(day.id, b); r.buf = r.buf.slice(b.length); } await store.saveDay(day); reload(); return toast('Dzień zapisany.'); } catch { /* próbujemy dalej */ } } }
// Po jeździe po kolei: nowa odznaka, potem opis.
const closed = () => new Promise(ok => $('msg').addEventListener('close', () => setTimeout(ok, 250), { once: true }));
async function after(day, fresh) {
  sync(); if (native && S.photos) findPhotos(false);
  await new Promise(ok => setTimeout(ok, 900)); const free = () => !rec && tab === 'day' && view?.day.id === day.id && !document.querySelector('dialog[open]');
  if (fresh.length && free()) { dialog(`<div class="won">${fresh.map(x => badges.medal(x)).join('')}<h1>${fresh.length > 1 ? t('Nowe odznaki') : t('Nowa odznaka')}</h1><p>${fresh.map(x => `${badges.flag(x.cc)} ${esc(x.name)}`).join('<br>')}</p></div><button class="big" data-a="x">${t('Super')}</button>`); snow($('msg')); buzz(); await closed(); }
  const real = day.stats.runs || day.stats.dist > 300; if (S.note && !day.note && real && free()) { askNote(true); await closed(); }
}
function askNote(auto) {
  const d = view.day; dialog(`<h1>${auto ? t('Jak było?') : t('Opis dnia')}</h1><textarea id="nText" maxlength="2000" rows="5" placeholder="${t('Warunki, z kim, co się udało…')}" aria-label="${t('Opis dnia')}">${esc(d.note ?? '')}</textarea><button class="big" data-a="s">${t('Zapisz')}</button><div class="row"><button data-a="x">${auto ? t('Pomiń') : t('Anuluj')}</button></div>${auto ? `<p class="mut fine">${t('To pytanie wyłączysz w ustawieniach.')}</p>` : ''}`,
    { s: async () => { d.note = $('nText').value.trim() || undefined; d.mod = Date.now(); await store.saveDay(d).catch(() => toast('Nie udało się zapisać dnia.')); if (tab === 'day' && !P) drawDay(false); sync(); } });
}
// --- zdjęcia z dnia: pasek pod wynikami i miniatury na mapie
let shots = []; const noShots = () => { shots.forEach(x => { x.m?.remove(); URL.revokeObjectURL(x.u); }); shots = []; };
async function drawPhotos() {
  const el = $('dPh'), v = view, d = v?.day; if (!el || d.demo) return noShots(); const L = d.photos ?? [], u = await Promise.all(L.map(p => photos.thumb(d, p))); if (view !== v || !$('dPh') || tab !== 'day') return u.forEach(x => URL.revokeObjectURL(x)); noShots();
  shots = L.map((p, i) => ({ p, u: u[i] })).filter(x => x.u); const add = `<button class="ph-add ${shots.length ? '' : 'wide'}" data-ph="add"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.4"/></svg>${shots.length ? '' : t('Dodaj zdjęcia z dnia')}</button>`;
  $('dPh').innerHTML = `<div class="ph">${shots.map((x, i) => `<button data-ph="${i}" aria-label="${t('Zdjęcie, {0}', hm(x.p.t))}"><img src="${x.u}" alt=""><small>${hm(x.p.t)}</small></button>`).join('')}${add}</div>`;
  if (!P) shots.forEach((x, i) => { const n = document.createElement('button'); n.className = 'shot'; n.style.backgroundImage = `url(${x.u})`; n.setAttribute('aria-label', t('Zdjęcie, {0}', hm(x.p.t))); n.onclick = e => { e.stopPropagation(); openPhoto(i); }; x.m = M.marker(n).setLngLat([x.p.lon, x.p.lat]).addTo(M.map); });
}
async function findPhotos(loud) {
  const v = view, d = v.day; const r = await photos.scan(d, v.pts, true).catch(() => null); if (view !== v || !r) return; if (r.n) drawPhotos();
  if (r.status === 'denied') { if (loud) dialog(`<h1>${t('Brak dostępu do zdjęć')}</h1><p>${t('Włącz go w Ustawieniach iPhone’a: Aplikacje, {app}, Zdjęcia.')}</p><button class="big" data-a="x">OK</button>`); return; } if (loud || r.n) toast(r.n ? t('Dodane zdjęcia: {0}', r.n) : 'Brak zdjęć przy tym śladzie.');
}
$('dayPic').onchange = async e => { const f = [...e.target.files]; e.target.value = ''; if (!f.length || !view) return; const v = view; toast('Sprawdzam zdjęcia…'); const r = await photos.pick(v.day, v.pts, f); if (view === v && r.n) drawPhotos(); toast(r.no ? t('Dodane: {0}. Pominięte: {1}, nie z tego dnia lub miejsca.', r.n, r.no) : t('Dodane zdjęcia: {0}', r.n)); };
async function openPhoto(i) {
  const v = view, x = shots[i], w = $('big'), u = x && await photos.full(v.day, x.p); if (!u) return; w.innerHTML = `<div class="zoom"><img src="${u}" alt="${t('Zdjęcie, {0}', hm(x.p.t))}" draggable="false"></div><button class="b-x" aria-label="${t('Zamknij')}"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button><button class="b-d" aria-label="${t('Usuń zdjęcie')}"><svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg></button><p>${hm(x.p.t)}</p>${shots.length > 1 ? `<div class="b-n"><button data-n="-1" ${i ? '' : 'disabled'} aria-label="${t('Poprzedni')}"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><button data-n="1" ${i < shots.length - 1 ? '' : 'disabled'} aria-label="${t('Następny')}"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div>` : ''}`; if (!w.open) w.showModal(); resort.zoomer(w.firstChild, w.querySelector('img'));
  w.querySelector('.b-x').onclick = () => w.close(); w.querySelector('.b-n')?.addEventListener('click', e => { const n = e.target.closest('[data-n]'); if (n && !n.disabled) { URL.revokeObjectURL(u); openPhoto(i + +n.dataset.n); } }); w.querySelector('.b-d').onclick = async () => { await photos.drop(v.day, x.p); w.close(); drawPhotos(); toast('Usunięte z aplikacji. W galerii zostaje.'); };
}
// wygaszenie, powrót, awaria
document.addEventListener('visibilitychange', () => { if (!rec) return; if (document.hidden) flush(); else if (!rec.paused) { if (native) return poll(); wake(true); watchOff(); watchOn(); } });
addEventListener('pagehide', flush);

// --- kieszeń
function pocket() { $('pocket').hidden = false; wake(true); paint(); glow(rec?.last?.spd ?? 0); }
function closePocket() { $('pocket').hidden = true; $('pHold').classList.remove('on'); }
{ let h; const b = $('pHold'), off = () => { clearTimeout(h); b.classList.remove('on'); };
  b.onpointerdown = e => { e.preventDefault(); b.classList.add('on'); h = setTimeout(() => { buzz(); closePocket(); wake(true); M.track(rec?.res ?? null); drawRide(); }, 1500); };
  b.onpointerup = b.onpointercancel = b.onpointerleave = off; b.oncontextmenu = e => e.preventDefault();
  b.onkeydown = e => { if (e.key === 'Enter') closePocket(); }; $('pocket').addEventListener('touchmove', e => e.preventDefault(), { passive: false }); }

// --- dzień
const coords = (a, b) => view.pts.slice(a, b + 1).map(p => [p.lon, p.lat]), key = p => `${p.ref ?? ''}|${p.name ?? ''}`;
const gotOf = res => [...new Set(res.segs.flatMap(g => g.type === 'run' ? g.pistes.filter(p => !p.off).map(key) : []))];
const I = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, IC = { map: I('<path d="M3 19 10 6l4 7 2-3 5 9zM7.7 10.4l2.3 1.8 2-1.6"/>'), sun: I('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.400 1.400M18.400 5.600 17 7M7 17l-1.400 1.400"/>'), nav: I('<path d="M5 21v-7a4 4 0 0 1 4-4h10M14.500 5.500 19 10l-4.500 4.500"/>'), pause: I('<path class="f" d="M7 5h3.600v14H7zM13.400 5H17v14h-3.600z"/>'), stop: I('<rect class="f" x="6" y="6" width="12" height="12" rx="2.500"/>'), play: I('<path class="f" d="M7 4.500v15l12.500-7.500z"/>'), card: I('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m5 16 4.500-5 3.500 4 2.500-2.500 3.500 3.500"/><circle cx="15.500" cy="8.500" r="1.300"/>') };
const GO = `<span class="go"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M7 4.5v15l12.5-7.5z"/></svg></span>`;
// Lista zjazdów i wyciągów, ta sama po dniu i w trakcie jazdy.
function timeline(segs, day, sel) { const mv = !down(day); let n = 0; return segs.map((g, i) => g.type === 'run'
      ? `<li ${i === sel ? 'class="sel"' : ''}><button data-i="${i}" aria-label="${t('Odtwórz zjazd {0}', ++n)}"><time>${hm(g.t0)}</time><span>${g.pistes.map(badge).join('') || (mv ? t('Odcinek {0}', n) : t('Zjazd'))}</span><b>${kmh(g.max)} ${U.v}<i style="background:${speedColor(g.max)}"></i></b>${GO}<small>${km(g.dist)}, ${mv ? `${alt(g.climb)} ${U.h} ${t('w górę')}` : `${alt(g.drop)} ${U.h} ${t('w dół')}`}, ${dur(g.t1 - g.t0)}, ${t('średnio')} ${kmh(g.avg)} ${U.v}${D.mark(day, g)}</small></button></li>`
      : `<li class="l"><button data-i="${i}"><time>${hm(g.t0)}</time><span>${esc(g.name ?? t('Wyciąg'))}${g.down ? ` (${t('w dół')})` : ''}</span><span>${dur(g.t1 - g.t0)}</span></button></li>`).join(''); }
async function drawDay(fit) {
  const el = $('day');
  if (!view) { const d = (await store.days().catch(() => [])).find(d => !d.open); if (d) { await openDay(d); return; } }
  if (!view) { M.track(null); shown(false); el.innerHTML = `<h1>${t('Jeszcze bez śladu')}</h1><p class="mut">${t('Nagraj dzień, wczytaj plik GPX (na przykład z zegarka) albo obejrzyj przykład.')}</p><div class="row"><button data-a="gpx">${t('Wczytaj GPX')}</button><button data-a="demo">${t('Przykładowy dzień')}</button></div>`; return; }
  const { day, segs, stats: s, pts } = view; M.run(null); M.track(view, fit && !calm()); M.me(null); M.focus(null); shown(true); if (fit) M.fit(pts.map(p => [p.lon, p.lat]));
  const mv = !down(day);
  el.innerHTML = `<div><h1>${day.demo ? t('Przykładowy dzień') : esc(date(day.start))}</h1><p class="mut">${day.demo ? t('Symulacja na prawdziwych trasach') : `${esc(env?.name ?? '')}, ${hm(s.t0)}–${hm(s.t1)}`}${mv ? '' : `, ${s.runs} ${runs(s.runs)}`}</p>${day.demo ? '' : `<button class="tag" data-a="sport">${sportOf(day).i} ${t(sportOf(day).n)}</button>`}</div>
    ${stats([t('maks.'), kmh(s.max), U.v], mv ? [t('w górę'), alt(s.up), U.h] : [t('w dół'), alt(s.drop), U.h], [t('dystans'), ...km(s.dist).split(' ')], [t('w ruchu'), dur(s.ski)])}
    ${day.note ? `<button class="note" data-a="note" aria-label="${t('Zmień opis')}">${esc(day.note)}</button>` : ''}
    <div id="dPh"></div>
    <div class="row ic"><button data-a="film" class="tint">${IC.play}${t('Odtwórz dzień')}</button><button data-a="card" class="k-pk">${IC.card}${t('Karta dnia')}</button>${day.demo || day.note || !S.note ? '' : `<button data-a="note">${t('Dodaj opis')}</button>`}</div>
    ${s.gaps ? `<p class="warn">${t('Przerwy w sygnale GPS: {0}. W tym czasie prędkość nie była mierzona.', s.gaps)}</p>` : ''}
    <div class="prof"></div>
    ${segs.length ? '' : `<p class="mut">${t('W tym śladzie nie ma zjazdów.')}</p>`}
    <ol class="tl">${timeline(segs, day)}</ol>
    <div class="links"><button data-a="export">${t('Zapisz GPX')}</button>${day.demo ? '' : `<button data-a="del" class="bad">${t('Usuń dzień')}</button>`}</div>`;
  profile(el.querySelector('.prof'), view, p => M.me(p)); drawPhotos();
}
$('day').onclick = e => {
  const ph = e.target.closest('[data-ph]')?.dataset.ph; if (ph) return ph !== 'add' ? openPhoto(+ph) : native ? findPhotos(true) : $('dayPic').click();
  const a = e.target.closest('[data-a]')?.dataset.a, b = e.target.closest('[data-i]');
  if (a) ({ gpx: () => $('file').click(), demo, export: exportGPX, del: askDel, film: () => openPlay('all', true), card: makeCard, sport: () => pickSport(view.day.sport ?? 'ski', async k => { const d = view.day; d.sport = k; d.mod = Date.now(); const x = anal(view.raw, env, d); Object.assign(d, { stats: x.stats, got: gotOf(x), spots: undefined }); view = { day: d, raw: view.raw, ...x }; await store.saveDay(d).catch(() => {}); sync(); drawDay(false); }), note: () => askNote(false) })[a]?.();
  if (b) openPlay(+b.dataset.i, true);
};

// --- odtwarzacz zjazdów
function openPlay(i, go = false) {
  const { segs, pts, stats: s } = view, all = i === 'all', g = all ? { a: 0, b: pts.length - 1, all: true } : segs[i], order = segs.map((g, i) => g.type === 'run' ? i : -1).filter(k => k >= 0); P?.destroy(); if (!g) return;
  const prev = all ? null : segs[i].type === 'run' ? order[order.indexOf(i) - 1] : order.findLast(k => k < i), next = all ? null : segs[i].type === 'run' ? order[order.indexOf(i) + 1] : order.find(k => k > i);
  closeTrack(); shots.forEach(x => x.m?.remove()); playing = i; queueMicrotask(drawMarks); Pn.unmini(); setUp(false); $('sheet').classList.add('play'); $('day').hidden = true; $('play').hidden = false; M.me(null); M.focus(null); M.track(view); shown(false); M.run(all ? null : pts.slice(g.a, g.b + 1));
  const head = all ? `<b>${t('Cały dzień')}</b><small>${down(view.day) ? `${s.runs} ${runs(s.runs)}, ` : ''}${t('postoje są pomijane')}</small>` : g.type === 'run' ? `<span class="names">${g.pistes.map(badge).join('') || `<b>${down(view.day) ? t('Zjazd') : t(sportOf(view.day).n)}</b>`}</span><small>${down(view.day) ? t('Zjazd {0} z {1}', order.indexOf(i) + 1, order.length) : t('Odcinek {0} z {1}', order.indexOf(i) + 1, order.length)}, ${km(g.dist)}, ${alt(g.drop)} ${U.h} ${t('w dół')}</small>` : `<b>${esc(g.name ?? t('Wyciąg'))}</b><small>${t('Wyciąg')}, ${dur(g.t1 - g.t0)}</small>`;
  P = replay($('play'), { M, view, seg: g, head, ghost: !all && g.type === 'run' ? D.versus(view.day, pts, g) : null, prev: prev != null && (on => openPlay(prev, on)), next: next != null && (on => openPlay(next, on)), onClose: () => { const l = view?.live; closePlay(); if (!l) return drawDay(true); if (l.full) setUp(true); M.track(rec?.res ?? null); shown(rec?.res?.segs.length); drawRide(); lightRun(!l.full); }, onEnd: () => { if (S.next && next != null) setTimeout(() => { if (playing === i) openPlay(next, true); }, 900); } });
  if (!all && g.type === 'run' && !view.day.demo) D.offer($('play'), pts, g, nameOf(g)); M.margin(true); // panel jest już pełny, więc mapa zna jego wysokość
  if (!S.camera) M.fit(coords(g.a, g.b)); if (go) P.play(true);
}
function closePlay() { if (!P) return; queueMicrotask(drawMarks); P.destroy(); P = null; playing = -1; M.run(null); $('play').hidden = true; $('sheet').classList.remove('play'); $('day').hidden = tab !== 'day'; if (view?.live) { view = view.live.keep; $('ride').hidden = tab !== 'ride'; } }
function makeCard() { const fail = () => toast('Nie udało się zrobić karty.'); dialog(studio.html()); studio.start($('msgBody'), { view, place: env?.name ?? t('Dzień na nartach'), env, send, fail }).catch(fail); }
const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
async function sendText(url) {
  if (native) return native('share', { text: url }).catch(() => toast('Nie udało się skopiować linku.'));
  if (navigator.share) try { return await navigator.share({ url }); } catch (e) { if (e.name === 'AbortError') return; }
  copy(url);
}
const copy = s => navigator.clipboard.writeText(s).then(() => toast('Link skopiowany.'), () => dialog(`<h1>${t('Twój link')}</h1><p class="sel" style="overflow-wrap:anywhere">${esc(s)}</p><button class="big" data-a="x">OK</button>`));
async function send(f) {
  if (native) return native('share', { name: f.name, b64: await b64(f) }).catch(() => toast('Nie udało się zapisać pliku.'));
  try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}
async function openDay(d) {
  await loaded; const e = await use(d.region ?? 'arlberg', false), raw = await store.points(d.id); view = { day: d, raw, ...anal(raw, e, d) };
  if (!d.got) { d.got = gotOf(view); store.saveDay(d).catch(() => {}); } show('day');
}
function askDel() { const d = view.day; dialog(`<h1>${t('Usunąć ten dzień?')}</h1><p>${t('Trafi do kosza w Historii. Przez {0} dni możesz go przywrócić.', KEEP)}</p><div class="row"><button data-a="n">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { y: async () => { await store.toTrash(d.id); cloud.forget(d.id); sync(); view = null; M.focus(null); M.track(null); show('hist'); toast('Dzień jest w koszu.'); } }); }
// Kosz: przywracanie i usuwanie na zawsze. Po 30 dniach dni znikają same.
const KEEP = 30, burn = async d => { await photos.clear(d).catch(() => {}); await store.removeDay(d.id); };
const sweep = async () => { for (const d of await store.trash()) if (Date.now() - d.trash > KEEP * 864e5) await burn(d); };
async function openTrash() {
  const L = await store.trash(), left = d => Math.max(1, Math.ceil(KEEP - (Date.now() - d.trash) / 864e5)), again = async () => { drawHist(); if ((await store.trash()).length) openTrash(); }, acts = {};
  const sure = (n, f) => dialog(`<h1>${t('Usunąć na zawsze?')}</h1><p>${n} ${t('Tego nie da się cofnąć.')}</p><div class="row"><button data-a="n">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { n: openTrash, y: async () => { await f(); again(); } });
  L.forEach((d, i) => { acts[`r${i}`] = async () => { cloud.unforget(d.id); await store.restore(d.id); toast('Dzień wrócił do Historii.'); sync(); again(); }; acts[`d${i}`] = () => sure(`${esc(date(d.start))}.`, () => burn(d)); });
  acts.all = () => sure(t('Dni w koszu: {0}.', L.length), async () => { for (const d of L) await burn(d); });
  dialog(`<h1>${t('Kosz')}</h1><ul class="trash">${L.map((d, i) => `<li><b>${esc(date(d.start))}</b><small>${line(d)}</small><small>${t('Zniknie za {0}', `${left(d)} ${plu(left(d), 'dzień')}`)}</small><div class="row"><button data-a="r${i}" class="tint">${t('Przywróć')}</button><button data-a="d${i}" class="bad">${t('Usuń na zawsze')}</button></div></li>`).join('')}</ul><div class="row">${L.length > 1 ? `<button data-a="all" class="bad">${t('Opróżnij kosz')}</button>` : ''}<button data-a="x">${t('Zamknij')}</button></div>`, acts);
}
async function exportGPX() {
  const d = view.day, day = new Date(d.start), iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  await send(new File([toGPX(view.raw, `${env?.name ?? 'Narty'} ${iso}`)], `narty-${iso}.gpx`, { type: 'application/gpx+xml' }));
}
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const raw = parseGPX(await f.text()); await loaded; const p = raw[raw.length >> 1]; let x = await reg.findAt(p.lon, p.lat), near = null;
    if (!x && !S.saver) near = await reg.nearest(p.lon, p.lat).catch(() => null);
    const e = x ? await use(x.id, false) : null, res = analyze(raw, e ?? { origin: [p.lon, p.lat] }); if (res.pts.length < 2) throw new Error('W tym pliku jest za mało punktów.');
    const day = { id: `g${raw[0].t}`, start: raw[0].t, end: raw.at(-1).t, open: false, stats: res.stats, region: x?.id, got: x ? gotOf(res) : null };
    try { await store.removeDay(day.id); await store.addPoints(day.id, raw); await store.saveDay(day); } catch { toast('Nie udało się zapisać dnia w telefonie.'); }
    view = { day, raw, ...res }; show('day');
    if (near) dialog(`<h1>${t('To rejon {0}', esc(near.name))}</h1><p>${t('Pobierz jego mapę (ok. {0} MB), a rozpoznam trasy i wyciągi z tego śladu.', num(reg.estimate(near.box)))}</p><button class="big" data-a="y">${t('Pobierz mapę')}</button><div class="row"><button data-a="n">${t('Nie teraz')}</button></div>`, { y: async () => { const id = await get(near); if (id) { day.region = id; day.got = null; await openDay(day); await store.saveDay({ ...day, stats: view.stats }).catch(() => {}); } } });
  } catch (err) { oops('Nie udało się wczytać', err); }
};
async function demo() {
  try { const [a] = await Promise.all([json('demo.json'), use('arlberg', false)]), day0 = new Date(); day0.setHours(8, 45, 0, 0);
    const raw = a.map(p => ({ t: +day0 + p[0] * 1000, lat: p[1], lon: p[2], acc: p[3], spd: p[4], alt: p[5] })); view = { day: { id: 'demo', demo: true, start: +day0, region: 'arlberg' }, raw, ...analyze(raw, env) }; show('day');
  } catch { toast('Nie udało się wczytać danych mapy.'); }
}

// --- historia
// Suma metrów w dół z całej historii mierzona prawdziwymi górami.
const TOPS = [['Giewont', 1895], ['Rysy', 2501], ['Zugspitze', 2962], ['Mont Blanc', 4806], ['Kilimandżaro', 5895], ['Mount Everest', 8849], ['Trzy Everesty', 26547], ['Dziesięć Everestów', 88490]];
const tabs = (name, cur, a) => `<div class="seg">${a.map(([k, n]) => `<label><input type="radio" name="${name}" value="${k}" ${k === cur ? 'checked' : ''} aria-label="${t(n)}"><span>${t(n)}</span></label>`).join('')}</div>`;
const pick = (name, cur, a) => `<select name="${name}" aria-label="${name === 'cA' ? t('Pierwsze do porównania') : t('Drugie do porównania')}">${a.map(([k, n]) => `<option value="${esc(k)}" ${k === cur ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`;
const sfmt = (k, v) => !Number.isFinite(v) ? '–' : k === 'max' || k === 'avg' ? `${kmh(v)} ${U.v}` : k === 'drop' || k === 'high' || k === 'up' ? `${alt(v)} ${U.h}` : k === 'dist' ? km(v) : k === 'ski' ? dur(v) : num(v, v % 1 ? 1 : 0);
const shortDate = x => new Date(x).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: '2-digit' });
let hTab = 'days', cA = null, cB = 'mean', met = 'max', bar = -1;
async function drawHist() {
  const el = $('hist'), d = await reload(), bin = (await store.trash().catch(() => [])).length; M.track(null); shown(false); M.got(null); const can = bin ? `<div class="links"><button data-bin="1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>${t('Kosz')} (${bin})</button></div>` : '';
  if (!d.length) { el.innerHTML = `<h1>${t('Historia')}</h1><p class="mut">${t('Tu pojawią się zapisane dni, porównania i odznaki.')}</p><div class="row"><button data-a="demo">${t('Zobacz przykładowy dzień')}</button></div>${can}`; return; }
  el.innerHTML = `<h1>${t('Historia')}</h1>${tabs('hTab', hTab, [['days', 'Dni'], ['cmp', 'Porównaj'], ['got', 'Odznaki'], ['world', 'Świat']])}<div id="hBody"></div>${hTab === 'days' ? can : ''}`; ({ days: histDays, cmp: histCmp, got: histGot, world: histWorld })[hTab](d);
}
const line = x => down(x) ? `${x.stats.runs} ${runs(x.stats.runs)}, ${alt(x.stats.drop)} ${U.h} ${t('w dół')}` : `${km(x.stats.dist)}, ${alt(x.stats.up ?? 0)} ${U.h} ${t('w górę')}`;
let stopW = null; async function openWrap(kind) {
  const all = await fillSpots((await reload()).filter(down)).then(() => saved), f = wrapped.facts(all, wrapped.range(kind)); if (!f) return toast('Brak dni w tym okresie.'); const w = $('wrap'); if (!w.open) w.showModal(); stopW?.(); stopW = await wrapped.play(w, f, { send, close: () => w.close() });
}
$('wrap').addEventListener('close', () => { stopW?.(); stopW = null; $('wrap').innerHTML = ''; });
const wrapRow = () => { const y = wrapped.range('year'), z = wrapped.range('season'); return `<div class="wrapb"><b>Wrapped</b><div>${[['year', y], ['season', z]].filter(([, r]) => saved.some(x => x.start >= r.a && x.start <= r.b)).map(([k, r]) => `<button data-wr="${k}">${k === 'year' ? r.name : `${t('Sezon')} ${r.name}`}</button>`).join('')}</div></div>`; };
// Kafelek z datą ma kolor najwyższej prędkości dnia, ten sam co na mapie i w legendzie.
const tile = x => { const c = speedColor(x.stats.max), q = new Date(x.start); return `<i class="dt" style="--k:${c};--o:${lum(c) > .3 ? '#10202e' : '#fff'}"><em>${q.getDate()}</em><small>${q.toLocaleDateString(locale(), { month: 'short' }).replace('.', '')}</small></i>`; };
function histDays(d) {
  const s = goals.sum(d.filter(down)); $('hBody').innerHTML = `${stats([plu(d.length, 'dzień'), d.length], [runs(s.runs), num(s.runs)], [t('w dół'), alt(s.drop), U.h], [t('rekord'), kmh(s.max), U.v])}
    ${wrapRow()}<ul class="days">${d.map(x => `<li><button class="hd" data-id="${esc(x.id)}">${tile(x)}<b>${esc(date(x.start))}</b><span class="mut">${x.sport ? `${sportOf(x).i} ` : ''}${line(x)}, ${t('maks.')} ${kmh(x.stats.max)} ${U.v}</span>${x.note ? `<span class="nt">${esc(x.note)}</span>` : ''}</button></li>`).join('')}</ul>`;
}
// Porównania: wykres dni oraz dwa dowolne dni lub podsumowania obok siebie.
let hs = null; function histCmp(d0) {
  const kind = x => down(x) ? 'down' : x.sport, kinds = [...new Set(d0.map(kind))]; if (!kinds.includes(hs)) hs = kinds.includes('down') ? 'down' : kinds[0]; const d = d0.filter(x => kind(x) === hs), RW = hs === 'down' ? goals.ROWS : goals.MOVE; if (!RW.some(x => x[0] === met)) met = RW[0][0];
  const from = goals.from('season'), se = d.filter(x => x.start >= from), opt = [['mean', t('Średni dzień')], ['best', t('Rekordy')], ['season', t('Ten sezon razem')], ['all', t('Wszystko razem')], ...d.map(x => [x.id, shortDate(x.start)])], of = k => ({ mean: () => goals.mean(d), best: () => goals.best(d), season: () => goals.sum(se), all: () => goals.sum(d) }[k] ?? (() => d.find(x => x.id === k)?.stats ?? goals.mean(d)))();
  if (!opt.some(o => o[0] === cA)) cA = d[0].id; const A = of(cA), B = of(cB), last = d.slice(0, 14).reverse(), vals = last.map(x => x.stats[met] ?? 0), top = Math.max(...vals, 1e-9), rec0 = Math.max(...d.map(x => x.stats[met] ?? 0)), av = goals.mean(d)[met]; if (bar < 0 || bar >= last.length) bar = last.length - 1; const x = last[bar], W = 100 / last.length, low = met === 'high' ? Math.min(...vals) * .9 : 0, H = v => Math.max(2, (v - low) / (top - low || 1) * 100);
  $('hBody').innerHTML = `${kinds.length > 1 ? `<div class="chips">${kinds.map(k => `<label><input type="radio" name="hs" value="${k}" ${k === hs ? 'checked' : ''}><span>${k === 'down' ? `⛷️ ${t('Zjazdowe')}` : `${SPORTS[k].i} ${t(SPORTS[k].n)}`}</span></label>`).join('')}</div>` : ''}<div class="chips">${RW.map(([k, n]) => `<label><input type="radio" name="met" value="${k}" ${k === met ? 'checked' : ''}><span>${t(n)}</span></label>`).join('')}</div>
    <div class="read k-${TINT[met] ?? 'ru'}"><b>${sfmt(met, x.stats[met])}</b><span>${esc(date(x.start))}${x.stats[met] === rec0 && d.length > 1 ? `, ${t('rekord')}` : ''}</span></div>
    <div class="bars k-${TINT[met] ?? 'ru'}" role="group" aria-label="${t('Ostatnie dni')}">${last.map((y, i) => `<button data-bar="${i}" aria-label="${esc(shortDate(y.start))}: ${esc(sfmt(met, y.stats[met]))}" ${i === bar ? 'aria-current="true"' : ''}><i style="height:${H(vals[i]).toFixed(1)}%"></i></button>`).join('')}${d.length > 1 && av <= top ? `<span class="avg" style="bottom:${H(av).toFixed(1)}%"></span>` : ''}</div>
    ${d.length > 1 ? `<p class="mut fine"><i class="dash"></i> ${t('średnio')} ${sfmt(met, av)}</p>` : ''}
    <h2>${t('Obok siebie')}</h2><div class="vs">${pick('cA', cA, opt)}${pick('cB', cB, opt)}</div>
    ${duel(A, B, RW.map(x => x[0]), ['', ''], opt.filter(o => o[0] === cA || o[0] === cB).map(o => o[1]).concat(''))}`;
}
// Dwie strony obok siebie: paski rosną od środka, dłuższy wygrywa. Wynik to liczba wygranych konkurencji.
const LBL = { ...Object.fromEntries(goals.MOVE), ...Object.fromEntries(goals.ROWS), days: 'Dni na nartach' };
function duel(A, B, keys, heads, names) {
  let x = 0, y = 0; const rows = keys.map(k => { const a = A?.[k] ?? 0, b = B?.[k] ?? 0, m = Math.max(a, b) || 1, same = sfmt(k, a) === sfmt(k, b), base = k === 'high' ? Math.min(a, b) * .8 : 0, w = v => (Math.max(.04, (v - base) / (m - base || 1)) * 100).toFixed(0); if (!same) a > b ? x++ : y++; return `<li><b class="${!same && a > b ? 'w' : ''}">${sfmt(k, a)}</b><span>${t(LBL[k])}</span><b class="${!same && b > a ? 'w' : ''}">${sfmt(k, b)}</b><i class="${!same && a > b ? 'w' : ''}" style="width:${w(a) / 2}%"></i><i class="${!same && b > a ? 'w' : ''}" style="width:${w(b) / 2}%"></i></li>`; }).join('');
  return `<div class="duel"><div class="sc">${heads[0]}<strong aria-label="${esc(names[0])} ${x}, ${esc(names[1])} ${y}"><span class="${x > y ? 'w' : ''}">${x}</span><small>:</small><span class="${y > x ? 'w' : ''}">${y}</span></strong>${heads[1]}</div><ul>${rows}</ul></div>`;
}
async function fillSpots(d) { // starsze dni liczymy raz, po kolei
  for (const x of d) if (!x.spots) try { const e = await envFor(x), raw = await store.points(x.id); setOrigin(e.origin); const s = await down(x) ? badges.spotsOf(anal(raw, e, x), e) : []; x.spots = s; await store.saveDay(x); } catch { /* spróbujemy następnym razem */ }
  if (env) setOrigin(env.origin); return d;
}
async function histGot(all0) {
  const d = all0.filter(down);
  $('hBody').innerHTML = `<p class="mut">${t('Liczę…')}</p>`; await loaded; await fillSpots(d); if (tab !== 'hist' || hTab !== 'got' || !$('hBody')) return;
  const sp = new Map(); for (const x of [...d].reverse()) for (const q of x.spots ?? []) { const k = badges.keyOf(q), o = sp.get(k) ?? sp.set(k, { ...q, first: x.start, days: new Set() }).get(k); o.days.add(new Date(x.start).toDateString()); }
  const drop = d.reduce((s, x) => s + x.stats.drop, 0), nx = TOPS.find(m => m[1] > drop), tm = m => S.unit === 'mi' ? `${alt(m)} ft` : `${num(m)} m`, cc = new Set([...sp.values()].map(x => x.cc).filter(Boolean));
  const all = new Map(); for (const f of env.geo.pistes.features) { const p = f.properties; if (p.name || p.ref) (all.get(key(p)) ?? all.set(key(p), { ...p, ids: [] }).get(key(p))).ids.push(p.id); }
  const got = [...new Set(d.filter(x => (x.region ?? 'arlberg') === env.id).flatMap(x => x.got ?? []))].filter(k => all.has(k));
  $('hBody').innerHTML = `<h2>${t('Ośrodki')} <small>${sp.size}${cc.size > 1 ? `, ${t('kraje: {0}', cc.size)}` : ''}</small></h2>${sp.size ? `<button class="big calm" data-w="1">${t('Mapa świata')}</button><ul class="medals">${[...sp.values()].map(x => `<li>${badges.medal(x, x.days.size)}<b>${esc(x.name)}</b><small>${badges.flag(x.cc)} ${esc(shortDate(x.first))}${x.days.size > 1 ? `, ${x.days.size} ${plu(x.days.size, 'dzień')}` : ''}</small></li>`).join('')}</ul>` : ''}<p class="mut fine">${t('Odznakę dostajesz po pierwszym zjeździe w nowym ośrodku. Srebrna od 3 dni, złota od 7.')}</p>
    <h2>${t('Zdobyte góry')}</h2><div class="goal"><span><span>${nx ? t('Następna góra: {0}', t(nx[0])) : t('Wszystkie góry zdobyte')}</span><b>${nx ? t('{0} z {1}', tm(drop), tm(nx[1])) : ''}</b></span><div class="bar"><i style="width:${nx ? drop / nx[1] * 100 : 100}%"></i></div></div>
    <ul class="peaks">${TOPS.map(([n, h]) => `<li class="${drop >= h ? 'y' : ''}"><svg viewBox="0 0 44 36" aria-hidden="true"><path d="M2 34 17 7l7 11 5-7 13 23z"/></svg><b>${t(n)}</b>${tm(h)}</li>`).join('')}</ul>
    <h2>${t('Kolekcja tras: {0}', esc(env.name))}</h2><div class="goal"><span><span>${t('Przejechane trasy')}</span><b>${t('{0} z {1}', got.length, all.size)}</b></span><div class="bar"><i style="width:${all.size ? got.length / all.size * 100 : 0}%"></i></div></div>
    ${got.length ? `<div class="col">${got.map(k => badge(all.get(k))).join('')}</div><p class="mut fine">${t('Zdobyte trasy świecą na mapie na żółto.')}</p>` : `<p class="mut">${t('Przejedź trasę z numerem lub nazwą, a pojawi się tutaj.')}</p>`}`;
  M.got(got.flatMap(k => all.get(k).ids)); if (got.length) M.home();
}
$('hist').onclick = e => { if (e.target.closest('[data-a=demo]')) return demo(); if (e.target.closest('[data-bin]')) return openTrash(); const md = e.target.closest('.medals li'); if (md) return spin(md.querySelector('svg')); { const w = e.target.closest('[data-w]'); if (w) return openWorld(w.closest('li') ? +w.dataset.w : null); } const wr = e.target.closest('[data-wr]')?.dataset.wr; if (wr) return openWrap(wr); const b = e.target.closest('[data-bar]'); if (b) { bar = +b.dataset.bar; const y = $('hist').scrollTop; histCmp(saved); $('hist').scrollTop = y; return; } const x = saved.find(x => x.id === e.target.closest('[data-id]')?.dataset.id); if (x) openDay(x); };
$('hist').onchange = e => { const n = e.target.name, v = e.target.value, y = $('hist').scrollTop; if (n === 'hTab') { hTab = v; enter($('hist'), 0, 'mv2'); return drawHist(); } if (n === 'met' || n === 'hs') enter($('hist'), 0, 'mv2'); if (n === 'met') { met = v; bar = -1; } if (n === 'hs') { hs = v; bar = -1; cA = null; } if (n === 'cA') cA = v; if (n === 'cB') cB = v; histCmp(saved); $('hist').scrollTop = y; if (n === 'met') $('hist').querySelector('.chips :checked').parentNode.scrollIntoView({ inline: 'center', block: 'nearest' }); };

// --- cele
async function drawGoals() {
  let d = await reload(); M.track(null); shown(false); if (goals.list().some(g => g.m === 'spots') && d.some(x => !x.spots)) d = await fillSpots(d); if (tab !== 'goals') return;
  const a = withNow(), L = goals.list(), now = Date.now();
  $('goals').innerHTML = `<h1>${t('Cele')}</h1>${L.length ? `<ul class="glist">${L.map(g => { const p = goals.progress(g, a), q = Math.ceil((goals.span(g)[1] - now) / 864e5), soon = g.p === 'once' && !goals.isToday(g), c = 2 * Math.PI * 26; return `<li class="k-${TINT[g.m]}${p.done ? ' ok' : ''}"><svg class="ring" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26"/><circle class="v" cx="32" cy="32" r="26" stroke-dasharray="${(c * p.part).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>${p.done ? '<path d="m22 33 7 7 14-15"/>' : `<text x="32" y="37">${Math.floor(p.part * 100)}%</text>`}</svg><div><small>${t(goals.label(g))}</small><b>${t(goals.METRIC[g.m])}</b><span>${t('{0} z {1}', gfmt(g.m, p.v), gfmt(g.m, g.v))}</span><small>${soon ? esc(date(g.at)) : p.done ? t('Cel osiągnięty') : goals.isToday(g) ? t('zostało {0}', gfmt(g.m, g.v - p.v)) : t('zostało {0}, {1} do końca', gfmt(g.m, g.v - p.v), `${q} ${plu(q, 'dzień')}`)}</small></div><button data-del="${g.id}" aria-label="${t('Usuń cel')}"><svg viewBox="0 0 24 24"><path d="m7 7 10 10M17 7 7 17"/></svg></button></li>`; }).join('')}</ul>` : `<p class="mut">${t('Ustaw, ile chcesz przejechać dziś, w sezonie albo w roku. Postęp liczy się sam.')}</p>`}
    <button class="big" data-new="1">${t('Dodaj cel')}</button><p class="mut fine">${t('Cele odnawiają się same: dzienny codziennie, tygodniowy w poniedziałek, sezonowy 1 lipca. Cel na jutro jest jednorazowy.')}</p><div class="lv">${bit(() => home.tips(a, gfmt))}${bit(() => home.week(a))}${bit(() => home.records(saved, shortDate))}</div>`;
}
const HINT = { dist: { day: 30, once: 30, week: 150, month: 300, season: 500, year: 500 }, drop: { day: 5000, once: 5000, week: 25000, month: 50000, season: 100000, year: 100000 }, runs: { day: 15, once: 15, week: 80, month: 150, season: 300, year: 300 }, days: { day: 1, once: 1, week: 5, month: 8, season: 20, year: 20 }, spots: { day: 1, once: 1, week: 2, month: 3, season: 5, year: 5 }, up: { day: 800, once: 800, week: 3000, month: 6000, season: 15000, year: 15000 } };
function newGoal() {
  let m = 'dist', p = 'day'; const mi = S.unit === 'mi', unit = () => m === 'dist' ? mi ? 'mi' : 'km' : m === 'drop' || m === 'up' ? U.h : '', fill = () => { $('gV').value = HINT[m][p]; $('gU').textContent = unit(); };
  dialog(`<h1>${t('Nowy cel')}</h1><div class="chips wrap">${Object.entries(goals.METRIC).map(([k, n]) => `<label><input type="radio" name="gm" value="${k}" ${k === m ? 'checked' : ''}><span>${t(n)}</span></label>`).join('')}</div><div class="chips wrap">${Object.entries(goals.PERIOD).map(([k, n]) => `<label><input type="radio" name="gp" value="${k}" ${k === p ? 'checked' : ''}><span>${t(n)}</span></label>`).join('')}</div><label class="numb"><input id="gV" type="number" inputmode="decimal" min="1" step="any" aria-label="${t('Ile')}"><span id="gU"></span></label><button class="big" data-a="s">${t('Zapisz cel')}</button><div class="row"><button data-a="x">${t('Anuluj')}</button></div>`,
    { s: () => { const v = parseFloat(String($('gV').value).replace(',', '.')), k = m === 'dist' ? mi ? 1609.344 : 1000 : (m === 'drop' || m === 'up') && mi ? .3048 : 1; if (!goals.add({ m, p, v: v * k, ...(p === 'once' ? { at: goals.tomorrow() } : {}) })) toast('Wpisz liczbę większą od zera.'); else changed(); drawGoals(); } });
  fill(); $('msgBody').onchange = e => { if (e.target.name === 'gm') { m = e.target.value; fill(); } if (e.target.name === 'gp') { p = e.target.value; fill(); } };
}
$('goals').onclick = e => { if (e.target.closest('[data-new]')) newGoal(); const q = e.target.closest('[data-tip],[data-day]')?.dataset; if (q?.tip) { const [m, p, v] = q.tip.split('|'); goals.add({ m, p, v: +v }); if (native) buzz(); toast('Cel dodany.'); changed(); return drawGoals(); } if (q?.day) { const d = saved.find(x => x.id === q.day); if (d) return openDay(d); } const x = e.target.closest('[data-del]')?.dataset.del; if (x) { goals.remove(x); changed(); drawGoals(); } };

// --- pogoda na cały dzień
let wDay = 0; async function openWx() {
  if (!env) return; const w = $('wxd'), head = `<header><h1>${t('Pogoda')}</h1><button data-a="close">${t('Gotowe')}</button></header>`; if (!w.open) w.showModal(); if (!S.weather || S.saver) { w.innerHTML = `${head}<p>${t('Pogoda jest wyłączona w ustawieniach.')}</p>`; return; }
  w.innerHTML = `${head}<p class="mut">${t('Sprawdzam prognozę…')}</p>`; const e = env;
  try { const f = await meteo.hours(e, here), paintW = () => { w.innerHTML = `${head}${tabs('wDay', String(wDay), [['0', 'Dziś'], ['1', 'Jutro']])}<div class="wb">${meteo.render(f, wDay)}</div>`; }; if (!w.open) return; paintW(); w.onchange = x => { if (x.target.name === 'wDay') { wDay = +x.target.value; paintW(); } }; }
  catch { w.innerHTML = `${head}<p>${t('Nie udało się pobrać prognozy. Sprawdź internet i spróbuj ponownie.')}</p>`; }
}
$('wxd').onclick = e => { if (e.target.closest('[data-a=close]')) $('wxd').close(); };

// --- ustawienia
const names = { zorza: 'Zorza', turkus: 'Turkus', laguna: 'Laguna', lod: 'Lodowiec', szafir: 'Szafir', indygo: 'Indygo', fiolet: 'Fiolet', fuksja: 'Fuksja', malina: 'Malina', alpen: 'Alpenglow', czerwien: 'Czerwień', pomarancz: 'Pomarańcz', bursztyn: 'Bursztyn', slonce: 'Słońce', limonka: 'Limonka', kakao: 'Kakao', lupek: 'Łupek', atrament: 'Atrament' }, shapes = { szczyt: 'Szczyt', slad: 'Ślad', predkosc: 'Prędkość', gogle: 'Gogle', gondola: 'Gondola', swit: 'Świt', platek: 'Płatek', warstwice: 'Warstwice' };
let openSet = new Set();
function drawSet() {
  const row = o => {
    const d = o.d ? `<small>${t(o.d)}</small>` : '', v = S[o.k];
    if (o.t === 'sw') return `<label class="opt r"><span>${t(o.n)}${d}</span><input class="sw" type="checkbox" role="switch" data-k="${o.k}" ${v ? 'checked' : ''}></label>`;
    if (o.t === 'tel') return `<label class="opt"><span>${t(o.n)}${d}</span><input class="in" type="tel" data-k="${o.k}" value="${esc(v)}" placeholder="+48 600 000 000" autocomplete="off"></label>`;
    if (o.t === 'pal') { const own = v[0] === '#'; return `<fieldset class="opt"><span>${t(o.n)}</span><div class="pal6">${PALETTE.map(([k, h]) => `<label style="--d:${h}"><input type="radio" name="s-${o.k}" data-k="${o.k}" data-v="${k}" aria-label="${t(names[k])}" ${k === v || (k === 'indygo' && v === 'jagoda') ? 'checked' : ''}><span></span></label>`).join('')}${o.own ? `<label class="own ${own ? 'y' : ''}" style="--d:${hexOf(v)}"><input type="color" data-k="${o.k}" data-own="1" value="${hexOf(v)}" aria-label="${t('Własny kolor')}"><span></span></label>` : ''}</div>${o.own ? `<small>${t('Ostatnie kółko to dowolny kolor z całej palety.')}</small>` : ''}</fieldset>`; }
    if (o.t === 'icon') return `<fieldset class="opt"><div class="icons">${DESIGNS.map(k => `<label><input type="radio" name="s-icon" data-k="icon" data-v="${k}" aria-label="${t(shapes[k])}" ${k === v ? 'checked' : ''}><img alt="" src="data:image/svg+xml,${encodeURIComponent(icon(k, S.iconColor))}"></label>`).join('')}</div><small>${native ? t('Ikona zmieni się od razu.') : t('Wybraną ikonę zobaczysz po dodaniu strony do ekranu początkowego. Jeśli już tam jest, usuń ją i dodaj ponownie.')}</small></fieldset>`;
    return `<fieldset class="opt"><span>${t(o.n)}${o.k === 'limit' ? ` (${U.v})` : ''}${d}</span><div class="seg">${o.o.map(([x, n], i) => `<label><input type="radio" name="s-${o.k}" data-k="${o.k}" data-n="${i}" aria-label="${t(o.n)}: ${t(n)}" ${x === v ? 'checked' : ''}><span>${t(n)}</span></label>`).join('')}</div></fieldset>`;
  };
  $('set').innerHTML = `<h1>${t('Ustawienia')}</h1><div id="acc"></div><div class="groups">${FORM.map(([h, a], i) => `<details data-g="${i}" ${openSet.has(String(i)) ? 'open' : ''}><summary>${t(h)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></summary>${a.map(row).join('')}</details>`).join('')}</div>
    <h2>${t('Dane')}</h2><p class="mut" id="used">${t('Wszystko jest zapisane tylko w tym telefonie.')}</p><div class="row"><button data-a="regs">${t('Rejony')}</button>${pals.on ? `<button data-a="pals">${t('Znajomi')}</button>` : ''}<button data-a="save">${t('Zapisz kopię')}</button><button data-a="load">${t('Wczytaj kopię')}</button></div><div class="row"><button data-a="reset">${t('Domyślne ustawienia')}</button><button data-a="wipe" class="bad">${t('Usuń wszystko')}</button></div>`;
  accCard(); $('set').querySelectorAll('details').forEach(x => x.ontoggle = () => openSet[x.open ? 'add' : 'delete'](x.dataset.g));
  navigator.storage?.estimate?.().then(e => { if ($('used') && e.usage) $('used').textContent = t('Wszystko jest zapisane tylko w tym telefonie. Zajęte miejsce: {0} MB.', num(e.usage / 1e6)); }).catch(() => {});
}
$('set').onchange = e => { const k = e.target.dataset.k; if (!k) return; if (e.target.dataset.own || e.target.dataset.v) { setOpt(k, e.target.dataset.v ?? e.target.value); buzz(); const y = $('set').scrollTop; drawSet(); $('set').scrollTop = y; return; } const o = FORM.flatMap(f => f[1]).find(o => o.k === k); setOpt(k, o.t === 'sw' ? e.target.checked : o.t === 'tel' ? e.target.value.replace(/[^\d+ ]/g, '').trim() : o.o[+e.target.dataset.n][0]); buzz(); if (k === 'unit' || k === 'lang') { const y = $('set').scrollTop; drawSet(); $('set').scrollTop = y; } };
$('set').onclick = e => ({
  regs: openRegs, save: backup, load: () => $('backFile').click(), reset: () => { reset(); drawSet(); toast('Przywrócono ustawienia domyślne.'); },
  login: () => askLogin(), acc: account, pals: openPals,
  wipe: () => rec ? toast('Najpierw zakończ nagrywanie.') : dialog(`<h1>${t('Usunąć wszystko?')}</h1><p>${t('Znikną wszystkie dni, pobrane rejony i znajomi. Tego nie da się cofnąć.')}</p><div class="row"><button data-a="n">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { y: async () => { await cloud.logout(); cloud.fresh(); together.wipe(); await store.wipe(); goals.wipe(); await pals.wipe(); drawPals(); drawMarks(); view = null; await use('arlberg'); toast('Usunięto wszystkie dane.'); needLogin(); } }),
})[e.target.closest('[data-a]')?.dataset.a]?.();
async function backup() {
  const out = []; for (const d of await store.days()) if (!d.open) out.push({ ...photos.bare(d), pts: (await store.points(d.id)).map(p => [p.t, p.lat, p.lon, p.acc, p.spd, p.alt]) });
  if (!out.length) return toast('Nie ma jeszcze żadnych dni do zapisania.'); const now = new Date(); const { ice, ...opts } = allOpts();
  send(new File([JSON.stringify({ arlberg: 'kopia', days: out, opts, goals: goals.list() })], `narty-kopia-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`, { type: 'application/json' }));
}
$('backFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    let o; try { o = JSON.parse(await f.text()); } catch { o = null; } if (o?.arlberg !== 'kopia' || !Array.isArray(o.days)) throw new Error('To nie jest kopia zapasowa z tej aplikacji.');
    const have = new Set((await store.days()).map(d => d.id)), bin = new Set((await store.trash()).map(d => d.id)); let n = 0;
    for (const { pts, ...d } of o.days) { if (typeof d.id !== 'string' || have.has(d.id) || !Array.isArray(pts) || !Number.isFinite(d.start) || !d.stats) continue; if (bin.has(d.id)) { cloud.unforget(d.id); await store.restore(d.id); n++; continue; } const ok = pts.filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2])).map(([t, lat, lon, acc, spd, alt]) => ({ t, lat, lon, acc, spd, alt })); if (ok.length < 2) continue; await store.addPoints(d.id, ok); await store.saveDay({ ...d, open: false, stats: anal(ok, await envFor(d), d).stats, got: null }); n++; }
    goals.load(o.goals); toast(n ? t('Wczytane dni: {0}', n) : 'Wszystkie dni z tej kopii już tu są.');
  } catch (err) { oops('Nie udało się wczytać', err); }
};

// --- okno rejonów
let found = [];
async function openRegs() { if (!$('regs').open) $('regs').showModal(); $('rq').value = ''; await drawRegs(); }
async function drawRegs() {
  const q = $('rq').value.trim(), mine = await reg.list(), pos = here ?? null; let more = ''; found = [];
  try { found = (await reg.search(q, pos)).filter(a => !mine.some(m => m.name === a.name && Math.abs(m.box[0] - a.box[0]) < .1)); more = found.map((a, i) => `<li><button data-g="${i}"><b>${esc(a.name)}</b><small>${esc(land(a.cc))}, ${num(a.n[0])} ${plu(a.n[0], 'trasa')}, ${a.n[1]} ${plu(a.n[1], 'wyciąg')}</small></button><button class="x" data-g="${i}">${t('Pobierz')}</button></li>`).join('') || `<li class="mut" style="padding:12px 0">${t('Nie znalazłem takiego ośrodka. Spróbuj nazwy najbliższej miejscowości.')}</li>`; }
  catch { more = `<li class="mut" style="padding:12px 0">${t('Do pobrania nowego rejonu potrzebny jest internet.')}</li>`; }
  if ($('rq').value.trim() !== q) return;
  $('rlist').innerHTML = `${q ? '' : `<h2>${t('W telefonie')}</h2><ul>${mine.map(r => `<li ${r.id === env?.id ? 'aria-current="true"' : ''}><button data-o="${esc(r.id)}"><b data-open="${t('otwarty')}">${esc(r.name)}</b><small>${r.builtin ? t('wbudowany') : `${num((r.size ?? 0) / 1e6, 1)} MB`}</small></button>${r.builtin ? '' : `<button class="x" data-s="${esc(r.id)}">${t('Wyślij')}</button><button class="x bad" data-d="${esc(r.id)}">${t('Usuń')}</button>`}</li>`).join('')}</ul>`}
    <h2>${q ? t('Znalezione') : pos ? t('Najbliżej Ciebie') : t('Największe na świecie')}</h2><ul>${more}</ul>${q ? '' : `<div class="row" style="margin-top:12px"><button data-f="1">${t('Wczytaj mapę z pliku')}</button></div>`}`;
}
const land = c => { try { return c ? new Intl.DisplayNames([locale()], { type: 'region' }).of(c) : ''; } catch { return c; } };
let rt; $('rq').oninput = () => { clearTimeout(rt); rt = setTimeout(drawRegs, 180); };
$('regs').onclick = async e => {
  const b = e.target.closest('button')?.dataset; if (!b) return; if (b.a === 'close') return $('regs').close(); if (b.f) return $('mapFile').click();
  if (b.o) { $('regs').close(); closePlay(); view = null; await use(b.o); show('ride'); M.home(); }
  if (b.g) { const a = found[+b.g]; dialog(`<h1>${esc(a.name)}</h1><p>${num(a.n[0])} ${plu(a.n[0], 'trasa')}, ${a.n[1]} ${plu(a.n[1], 'wyciąg')}. ${t('Pobranie zużyje ok. {0} MB, najlepiej przez Wi-Fi. Potem mapa działa bez internetu.', num(reg.estimate(a.box)))}</p><button class="big" data-a="y">${t('Pobierz')}</button><div class="row"><button data-a="n">${t('Anuluj')}</button></div>`, { y: () => get(a) }); }
  if (b.s) reg.exportFile(b.s).then(send).catch(() => toast('Nie udało się przygotować pliku.'));
  if (b.d) { if (rec?.day.region === b.d) return toast('Ten rejon jest teraz nagrywany.'); const r = (await reg.list()).find(r => r.id === b.d); dialog(`<h1>${t('Usunąć {0}?', esc(r.name))}</h1><p>${t('Nagrane dni zostaną. Mapę można pobrać ponownie.')}</p><div class="row"><button data-a="n">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { y: async () => { if (env?.id === b.d) { view = null; await use('arlberg'); show('ride'); } await reg.remove(b.d); drawRegs(); } }); }
};
let busy = false;
async function job(title, fn) {
  if (busy) { toast('Jedna mapa już się pobiera.'); return null; } busy = true; $('regs').close(); dialog(`<h1>${esc(title)}</h1><p id="gT">${t('Szukam tras i wyciągów…')}</p><div class="bar"><i id="gB" style="width:2%"></i></div>`); const keep = e => e.preventDefault(); $('msg').addEventListener('cancel', keep);
  try { const id = await fn(f => { if ($('gB')) { $('gB').style.width = `${Math.max(2, f * 100)}%`; $('gT').textContent = t('Pobieram góry: {0}%', Math.round(f * 100)); } }); $('msg').close(); if (rec) { rec.placed = false; } else { closePlay(); view = null; await use(id); show('ride'); M.home(); } toast('Mapa jest w telefonie i działa bez internetu.'); return id; }
  catch (e) { oops(e.message.startsWith('To nie') || e.message.startsWith('W tym') ? 'Nie udało się wczytać' : 'Nie udało się pobrać mapy', e.message.startsWith('Failed') || e.message === 'mapa' ? new Error('Sprawdź internet i spróbuj ponownie.') : e); return null; } finally { busy = false; $('msg').removeEventListener('cancel', keep); }
}
const get = a => job(a.name, tick => reg.download(a, tick));
$('mapFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) job(t('Wczytuję mapę'), async tick => { let o; try { o = JSON.parse(await f.text()); } catch { throw new Error('To nie jest plik z mapą rejonu.'); } return reg.importFile(o, f.name.replace(/\.\w+$/, ''), tick); }); };
$('bReg').onclick = openRegs;

// --- karta ośrodka
async function openInfo() {
  if (!env) return; const w = $('inf'), e = env, head = `<header><button data-a="close" aria-label="${t('Zamknij')}"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button><h1>${esc(e.name)}</h1><button data-a="regs">${t('Zmień')}</button></header>`; if (!w.open) w.showModal();
  const kms = {}; for (const l of e.pistes) kms[l.c] = (kms[l.c] ?? 0) + l.len; const sum = ['green', 'blue', 'red', 'black', 'route'].reduce((n, c) => n + (kms[c] ?? 0), 0) || 1, tops = e.geo.lifts.features.map(f => f.properties), hi = Math.max(0, ...tops.map(p => p.top ?? 0)), lo = Math.min(9999, ...tops.map(p => p.bot ?? 9999));
  const base = d => `${head}<div class="ib">${stats([t('trasy'), ...km(sum).split(' ')], [t('wyciągi'), e.lifts.length], [t('najwyżej'), alt(hi), U.h], [t('najniżej'), alt(lo), U.h])}<div class="mix" role="img" aria-label="${t('Trasy według koloru')}">${['green', 'blue', 'red', 'black', 'route'].map(c => kms[c] ? `<i class="${c}" style="flex:${(kms[c] / sum).toFixed(3)}"></i>` : '').join('')}</div><p class="mixk">${['green', 'blue', 'red', 'black', 'route'].map(c => kms[c] > 50 ? `<span><i class="${c}"></i>${km(kms[c])}</span>` : '').join('')}</p>
    <h2>${t('Mapka ośrodka')}</h2><div class="card">${own ? `<button class="mapimg" data-a="own"><img src="${own}" alt="${t('Twoje zdjęcie mapki')}"></button>` : ''}${d === null ? `<p>${t('Do otwarcia mapki potrzebny jest internet.')}</p>` : ''}<div class="row"><button class="tint" data-u="${esc(d?.map ?? resort.search(e, land(e.cc)))}">${d?.map ? t('Otwórz mapkę') : t('Szukaj mapki w sieci')}</button>${d?.site ? `<button data-u="${esc(d.site)}">${t('Strona ośrodka')}</button>` : ''}</div><div class="links"><button data-a="pick">${own ? t('Zmień zdjęcie mapki') : t('Dodaj własne zdjęcie mapki')}</button></div><p class="mut fine">${d?.map ? t('Mapki otwierają się w archiwum Skimap.org. Zdjęcie mapki z telefonu działa też bez internetu.') : t('Zdjęcie mapki z telefonu działa też bez internetu.')}</p></div>
    ${d ? `<h2>${t('Profil góry')}</h2><div class="card"><p>${resort.lead(d)}</p>${d.pitch ? resort.profile(d, land(e.cc)) : ''}${d.pitch ? resort.steep(d) : ''}</div>` : ''}<div id="iSnow"></div><button class="big calm" data-a="sun">${t('Słońce i cień na mapie')}</button><p class="mut fine">${t('Stromizna liczona z modelu terenu wzdłuż tras, na odcinkach ok. 60 m. Krótkie ścianki mogą być bardziej strome.')}</p></div>`;
  const b = await resort.own(e); URL.revokeObjectURL(own); own = b ? URL.createObjectURL(b) : null; w.innerHTML = `${head}<p class="mut">${t('Liczę…')}</p>`; const d = await resort.info(e).catch(() => null); if (!w.open || env !== e) return; w.innerHTML = base(d);
  const css = getComputedStyle(root), ink = { blue: look().p.blue, red: look().p.red, black: root.dataset.theme === 'dark' ? '#b9c4cd' : '#1c1f24' }; w.querySelectorAll('[data-sw]').forEach(c => resort.swarm(c, d.by[c.dataset.sw].all, d.by[c.dataset.sw].v, ink[['blue', 'red', 'black'][c.dataset.sw]], { paper: css.getPropertyValue('--paper') }));
  resort.snow(e).then(h => { if ($('iSnow') && env === e) $('iSnow').innerHTML = h; }).catch(() => {});
}
let own = null;
$('inf').onclick = e => { const b = e.target.closest('button')?.dataset; if (!b) return; if (b.u) return void window.open(b.u, '_blank', 'noopener'); ({ close: () => $('inf').close(), regs: () => { $('inf').close(); openRegs(); }, pick: () => $('mapPic').click(), sun: () => { $('inf').close(); openSun(); }, own: showOwn })[b.a]?.(); };
$('mapPic').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { await resort.setOwn(env, f); toast('Mapka zapisana w telefonie.'); openInfo(); } catch { toast('Nie udało się wczytać zdjęcia.'); } };
function showOwn() { const w = $('big'); w.innerHTML = `<div class="zoom"><img src="${own}" alt="${t('Twoje zdjęcie mapki')}" draggable="false"></div><button aria-label="${t('Zamknij')}"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>`; w.showModal(); resort.zoomer(w.firstChild, w.querySelector('img')); w.lastChild.onclick = () => w.close(); }

// --- słońce i cień
let sunny = null; function openSun() {
  if (!env) return; if (tab !== 'ride') show('ride'); closeTrack(); if (G.card) G.close(); const e = env, day = new Date(); day.setHours(0, 0, 0, 0); let a = null, z = null; for (let k = 0; k < 144; k++) { const x = +day + k * 6e5; if (shade.at(e, x).alt > 1) { a ??= k; z = k; } } if (a == null) return toast('Dziś słońce tu nie wschodzi.');
  const now = Math.round((Date.now() - day) / 6e5); sunny = { e, day: +day, k: Math.max(a, Math.min(z, now)), run: null }; const el = $('shd'); $('sheet').classList.add('play'); root.toggleAttribute('data-card', true); Pn.unmini(); $('ride').hidden = true; el.hidden = false; shown(false); speedo();
  el.innerHTML = `<header><div><b>${t('Słońce i cień')}</b><small>${esc(e.name)}, ${t('dziś')}</small></div><button data-s="x" aria-label="${t('Zamknij')}"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><div class="now"><b id="shT"></b><p id="shP"></p></div><div class="shs"><button data-s="play" aria-label="${t('Odtwarzaj')}"><svg viewBox="0 0 24 24"><path class="f" d="M7 4.5v15l12.500-7.500z"/></svg></button><input type="range" id="shR" min="${a}" max="${z}" value="${sunny.k}" aria-label="${t('Godzina')}"></div><h3>${t('Najwięcej słońca')}</h3><ul id="shL"></ul><p class="mut fine">${t('Cień gór policzony z terenu. Nie uwzględnia chmur ani drzew.')}</p>`.replace('12.500-7.500', '12.5-7.5');
  $('shR').oninput = x => { stopSun(); paintSun(+x.target.value); }; paintSun(sunny.k); M.home();
}
function paintSun(k) { const { e, day } = sunny; sunny.k = k; const x = day + k * 6e5, p = shade.at(e, x), m = shade.shadow(e.grid, p.az, p.alt), q = shade.lit(e, m); M.shade(shade.image(e.grid, m), shade.corners(e.grid)); $('shT').textContent = hm(x); $('shR').value = k; $('shP').textContent = t('{0}% tras w słońcu', num(q.part * 100)); $('shL').innerHTML = q.best.filter(o => o.s / o.a > .5).slice(0, 4).map(o => `<li>${badge(o)}<small>${num(o.s / o.a * 100)}%</small></li>`).join('') || `<li class="mut">${t('O tej porze trasy są głównie w cieniu.')}</li>`; }
function stopSun() { if (sunny?.run) { clearInterval(sunny.run); sunny.run = null; } }
function closeSun() { if (!sunny) return; stopSun(); sunny = null; M.shade(null); $('shd').hidden = true; $('shd').innerHTML = ''; $('sheet').classList.remove('play'); root.toggleAttribute('data-card', false); $('ride').hidden = tab !== 'ride'; speedo(); }
$('shd').onclick = e => { const a = e.target.closest('[data-s]')?.dataset.s; if (a === 'x') closeSun(); if (a === 'play') { if (sunny.run) return stopSun(); const r = $('shR'); if (sunny.k >= +r.max) sunny.k = +r.min; sunny.run = setInterval(() => { if (sunny.k >= +r.max) return stopSun(); paintSun(sunny.k + 1); }, 260); } };

// --- mapa świata
let W = null; async function histWorld(d) {
  const el = $('hBody'); el.innerHTML = `<p class="mut">${t('Liczę…')}</p>`; await loaded; const sp = await visited(d); if (tab !== 'hist' || hTab !== 'world' || !$('hBody')) return; const cc = [...new Set(sp.map(x => x.cc).filter(Boolean))];
  $('hBody').innerHTML = `${stats([t('ośrodki'), sp.length], [t('kraje'), cc.length], [t('na świecie'), num(4680)])}<button class="big" data-w="1">${t('Otwórz mapę świata')}</button>${sp.length ? `<ul class="days">${sp.map((x, i) => `<li><button data-w="${i}"><b>${badges.flag(x.cc)} ${esc(x.name)}</b><span class="mut">${esc(land(x.cc))}, ${x.days} ${plu(x.days, 'dzień')}, ${t('od')} ${esc(shortDate(x.first))}</span></button></li>`).join('')}</ul>` : `<p class="mut">${t('Ośrodek zaznaczy się po pierwszym zjeździe.')}</p>`}`;
}
async function visited(d) { d = await fillSpots(d.filter(down)); const m = new Map(); for (const x of [...d].reverse()) for (const q of x.spots ?? []) { const k = badges.keyOf(q), o = m.get(k) ?? m.set(k, { ...q, first: x.start, set: new Set() }).get(k); o.set.add(new Date(x.start).toDateString()); } return [...m.values()].map(o => ({ ...o, days: o.set.size })).sort((a, b) => b.days - a.days); }
async function openWorld(pick) {
  const w = $('wm'); w.innerHTML = `<div id="wmap"></div><header><h1>${t('Mapa świata')}</h1><button data-a="x">${t('Gotowe')}</button></header><div id="wcard" hidden></div>`; w.showModal(); const [sp, idx, countries] = await Promise.all([visited(saved.length ? saved : await reload()), resort.all().catch(() => []), json('countries.geojson')]); if (!w.open) return;
  const pos = new Map(idx.map(x => [`${x[0]}|${x[1]}`, [(x[2] + x[4]) / 2, (x[3] + x[5]) / 2]])), a = []; for (const x of sp) { let c = pos.get(badges.keyOf(x)); if (!c) { const g = (await reg.list()).find(r => r.name === x.name); c = g && [(g.box[0] + g.box[2]) / 2, (g.box[1] + g.box[3]) / 2]; } if (c) a.push({ ...x, at: c }); }
  const card = x => { $('wcard').hidden = !x && a.length > 0; $('wcard').innerHTML = x ? `${badges.medal(x, x.days)}<div><b>${esc(x.name)}</b><span>${badges.flag(x.cc)} ${esc(land(x.cc))}, ${x.days} ${plu(x.days, 'dzień')}</span></div>` : a.length ? '' : `<p>${t('Ośrodek zaznaczy się po pierwszym zjeździe.')}</p>`; };
  W?.destroy(); W = worldMap($('wmap'), { visited: a, all: idx.map(x => [(x[2] + x[4]) / 2, (x[3] + x[5]) / 2]), countries, accent: getComputedStyle(root).getPropertyValue('--mt').trim(), onPick: card }); card(null); if (pick != null) { const x = a.find(q => badges.keyOf(q) === badges.keyOf(sp[pick])); if (x) setTimeout(() => { W?.go(x); card(x); }, 1900); }
}
$('wm').onclick = e => { if (e.target.closest('[data-a=x]')) $('wm').close(); }; $('wm').addEventListener('close', () => { W?.destroy(); W = null; $('wm').innerHTML = ''; });


// --- narzędzia mapy
$('b3d').onclick = () => { const on = !M.is3D; $('b3d').setAttribute('aria-pressed', on); M.set3D(on); };
$('bMe').onclick = () => { follow = true; if (tab !== 'ride') show('ride'); if (here) M.follow(here); else { watchOn(); toast('Szukam Twojej pozycji…'); } };
M.map.on('dragstart', () => follow = false);
M.tap((p, hits) => {
  if (P || sunny) return; if (G.tap(p)) { follow = false; return; } if (G.card || !env || !hits) return;
  const g = hits.length ? piste.pick(env, p, hits) : null; if (g) openTrack(g); else closeTrack();
});
// --- karta trasy: po wyszukaniu albo dotknięciu trasy na mapie
function pinOf(cls, p, html = '') { const n = document.createElement('div'); n.className = cls; n.innerHTML = html; const m = M.marker(n); m.setLngLat([p.lon, p.lat]).addTo(M.map); return m; }
function openTrack(g) {
  if (!g || !env || P) return; closeSun(); if (G.card) G.close(); const el = $('trk'), e = env, f = piste.facts(e, g), was = T ?? { follow, full: Pn.state === 'full' && !wide.matches }; was.pins?.forEach(m => m.remove()); T = { ...was, g, pins: [] }; follow = false; if (native) buzz();
  const mine = g.keys ? saved.filter(x => (x.region ?? 'arlberg') === e.id && x.got?.some(k => g.keys.has(k))) : [], n = new Set(mine.map(x => new Date(x.start).toDateString())).size;
  el.innerHTML = piste.card(e, g, { badge, now: Date.now(), been: n ? `${n} ${plu(n, 'dzień')}` : '', last: n ? t('Ostatnio: {0}', esc(shortDate(mine[0].start))) : '' });
  Pn.unmini(); if (Pn.state !== 'half') setUp(false); root.toggleAttribute('data-card', true); $('sheet').classList.add('play'); $(tab).hidden = true; el.hidden = false; el.scrollTop = 0; shown(leg); speedo(); enter(el, 0, 'mv2');
  M.focus(g.lines); M.grade(g.k === 'p' ? f.pts.map(p => [p.lon, p.lat, piste.band(p.g)]) : null);
  if (g.k === 'p') { const m = f.pts[f.at]; if (f.max > .05) T.pins.push(pinOf('steep', m, `<b>${piste.dg(f.max)}</b>`)); let dot = null; piste.profile($('tkP'), f, p => { if (!dot) T?.pins.push(dot = pinOf('spot', p)); dot.setLngLat([p.lon, p.lat]); }); }
  requestAnimationFrame(() => { if (T?.g === g) M.fit(g.lines.flat()); });
}
function closeTrack() {
  if (!T) return; const was = T; T = null; was.pins.forEach(m => m.remove()); M.grade(null); M.focus(null); $('trk').hidden = true; $('trk').innerHTML = ''; $('sheet').classList.remove('play'); Pn.unmini(); root.toggleAttribute('data-card', false); $(tab).hidden = false; follow = was.follow; shown(leg); speedo(); if (was.full) setUp(true); else if (!wide.matches) M.map.easeTo({ padding: pad(), duration: 250 });
}
$('trk').onclick = e => {
  const o = e.target.closest('[data-o]')?.dataset.o, a = e.target.closest('[data-t]')?.dataset.t; if (o) return openTrack(trackOf(o)); if (a === 'x') return closeTrack();
  if (a === 'go') { const { g } = T, p = piste.facts(env, g).pts[0]; closeTrack(); if (G.on) G.stop(); if (tab !== 'ride') show('ride'); follow = false; G.open({ lon: p.lon, lat: p.lat }, piste.title(g), piste.brief(env, g)); }
};
$('bSos').onclick = () => {
  const n = reg.SOS(env?.cc), h = here ?? rec?.last, old = h && Math.round((Date.now() - h.t) / 60000);
  dialog(`<h1>${t('Pomoc na stoku')}</h1><div>${n ? `<a href="tel:${n[1]}">${t(n[0])} <span>${n[1]}</span></a>` : ''}${['US', 'CA', 'AU', 'NZ', 'JP', 'KR'].includes(env?.cc) ? '' : `<a href="tel:112">${t('Numer alarmowy')} <span>112</span></a>`}${S.ice ? `<a href="tel:${esc(S.ice.replace(/ /g, ''))}" style="background:var(--ink);color:var(--paper)">${t('Bliska osoba')} <span>${esc(S.ice)}</span></a>` : ''}</div>
    <p>${h ? `${t('Twoja pozycja')}${old > 1 ? ` (${t('sprzed {0} min', old)})` : ''}:<br><span class="sel">${h.lat.toFixed(5)}, ${h.lon.toFixed(5)}</span>` : t('Pozycja nieznana. Dotknij strzałki na mapie, żeby ją ustalić.')}</p><button class="big calm" data-a="x">${t('Zamknij')}</button>`);
};
$('bSearch').onclick = async () => { $('search').showModal(); $('q').value = ''; await loaded.catch(() => {}); find(); };
let hits = [];
function find() {
  if (!env) return; const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').toLowerCase(), q = norm($('q').value.trim()), B = piste.book(env);
  hits = [...B.lifts, ...B.runs].filter(x => (x.name || x.ref) && (!q || norm(x.name).includes(q) || norm(x.ref).startsWith(q))).sort((a, b) => (norm(b.ref) === q) - (norm(a.ref) === q) || (a.k > b.k ? 1 : a.k < b.k ? -1 : 0) || (parseInt(a.ref) || 999) - (parseInt(b.ref) || 999) || norm(a.name).localeCompare(norm(b.name))).slice(0, 60);
  $('found').innerHTML = hits.map((x, i) => `<li><button data-i="${i}">${x.k === 'l' ? `<span>${esc(x.name)}</span><span class="mut">${piste.hard(x)}</span>` : `${badge(x)}<span class="mut">${piste.hard(x)}, ${piste.dg(piste.facts(env, x).max)}</span>`}</button></li>`).join('') || `<li class="mut" style="padding:14px 0">${t('Nic nie znaleziono.')}</li>`;
}
$('q').oninput = find;
$('found').onclick = e => {
  const b = e.target.closest('[data-i]'); if (!b) return; const x = hits[b.dataset.i]; $('search').close(); if (P) { closePlay(); drawDay(false); } follow = false;
  if (!G.choosing) return openTrack(x); if (tab !== 'ride') show('ride'); M.focus(x.lines); const p = piste.facts(env, x).pts[0]; G.open({ lon: p.lon, lat: p.lat }, piste.title(x), piste.brief(env, x));
};

// --- konto i kopia w chmurze
const LOCAL = new Set(['region', 'ice', 'goal', 'backup', 'lang']); // język wybiera się osobno w każdym telefonie
const conf = { get: () => { const o = allOpts(); for (const k of LOCAL) delete o[k]; const s = pals.state(); return { opts: o, goals: goals.list(), name: s.name, pic: s.pic }; }, put: (o, first) => { if (!first) goals.wipe(); (o.goals ?? []).forEach(g => goals.add(g)); for (const k in o.opts ?? {}) if (k in DEF && !LOCAL.has(k) && typeof o.opts[k] === typeof DEF[k]) quietSet(k, o.opts[k]); if (o.name) pals.rename(o.name); if (typeof o.pic === 'string' && (o.pic === '' || isPic(o.pic)) && (o.pic || !first)) pals.setPic(o.pic); } };
let applying = false, ct = null; function quietSet(k, v) { applying = true; try { setOpt(k, v); } finally { applying = false; } }
const changed = () => { if (applying || !cloud.on || !cloud.user()) return; cloud.touch(); clearTimeout(ct); ct = setTimeout(() => sync(), 4000); };
onChange(k => { if (!LOCAL.has(k)) changed(); });
async function sync(loud) {
  if (!cloud.on || !cloud.user() || rec || (!S.backup && !loud)) return; try { const n = await cloud.sync(conf); if (n) { await reload(); if (tab === 'hist') drawHist(); if (tab === 'goals') drawGoals(); if (tab === 'ride' && !rec) drawRide(); } if (loud) toast(n ? t('Pobrane dni: {0}', n) : 'Kopia jest aktualna.'); }
  catch (e) { if (e.message === 'wygasło') { toast('Zaloguj się ponownie na konto.'); needLogin(); } else if (loud) toast('Nie udało się zapisać kopii. Spróbuj później.'); } if (tab === 'set') accCard();
}
const GG = '<svg viewBox="0 0 48 48" class="gg" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.9c-.6 3-2.3 5.5-4.8 7.2l7.7 6C44.4 38 47 32 47 24.6z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.5-.8-3-.8-4.6s.3-3.1.8-4.6l-8-6.2C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z"/></svg>';
function accCard() {
  const el = $('acc'); if (!el) return; const u = cloud.user();
  el.innerHTML = !cloud.on ? '' : u ? `<button class="acc" data-a="acc">${face(meCard(), 'lg')}<span><b>${esc(pals.state().name || u.email)}</b><small>${cloud.syncing() ? t('Zapisuję kopię…') : u.at ? t('Kopia z {0}', `${esc(shortDate(u.at))}, ${hm(u.at)}`) : esc(u.email)}</small></span></button>` : `<button class="acc" data-a="login"><i class="av lg" style="--c:var(--me)"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.500 3.600-7 8-7s8 2.500 8 7"/></svg></i><span><b>${t('Zaloguj się')}</b><small>${t('Twoje dni i cele na każdym telefonie.')}</small></span></button>`.replace(/(\.5)00/g, '$1');
}
// Konto jest obowiązkowe: bez zalogowania ekran powitalny wraca przy każdym uruchomieniu. Wyjątki: brak internetu i trwające nagranie.
const gateway = gate($('gate'), { name: { get: () => pals.state().name, set: n => { pals.rename(n); changed(); } }, done: () => welcome(), sos: () => $('bSos').onclick(), G: GG, speak: v => setOpt('lang', v) }), askLogin = () => gateway.open(false);
const needLogin = async () => { if ($('msg').open && $('msgBody').querySelector('[data-inv]')) await new Promise(ok => $('msg').addEventListener('close', () => setTimeout(ok, 1200), { once: true })); if (cloud.on && !cloud.user() && !rec) gateway.open(true); }; // najpierw zaproszenie, potem konto
async function welcome() {
  if (tab === 'set') accCard(); const go = () => { toast('Zalogowano.'); sync(true); }; if (!cloud.other() || !(await reload()).length) return go();
  dialog(`<h1>${t('Dodać dni z tego telefonu?')}</h1><p>${t('Na tym telefonie są dni zapisane przy innym koncie. Dodać je do konta {0}?', esc(cloud.user().email))}</p><button class="big" data-a="y">${t('Dodaj je')}</button><div class="row"><button data-a="n">${t('Wyloguj')}</button></div>`, { y: go, n: async () => { await cloud.logout(); accCard(); needLogin(); } });
}
function account() {
  const u = cloud.user(); if (!u) return askLogin();
  dialog(`<div class="who">${face(meCard(), 'xl')}<div><h1>${esc(pals.state().name || t('Twoje konto'))}</h1><p class="mut">${esc(u.email)}</p></div></div><label class="opt r"><span>${t('Kopia dni na koncie')}<small>${t('Wyłączona: dni zostają tylko w telefonie.')}</small></span><input class="sw" type="checkbox" role="switch" id="aBack" ${S.backup ? 'checked' : ''}></label><button class="big" data-a="s">${t('Zapisz kopię teraz')}</button>${pals.on ? `<div class="row"><button data-a="p">${t('Zmień imię i zdjęcie')}</button></div>` : ''}<div class="row"><button data-a="o">${t('Wyloguj')}</button><button data-a="d" class="bad">${t('Usuń konto')}</button></div><div class="links"><button data-a="x">${t('Zamknij')}</button></div>`,
    { s: () => sync(true), p: openPals, o: async () => { await cloud.logout(); accCard(); needLogin(); }, d: () => dialog(`<h1>${t('Usunąć konto?')}</h1><p>${t('Zniknie konto i kopia w chmurze. Dni w tym telefonie zostaną.')}</p><div class="row"><button data-a="x">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { y: async () => { try { await cloud.erase(); accCard(); toast('Konto usunięte.'); needLogin(); } catch (e) { toast(e.message.startsWith('kopia') ? 'Nie udało się usunąć konta. Spróbuj później.' : e.message); } } }) });
  $('aBack').onchange = e => { setOpt('backup', e.target.checked); if (e.target.checked) sync(); };
}
addEventListener('online', () => sync());

// --- znajomi
const HUE = ['#1583d8', '#c2410c', '#7c3aed', '#0f766e', '#be185d', '#4d7c0f', '#b45309', '#4338ca'], hue = f => HUE[[...f.pub].reduce((s, c) => s + c.charCodeAt(0), 0) % 8];
const ago = ms => ms < 90000 ? t('teraz') : ms < 36e5 ? t('{0} min temu', Math.round(ms / 60000)) : t('{0} h temu', Math.round(ms / 36e5));
const dist = (a, b) => { const k = Math.PI / 180; return Math.hypot((a.lon - b.lon) * Math.cos(a.lat * k), a.lat - b.lat) * 111195; };
const today = u => new Date(u).toDateString() === new Date().toDateString(), brief = s => `${s.runs} ${runs(s.runs)}, ${alt(s.drop)} ${U.h} ${t('w dół')}`;
const about = f => { const q = pals.last.get(f.id); const x = pals.stats.get(f.id); if (!q) return x?.s && today(x.u) ? t('Dziś: {0}', brief(x.s)) : t('Teraz nie udostępnia pozycji'); const old = Date.now() - q.t, me = rec?.last ?? here; return [ago(old), old < 90000 ? `${kmh(q.spd)} ${U.v}` : '', q.alt == null ? '' : `${alt(q.alt)} ${U.h}`, me ? t('{0} od Ciebie', km(dist(me, q))) : ''].filter(Boolean).join(', '); };
// Na iPhonie pozycję wysyła część natywna, także przy zablokowanym ekranie.
const beam = () => { tally(); if (native) native('live', pals.nativeConfig()).catch(() => {}); };
const dim = () => { (native ? native('live', { url: '' }).catch(() => {}) : Promise.resolve()).then(tally).then(() => pals.end()); };
// Statystyki dla znajomych: ostatni dzień i sezon (od 1 lipca).
const season = () => { const d = new Date(); return +new Date(d.getFullYear() - (d.getMonth() < 6), 6, 1); };
const sum = a => a.reduce((o, s) => ({ days: o.days + 1, runs: o.runs + s.runs, drop: o.drop + s.drop, dist: o.dist + s.dist, max: Math.max(o.max, s.max) }), { days: 0, runs: 0, drop: 0, dist: 0, max: 0 });
let mine = null; async function tally() {
  if (!pals.on) return; const now = rec && down(rec.day) ? rec.res?.stats : null, d = (await store.days().catch(() => [])).filter(x => !x.open && !x.demo && x.stats && down(x)), from = season(), s = now ?? d[0]?.stats, u = now ? Date.now() : d[0]?.end ?? d[0]?.start;
  mine = { s: s ?? null, u, z: sum([...d.filter(x => x.start >= from).map(x => x.stats), ...(now ? [now] : [])]) }; pals.setExtra(pals.pack(mine.s, u, mine.z)); if (native) native('liveStats', { x: pals.getExtra() }).catch(() => {});
}
const face = (f, cls = '') => f.pic ? `<img class="av ${cls}" src="${f.pic}" alt="">` : `<i class="av ${cls}" style="--c:${f.pub ? hue(f) : 'var(--me)'}">${esc([...(f.name || '?')][0]?.toUpperCase() ?? '?')}</i>`, meCard = () => { const s = pals.state(); return { name: s.name || t('Ty'), pic: s.pic }; };
const marks = new Map();
function drawMarks() {
  const show = pals.on && !P && tab !== 'day' ? pals.state().friends.filter(f => pals.last.has(f.id)) : [], keep = new Set(show.map(f => f.id));
  for (const [id, m] of marks) if (!keep.has(id)) { m.remove(); marks.delete(id); }
  for (const f of show) {
    let m = marks.get(f.id); const q = pals.last.get(f.id), old = Date.now() - q.t;
    if (!m) { const n = document.createElement('button'); n.className = 'pal'; n.onclick = e => { e.stopPropagation(); peek(f.id); }; m = M.marker(n); marks.set(f.id, m); m.setLngLat([q.lon, q.lat]).addTo(M.map); }
    const n = m.getElement(); n.style.setProperty('--c', hue(f)); n.classList.toggle('old', old > 3e5); n.innerHTML = `${face(f)}<span>${esc(f.name)}<small>${old < 90000 ? `${kmh(q.spd)} ${U.v}` : ago(old)}</small></span>`; m.setLngLat([q.lon, q.lat]);
  }
}
function peek(id) { const f = pals.state().friends.find(f => f.id === id), q = pals.last.get(id); if (!f || !q) return; person(id); }
async function person(id) {
  if (!mine) await tally();
  const f = pals.state().friends.find(f => f.id === id), x = pals.stats.get(id), q = pals.last.get(id); if (!f) return;
  const A = pspan => pspan === 'day' ? mine?.s && today(mine.u) ? mine.s : null : mine?.z?.days ? mine.z : null, B = pspan => pspan === 'day' ? x?.s && today(x.u) ? x.s : null : x?.z?.days ? x.z : null, sp = B(vsSpan) ? vsSpan : B('season') ? 'season' : 'day', a = A(sp), b = B(sp);
  dialog(`<div class="who">${face(f, 'xl')}<div><h1>${esc(f.name)}</h1><p class="mut">${q ? about(f) : x?.s ? `${t('Ostatni dzień: {0}', esc(shortDate(x.u)))}` : t('Teraz nie udostępnia pozycji')}</p></div></div>
    ${x ? `${tabs('vsS', sp, [['day', 'Dziś'], ['season', 'Sezon']])}${b ? duel(a, b, ['drop', 'dist', 'runs', 'max', ...(sp === 'season' ? ['days'] : [])], [face(meCard()), face(f)], [t('Ty'), f.name]) : `<p class="mut">${t('Ta osoba jeszcze dziś nie jeździła.')}</p>`}` : `<p>${t('Brak statystyk. Pojawią się, gdy ta osoba zacznie jeździć i je udostępni.')}</p>`}
    ${q ? `<button class="big" data-a="g">${t('Prowadź do tej osoby')}</button><div class="row"><button data-a="m">${t('Pokaż na mapie')}</button><button data-a="x">${t('Zamknij')}</button></div>` : `<div class="row"><button data-a="x">${t('Zamknij')}</button></div>`}`, { m: () => goto(q), g: () => { goto(q); G.open(q, f.name); } });
  $('msgBody').onchange = e => { if (e.target.name === 'vsS') { vsSpan = e.target.value; person(id, true); } };
}
let vsSpan = 'day';
function goto(q) { show('ride'); setUp(false); follow = false; M.fit([[q.lon - .004, q.lat - .003], [q.lon + .004, q.lat + .003]]); drawMarks(); }
// Ranking: podium i lista z paskami do lidera. Domyślnie liczą się metry w dół, nie prędkość.
let span = 'day', rk = 'drop'; function drawRank() {
  const el = $('pRank'); if (!el) return; const pick = (x, u) => x && (span === 'day' ? x.s && today(x.u) ? x.s : null : x.z?.days ? x.z : null);
  const a = [{ ...meCard(), me: true, s: pick(mine) }, ...pals.state().friends.map(f => ({ ...f, s: pick(pals.stats.get(f.id)) }))].filter(x => x.s).sort((a, b) => b.s[rk] - a.s[rk]), top = a[0]?.s[rk] || 1, place = x => a.findIndex(y => sfmt(rk, y.s[rk]) === sfmt(rk, x.s[rk])) + 1;
  const pod = a.length > 1 ? [a[1], a[0], ...(a[2] ? [a[2]] : [])].map((x, i) => x ? `<button class="p${[2, 1, 3][i]} ${x.me ? 'me' : ''}" ${x.me ? 'disabled' : `data-f="${x.id}"`}>${face(x, 'lg')}<b>${x.me ? t('Ty') : esc(x.name)}</b><span>${sfmt(rk, x.s[rk])}</span><i class="st">${place(x)}</i></button>` : '<span></span>').join('') : '';
  el.innerHTML = `<h2>${t('Ranking')}</h2>${tabs('span', span, [['day', 'Dziś'], ['season', 'Sezon']])}<div class="chips">${[['drop', 'Metry w dół'], ['dist', 'Dystans'], ['runs', 'Zjazdy'], ['max', 'Prędkość maks.']].map(([k, n]) => `<label><input type="radio" name="rk" value="${k}" ${rk === k ? 'checked' : ''}><span>${t(n)}</span></label>`).join('')}</div>
    ${a.length ? `${pod ? `<div class="pod ${a.length === 2 ? 'two' : ''}">${pod}</div>` : ''}<ol class="rank">${a.slice(pod ? 3 : 0).map(x => `<li class="${x.me ? 'me' : ''}"><em>${place(x)}</em>${face(x)}<div><span><b>${x.me ? t('Ty') : esc(x.name)}</b><b>${sfmt(rk, x.s[rk])}</b></span><div class="bar"><i style="width:${Math.max(3, x.s[rk] / top * 100).toFixed(0)}%"></i></div></div></li>`).join('')}</ol>` : `<p class="mut">${span === 'day' ? t('Dziś nikt jeszcze nie jeździł.') : t('Brak dni w tym sezonie.')}</p>`}`;
}
let boxed = 0; async function syncPals(box) {
  const s = pals.state(); if (!pals.on || document.hidden || (!s.friends.length && !s.me)) return; box ||= Date.now() - boxed > 60000; if (box) boxed = Date.now();
  const names = await pals.sync(box).catch(() => []); if (names.length) toast(t('Nowy znajomy: {0}', names.join(', '))); for (const f of pals.state().friends) { const q = pals.last.get(f.id), me = rec && !rec.paused ? rec.last ?? here : null; together.seen(f, q, me, me && q ? dist(me, q) : 1e9); together.score(f, pals.stats.get(f.id)); }
  drawMarks(); if (tab === 'pals') { drawList(); drawRank(); }
}
setInterval(() => { if (!S.saver || Date.now() - boxed > 60000) syncPals(); }, pals.EVERY); document.addEventListener('visibilitychange', () => { if (!document.hidden) syncPals(true); });
async function openPals() { Pn.open(); show('pals'); }
function drawPals() {
  const s = pals.state();
  const me = `<div class="me-row"><label class="pic">${face(meCard(), 'xl')}<span class="cam"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4Z"/><circle cx="12" cy="13" r="3.4"/></svg></span><input type="file" accept="image/*" id="pPic" aria-label="${t('Zdjęcie profilowe')}"></label><label><small>${t('Tak zobaczą Cię znajomi.')}</small><input id="pName" maxlength="24" autocomplete="given-name" placeholder="${t('Twoje imię')}" aria-label="${t('Twoje imię')}" value="${esc(s.name)}">${s.pic ? `<button class="tiny" data-a="nopic">${t('Usuń zdjęcie')}</button>` : ''}</label></div>
    <label class="opt r"><span>${t('Pokazuj mnie znajomym')}<small>${t('Tylko podczas nagrywania. Widzi to każdy, kto ma Twój link.')}</small></span><input class="sw" type="checkbox" role="switch" id="pLive" ${s.live ? 'checked' : ''}></label>
    <label class="opt r"><span>${t('Pokazuj też moje statystyki')}<small>${t('Dzień i sezon. Zostają widoczne po zakończeniu jazdy, pozycja znika.')}</small></span><input class="sw" type="checkbox" role="switch" id="pShare" ${s.stats ? 'checked' : ''} ${s.live ? '' : 'disabled'}></label>`;
  $('pals').innerHTML = `<h1>${t('Znajomi')}</h1><div id="pRank"></div><h2>${t('Ekipa')}</h2><ul id="pFriends"></ul><button class="big" data-a="invite">${t('Zaproś znajomego')}</button>${native ? `<div class="row"><button data-a="scan">${t('Skanuj kod znajomego')}</button></div>` : ''}<form id="pForm"><input id="pLink" placeholder="${t('Wklej link od znajomego')}" aria-label="${t('Wklej link od znajomego')}" autocomplete="off" autocapitalize="off"><button>${t('Dodaj')}</button></form>
    <details class="mine" ${s.name && s.live && !drawPals.open ? '' : 'open'}><summary>${t('Mój profil')}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></summary>${me}</details><p class="mut fine">${t('Pozycje są szyfrowane w telefonie, więc serwer nie wie, gdzie jesteście. Bez zasięgu zobaczysz ostatnie znane miejsce.')}</p>`; drawList(); drawRank();
}
function drawList() {
  const s = pals.state(), el = $('pFriends'); if (!el) return;
  el.innerHTML = (pals.offline() ? `<li class="mut">${t('Brak internetu, pozycje mogą być nieaktualne.')}</li>` : '') + (s.friends.map(f => `<li><button data-f="${f.id}">${face(f)}<span><b>${esc(f.name)}</b><small>${about(f)}</small></span></button><button class="x bad" data-d="${f.id}">${t('Usuń')}</button></li>`).join('') || `<li class="mut">${t('Nie masz jeszcze znajomych. Wyślij im swój link.')}</li>`);
}
async function setFace(p) { await pals.setPic(p); changed(); const n = $('pName')?.value; await tally(); if (!(rec && !rec.paused)) pals.end(); else if (!native && rec.last) pals.send(rec.last, true); drawPals(); if (n) $('pName').value = n; }
const named = () => { pals.rename($('pName').value); if (pals.state().name) return true; toast('Najpierw wpisz swoje imię.'); const dt = $('pName').closest('details'); if (dt) dt.open = true; $('pName').focus(); return false; };
$('pals').addEventListener('change', async e => {
  if (e.target.id === 'pPic') { const f = e.target.files[0]; if (f) try { await setFace(await crop(f)); } catch { toast('Nie udało się wczytać zdjęcia.'); } return; }
  if (e.target.id === 'pName') { pals.rename(e.target.value); changed(); if (rec && !rec.paused) beam(); }
  if (e.target.name === 'span') { span = e.target.value; drawRank(); } if (e.target.name === 'rk') { rk = e.target.value; drawRank(); }
  if (e.target.id === 'pShare') { const v = e.target.checked; await tally(); await pals.setStats(v, rec && !rec.paused); await tally(); if (rec && !rec.paused && !native && rec.last) pals.send(rec.last, true); }
  if (e.target.id === 'pLive') { const v = e.target.checked; if (v && !named()) { e.target.checked = false; return; } if (v) await pals.me(); if (!v && native) await native('live', { url: '' }).catch(() => {}); await pals.live(v); $('pShare').disabled = !v; if (v && !(rec && !rec.paused)) { await tally(); pals.end(); } if (v && rec && !rec.paused) { beam(); if (!native && rec.last) pals.send(rec.last, true); } if (tab === 'ride') drawRide(); }
});
const BASE = () => native ? 'https://hubertszumera-lang.github.io/arlberg/' : location.origin + location.pathname;
$('pals').addEventListener('submit', e => { e.preventDefault(); const f = pals.parse($('pLink').value); if (!f) return toast('To nie jest link od znajomego.'); if (named()) join(f); });
$('pals').addEventListener('click', async e => {
  const b = e.target.closest('button')?.dataset; if (!b) return; 
  if (b.a === 'nopic') { e.preventDefault(); return setFace(''); }
  if (b.a === 'invite' && named()) invite(await pals.link(BASE()));
  if (b.a === 'scan') scan();
  if (b.f) person(b.f);
  if (b.d) { const f = pals.state().friends.find(f => f.id === b.d); if (f) dialog(`<h1>${t('Usunąć {0}?', esc(f.name))}</h1><p>${t('Ta osoba przestanie widzieć Twoją pozycję, a Twój stary link przestanie działać.')}</p><div class="row"><button data-a="n">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { y: async () => { if (native) await native('live', { url: '' }).catch(() => {}); await pals.remove(b.d); if (rec && !rec.paused) beam(); else { await tally(); pals.end(); } drawMarks(); drawList(); } }); }
});
// Zaproszenie: kod QR na ekranie, wiadomość z gotowym linkiem albo inna aplikacja.
async function qr(s) {
  const { default: make } = await import('../vendor/qrcode.mjs'), q = make(0, 'L'); q.addData(s, 'Byte'); q.make(); const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { let w = 1; while (x + w < n && q.isDark(y, x + w)) w++; d += `M${x + 4} ${y + 4}h${w}v1h-${w}z`; x += w; }
  return `<svg viewBox="0 0 ${n + 8} ${n + 8}" role="img" aria-label="${t('Kod QR z zaproszeniem')}" shape-rendering="crispEdges"><path d="${d}"/></svg>`;
}
// Okno z linkiem: wiadomość, inna aplikacja albo kopiowanie.
function sendBox(title, url, text, top = '', foot = '') {
  const sms = native || matchMedia('(pointer:coarse)').matches;
  dialog(`<h1>${title}</h1>${top}${sms ? `<button class="big" data-a="m">${t('Wyślij wiadomość')}</button>` : ''}<div class="row"><button data-a="o">${t('Inna aplikacja')}</button><button data-a="c">${t('Kopiuj link')}</button></div>${foot}<div class="row"><button data-a="x">${t('Zamknij')}</button></div>`, {
    m: async () => { if (!native) location.href = `sms:?&body=${encodeURIComponent(text)}`; else if (!await native('sms', { text }).catch(() => false)) sendText(url); }, o: () => sendText(url), c: () => copy(url) });
}
async function invite(url) {
  const code = await qr(url).catch(() => ''), had = pals.state().friends.length;
  sendBox(t('Zaproś znajomego'), url, `${t('Dodaj mnie do znajomych w aplikacji {app}:')} ${url}`, code ? `<div class="qr">${code}</div><p class="mut qrh">${t('Znajomy skanuje kod aparatem telefonu.')}</p>` : '');
  // Gdy znajomy zeskanuje kod, okno samo się zamyka.
  const iv = setInterval(async () => { await syncPals(true); if (pals.state().friends.length > had && $('msgBody').querySelector('.qr')) $('msg').close(); }, 4000); $('msg').addEventListener('close', () => clearInterval(iv), { once: true });
}
async function scan() {
  const s = await native('scan', { hint: t('Skieruj aparat na kod znajomego.'), close: t('Zamknij') }).catch(() => null); if (!s) return;
  if (s === 'denied') return dialog(`<h1>${t('Brak dostępu do aparatu')}</h1><p>${t('Włącz aparat dla aplikacji w ustawieniach iPhone’a albo zeskanuj kod zwykłym aparatem.')}</p><button class="big" data-a="x">OK</button>`);
  if (!invited(s)) toast('To nie jest kod znajomego.');
}
async function join(f) { const r = await pals.add(f); toast(r === 'self' ? 'To Twój własny link.' : r === 'known' ? 'Ta osoba już jest na liście.' : t('Dodano: {0}', f.name)); if ((tab === 'pals')) drawPals(); syncPals(true); }
// Otwarcie linku zaproszenia albo wyzwania
const inApp = url => !native && /iPhone/.test(navigator.userAgent) ? `<a class="big calm" data-a="i" href="arlberg-app://z#${esc(url.split('#')[1])}">${t('Otwórz w aplikacji {app}')}</a>` : '';
function dared() { const h = location.href; if (D.asked(h, inApp(h))) history.replaceState(null, '', location.pathname + location.search); }
function invited(from) {
  const f = pals.on && pals.parse(from ?? location.hash); if (!f) return false; const url = from ?? location.href; if (!from) history.replaceState(null, '', location.pathname + location.search);
  dialog(`<h1 data-inv>${t('{0} zaprasza Cię do znajomych', esc(f.name))}</h1><p>${t('Zobaczycie się na mapie, gdy będziecie nagrywać i włączycie „Pokazuj mnie znajomym”.')}</p><label class="opt"><span>${t('Twoje imię')}</span><input id="iName" maxlength="24" value="${esc(pals.state().name)}"></label><button class="big" data-a="y">${t('Dodaj znajomego')}</button>${inApp(url)}<div class="row">${native ? '' : `<button data-a="c">${t('Kopiuj link')}</button>`}<button data-a="n">${t('Nie teraz')}</button></div>${native ? '' : `<p class="mut">${t('Masz aplikację na ekranie początkowym? Skopiuj link i wklej go tam w Znajomych.')}</p>`}`,
    { y: async () => { pals.rename($('iName').value); await openPals(); if (named()) join(f); else $('pLink').value = url; }, c: () => copy(url) }); return true;
}
const claim = async () => { const s = await native?.('link').catch(() => null); if (s && !invited(s)) D.asked(s, ''); }; addEventListener('arlberg-link', claim); // link otwarty w aplikacji na iPhonie
addEventListener('hashchange', () => { invited(); dared(); }); document.querySelector('nav [data-tab=pals]').hidden = !pals.on; $('gSet').onclick = $('bSet').onclick = () => { Pn.open(); show(tab === 'set' ? 'ride' : 'set'); };
$('bGo').onclick = () => { if (G.on) return G.stop(); if (G.card) return G.close(); if (tab !== 'ride') show('ride'); closeSun(); closeTrack(); follow = false; G.choose(); };

// --- start
if (S.goal) { goals.add({ m: 'drop', p: 'day', v: S.goal }); setOpt('goal', 0); } statics(); dress(); setIcon(false); M.options(); show('ride'); reload().then(() => { if (tab === 'ride') drawRide(); });
let signing = Promise.resolve(); { let g = null; try { g = sessionStorage['arlberg.google']; delete sessionStorage['arlberg.google']; } catch { /* brak */ } if (g && cloud.on) signing = cloud.finish(g).then(u => { if (u) welcome(); }).catch(e => { gateway.open(true); gateway.say(e.message); }); else setTimeout(() => sync(), 2500); } invited(); dared(); claim(); syncPals(true); sweep().catch(() => {});
// Mapa z aplikacji nie wczytała się przy starcie (na przykład telefon od razu wygasł): próbujemy dalej zamiast czekać na ponowne uruchomienie.
(function again(n) { loaded.catch(() => { if (n === 1) toast('Nie udało się wczytać mapy. Sprawdź połączenie.'); setTimeout(() => { loaded = use(S.region); again(n + 1); }, Math.min(20000, 1500 * (n + 1))); }); })(0);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !rec && tab === 'ride') drawRide(); });
async function resumeDay() {
  const st = native ? await native('state').catch(() => null) : null, a = await store.days(); let d = a.find(x => x.open && x.id === st?.id) ?? a.find(x => x.open);
  // iPhone nagrywa, a dnia nie ma na liście: odtwarzamy go, punkty oddadzą się same.
  if (st?.on && st.id && d?.id !== st.id) { d = { id: st.id, start: +st.id.slice(1) || Date.now(), open: true, region: S.region, ...(S.sport === 'ski' ? {} : { sport: S.sport }) }; await store.saveDay(d).catch(() => {}); }
  if (!d) return signing.then(needLogin); const pts = await store.points(d.id), mine = st?.id === d.id, last = pts.at(-1) ?? (mine ? { t: d.start } : null);
  if (!last) { signing.then(needLogin); return store.removeDay(d.id); }
  const e = await envFor(d).catch(() => null); if (rec) return; const make = () => ({ day: { ...d, region: d.region ?? 'arlberg' }, env: e, placed: true, all: pts, buf: [], next: 0, ok: null, bad: 0, last: null, res: null });
  const go = () => { rec = make(); D.reload(); pts.forEach(p => D.step(p, true)); if (pts.length > 1 && e) { rec.last = { ...pts.at(-1) }; rec.res = anal(pts, e, rec.day); rec.said = rec.res.segs.filter(g => g.type === 'run').length; if (tab === 'ride') { M.track(rec.res); shown(rec.res.segs.length); } } beam(); act(); watchOn(); wake(true); drawRide(); };
  if (mine && st.on) return go();
  dialog(`<h1>${t('Nagranie zostało przerwane')}</h1><p>${t('{0}, ostatni punkt o {1}. Nic nie zginęło.', esc(date(d.start)), hm(last.t))}</p><button class="big" data-a="go">${t('Nagrywaj dalej')}</button><div class="row"><button data-a="end">${t('Zakończ ten dzień')}</button></div>`, { go, end: () => { rec = make(); stop(); } });
}
setTimeout(booted, 12000); resumeDay().catch(() => signing.then(needLogin)).finally(booted);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(r => {
  const w = r.installing; if (w && !navigator.serviceWorker.controller) w.onstatechange = () => { if (w.state === 'activated') toast('Mapa pobrana. Aplikacja działa bez internetu.'); };
}).catch(() => {});
