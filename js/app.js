import { createMap, look, steps, speedColor } from './map.js';
import { analyze, accept, parseGPX, toGPX } from './track.js';
import { project, near, toXY, setOrigin } from './geo.js';
import { profile } from './profile.js';
import { native, fromNative } from './native.js';
import { replay } from './replay.js';
import { card } from './share.js';
import { skyCard, sun, nextSun, weather, glow, unlock, beep, say } from './scene.js';
import * as reg from './region.js';
import * as pals from './friends.js';
import * as opinion from './opinion.js';
import * as store from './store.js';
import { S, set as setOpt, reset, onChange, FORM, all as allOpts, DEF } from './settings.js';
import { t, plu, speech, locale, statics } from './i18n.js';
import { U, num, toV, kmh, alt, km, hm, date, dur, esc } from './fmt.js';

const $ = id => document.getElementById(id), wide = matchMedia('(min-width:800px)'), night = matchMedia('(prefers-color-scheme:dark)'), root = document.documentElement;
const pad = () => wide.matches ? { left: 440, right: 80, top: 80, bottom: 40 } : { left: 24, right: 70, top: 90, bottom: $('sheet').classList.contains('up') ? 60 : Math.min($('sheet').offsetHeight + 46, innerHeight - 260) };
const M = createMap('map', pad, reg.HOME.view);
let env = null, tab = 'ride', view = null, rec = null, watch = null, here = null, lock = null, follow = true, P = null, playing = -1, wx = null;

const json = f => fetch(`data/${f}`).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
let tt; const toast = s => { $('toast').textContent = t(s); $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3800); };
const dialog = (html, acts = {}) => { $('msgBody').innerHTML = html; $('msgBody').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { $('msg').close(); acts[a]?.(); } }; if (!$('msg').open) $('msg').showModal(); };
const oops = (h, e) => dialog(`<h1>${t(h)}</h1><p>${esc(t(e.message))}</p><button class="big" data-a="x">OK</button>`);
const badge = p => p.off ? `<span class="p">${t('poza trasą')}</span>` : `<span class="p ${p.c}">${p.ref ? `<i>${esc(p.ref)}</i>` : `<i>&nbsp;</i>`}${esc(p.name ?? '')}</span>`;
const stats = (...a) => `<dl>${a.map(([l, v, u]) => `<div><dt>${l}</dt><dd>${v}${u ? ` <small>${u}</small>` : ''}</dd></div>`).join('')}</dl>`;
const runs = n => plu(n, 'zjazd'), buzz = () => native ? native('haptic').catch(() => {}) : navigator.vibrate?.(12);

// --- wygląd i ustawienia
function dress() {
  root.dataset.theme = S.theme === 'auto' ? night.matches ? 'dark' : 'light' : S.theme; root.dataset.accent = S.accent; root.toggleAttribute('data-big', S.big);
  const dark = root.dataset.theme === 'dark'; document.querySelector('meta[name=theme-color]').content = dark ? '#10181f' : '#eef4f8'; native?.('theme', { dark }).catch(() => {});
  M.theme(); legend(); P?.redraw();
}
function legend() { const s = look().s, k = steps(); $('legend').innerHTML = `${s.map((c, i) => `<span><i style="background:${c}"></i>${i < 3 ? `${i ? k[i - 1] : 0}–${k[i]}` : `${k[2]}+`}</span>`).join('')}${U.v}`; $('legend').setAttribute('aria-label', t('Kolory prędkości w {0}', U.v)); }
const shown = on => { $('legend').hidden = !on; };
night.addEventListener('change', dress);
onChange((k, v) => {
  if (['theme', 'accent', 'big'].includes(k)) dress(); if (['contours', 'names', 'ground', 'relief', 'sun'].includes(k)) M.options();
  if (k === 'lang') { statics(); legend(); show('set'); }
  if (k === 'unit') { legend(); M.track(view ?? rec?.res ?? null); } if (k === 'ambient') { glow(null); if (v) { glow(12); setTimeout(() => { if (tab === 'set') glow(null); }, 2200); } }
  if (k === 'awake' && rec) wake(v); if (k === 'voice' && v) { unlock(); say(t('Zjazd pierwszy. Dobra robota.'), speech()); }
});

// --- rejon
async function use(id, move = true) {
  if (env?.id === id) return env; let e; try { e = await reg.env(id); } catch (x) { if (id === 'arlberg') throw x; toast(x.message); return use('arlberg', move); }
  env = e; wx = null; M.got(null); M.region(e, move); $('regName').textContent = e.name; setOpt('region', id); if (tab === 'ride') drawRide(); return e;
}
let loaded = use(S.region);
const envFor = day => reg.env(day.region ?? 'arlberg').catch(() => reg.env('arlberg'));

// --- zakładki
function show(to) {
  closePlay(); tab = to; queueMicrotask(drawMarks); for (const s of ['ride', 'day', 'hist', 'set']) { $(s).hidden = s !== to; $(s).scrollTop = 0; } glow(null);
  document.querySelectorAll('nav button').forEach(b => b.dataset.tab === to ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (to !== 'hist') M.got(null);
  if (to === 'ride') { M.focus(null); drawRide(); if (rec) use(rec.day.region, false); M.track(rec?.res ?? null); shown(rec?.res?.segs.length); if (here) M.me(here, true); else M.me(null); }
  if (to === 'day') drawDay(true); if (to === 'hist') drawHist(); if (to === 'set') drawSet();
}
document.querySelector('nav').onclick = e => { const to = e.target.closest('[data-tab]')?.dataset.tab; if (to) show(to); };
const setUp = on => { $('sheet').classList.toggle('up', on); };
{ let y0 = null, moved = false; const g = $('grip');
  g.onpointerdown = e => { y0 = e.clientY; moved = false; g.setPointerCapture(e.pointerId); };
  g.onpointermove = e => { if (y0 != null && Math.abs(e.clientY - y0) > 24) { moved = true; setUp(e.clientY < y0); y0 = null; } };
  g.onclick = () => { if (!moved) setUp(!$('sheet').classList.contains('up')); moved = false; }; }

// --- jazda
function sky() {
  if (!env) return `<div class="hero"></div>`; const n = nextSun(Date.now(), env.origin[1], env.origin[0]), left = n && Math.round((n.t - Date.now()) / 60000);
  return `<div class="hero">${skyCard(env, Date.now())}<div class="a"><div style="position:static"><h1>${esc(env.name)}</h1>${n ? `<p class="s">${n.set ? t('Zachód {0}, za {1}', hm(n.t), left < 60 ? `${left} min` : `${Math.floor(left / 60)} h ${left % 60} min`) : t('Wschód {0}', hm(n.t))}</p>` : ''}</div>${wx ? `<div class="t" style="position:static"><b>${num(S.unit === 'mi' ? wx.temp * 1.8 + 32 : wx.temp).replace('-', '−')}°</b>${alt(wx.top)} ${U.h}, ${t(wx.kind)}<br>${t('wiatr {0}', `${kmh(wx.wind)} ${U.v}`)}${wx.fresh >= 1 ? `<br>${t('świeży śnieg {0} cm', num(wx.fresh))}` : ''}</div>` : ''}</div></div>`;
}
const goal = drop => S.goal ? `<div class="goal"><span><b>${t('Cel dnia')}</b><span>${t('{0} z {1}', alt(drop), `${alt(S.goal)} ${U.h}`)}</span></span><div class="bar"><i style="width:${Math.min(100, drop / S.goal * 100)}%"></i></div></div>` : '';
function drawRide() {
  const el = $('ride');
  if (!rec) {
    el.innerHTML = `${sky()}<button class="big" data-a="start">${t('Zacznij nagrywać')}</button>
      <div class="row"><button data-a="gpx">${t('Wczytaj GPX')}</button><button data-a="demo">${t('Przykładowy dzień')}</button></div><p class="mut">${pals.state().live ? t('Gdy nagrywasz, znajomi widzą Twoją pozycję.') : t('Dane zostają w tym telefonie.')}</p>`;
    if (env && !wx) { const e = env; weather(e).then(w => { if (w && env === e) { wx = w; if (tab === 'ride' && !rec) drawRide(); } }).catch(() => {}); } return;
  }
  const s = rec.res?.stats, p = rec.last, stale = !p || Date.now() - p.t > 15000;
  el.innerHTML = `<div class="live"><b>${rec.paused || stale ? '–' : kmh(p.spd ?? 0)}</b><span>${U.v}</span><div>${rec.paused ? t('Pauza') : stale ? t('Szukam GPS…') : rec.where ?? ''}<br><span class="mut" style="font-size:15px">${p?.alt != null || rec.h ? `${alt(rec.h ?? p.alt)} ${U.h}` : ''}</span></div></div>
    ${stats([runs(s?.runs ?? 0), num(s?.runs ?? 0)], [t('w dół'), alt(s?.drop ?? 0), U.h], [t('dystans'), ...km(s?.dist ?? 0).split(' ')], [t('maks.'), kmh(s?.max ?? 0), U.v])}
    ${goal(s?.drop ?? 0)}
    ${native ? `<p class="warn">${t('Możesz zablokować telefon i schować go do kieszeni. Nagrywanie trwa dalej.')}</p>` : `<button class="big" data-a="pocket">${t('Schowaj do kieszeni')}</button>`}
    ${pals.state().live ? `<p class="mut"><i class="on"></i> ${t('Znajomi widzą Twoją pozycję.')}</p>` : ''}
    <div class="row"><button data-a="pause">${rec.paused ? t('Wznów') : t('Pauza')}</button><button data-a="stop">${t('Zakończ dzień')}</button></div>
    <p class="mut">${native ? t('Nie zamykaj aplikacji przesunięciem w górę, bo to kończy pomiar.') : t('Nie blokuj telefonu bocznym przyciskiem, bo iPhone zatrzyma wtedy GPS.')}</p>`;
}
$('ride').onclick = e => ({ start, gpx: () => $('file').click(), demo, pocket, pause, stop: askStop })[e.target.closest('[data-a]')?.dataset.a]?.();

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
  const n = S.saver ? null : await reg.nearest(p.lon, p.lat).catch(() => null); if (n && rec === r && $('pocket').hidden) dialog(`<h1>${t('Jesteś w rejonie {0}', esc(n.name))}</h1><p>${t('Pobrać mapę tras i wyciągów (ok. {0} MB)? Nagrywanie trwa cały czas.', num(reg.estimate(n.box)))}</p><button class="big" data-a="y">${t('Pobierz mapę')}</button><div class="row"><button data-a="n">${t('Nie teraz')}</button></div>`, { y: () => get(n) });
}
let beeped = 0; const said = r => { // podsumowanie zjazdu, gdy skończył się co najmniej 40 s temu
  const done = r.res.segs.filter(g => g.type === 'run' && r.all.at(-1).t - g.t1 > 40000), g = done.at(-1); if (done.length <= (r.said ?? 0)) return; r.said = done.length;
  if (S.voice && Date.now() - g.t1 < 6e5) say(t(S.unit === 'mi' ? 'Zjazd {0}. Maksymalnie {1} mil na godzinę. {2} stóp w dół.' : 'Zjazd {0}. Maksymalnie {1} kilometrów na godzinę. {2} metrów w dół.', done.length, kmh(g.max), alt(g.drop)), speech());
};
function onPos(p, quiet = false) {
  here = p; if (tab === 'ride' && !quiet) { M.me(p, true); if (follow && (rec || watch != null)) M.follow(p, heading(p)); }
  if (!rec || rec.paused) return;
  const prev = rec.all.at(-1);
  if (p.spd == null && prev && p.t > prev.t) { const [a, b] = [toXY(prev.lon, prev.lat), toXY(p.lon, p.lat)]; p.spd = null; p.calc = Math.hypot(a[0] - b[0], a[1] - b[1]) / ((p.t - prev.t) / 1000); }
  const { calc, ...clean } = p;
  if (prev && p.t <= prev.t) return;
  rec.all.push(clean); rec.buf.push(clean);
  if (accept(rec.ok, p) || ++rec.bad >= 5) rec.ok = clean, rec.bad = 0, rec.last = { ...clean, spd: p.spd ?? Math.min(calc ?? 0, 40) };
  if (quiet) { rec.next = 0; return; }
  if (!native && (p.acc ?? 99) < 100) pals.send({ ...p, spd: rec.last?.spd ?? p.spd });
  if (!rec.placed && (p.acc ?? 99) < 60) { rec.placed = true; place(p).catch(() => {}); }
  const v = rec.last?.spd ?? 0; glow($('pocket').hidden && tab !== 'ride' ? null : v);
  if (S.limit && toV(v) > S.limit && Date.now() - beeped > 6000) { beeped = Date.now(); beep(); if (tab === 'ride') toast(t('Zwolnij: {0}', `${kmh(v)} ${U.v}`)); }
  rec.where = whereAmI(); if (rec.buf.length >= 10) flush();
  const now = performance.now(); if (now > rec.next && rec.env) { rec.res = analyze(rec.all, rec.env); said(rec); if (pals.state().live) tally(); rec.next = performance.now() + Math.max(5000, (performance.now() - now) * 30); if (tab === 'ride' && $('pocket').hidden) { M.track(rec.res); shown(rec.res.segs.length); } }
  paint();
}
function paint() {
  if (!rec) return; if (tab === 'ride') drawRide();
  if (!$('pocket').hidden) { const s = rec.res?.stats, p = rec.last, stale = !p || Date.now() - p.t > 15000; $('pSpeed').textContent = stale ? '–' : kmh(p.spd ?? 0); $('pState').textContent = stale ? t('Szukam GPS…') : t('Nagrywam'); $('pStats').textContent = s ? `${s.runs} ${runs(s.runs)}, ${t('maks.')} ${kmh(s.max)} ${U.v}` : ''; $('pUnit').textContent = U.v; }
}
setInterval(() => { if (rec && !rec.paused) paint(); }, 5000);
setInterval(() => { if (!rec && tab === 'ride' && !document.hidden) drawRide(); }, 60000);
async function flush() {
  if (!rec?.buf.length) return; const r = rec, b = r.buf; r.buf = [];
  try { await store.addPoints(r.day.id, b); } catch { r.buf = [...b, ...r.buf]; if (!r.warned) { r.warned = true; toast('Nie mogę zapisać danych w telefonie. Zwolnij miejsce.'); } }
}
async function start() {
  if (rec) return; unlock(); buzz(); if (native) watchOff(); const e = env, day = { id: `d${Date.now()}`, start: Date.now(), open: true, region: e?.id ?? 'arlberg' };
  rec = { day, env: e, all: [], buf: [], next: 0, ok: null, bad: 0, last: null, res: null }; if (!e) reg.env(day.region).then(x => { rec && (rec.env ??= x); }).catch(() => {}); here = null; follow = true; beam(); watchOn(); wake(true); drawRide(); navigator.storage?.persist?.().catch(() => {});
  try { await store.saveDay(day); } catch { toast('Tryb prywatny: dzień nie zapisze się po zamknięciu.'); }
}
async function pause() { if (native && !rec.paused) { await poll(); watchOff(); } if (!rec) return; rec.paused = !rec.paused; rec.last = null; flush(); if (rec.paused) { wake(false); dim(); } else { beam(); watchOn(); wake(true); } drawRide(); }
function askStop() { dialog(`<h1>${t('Zakończyć dzień?')}</h1><p>${t('Nagranie zapisze się w historii.')}</p><button class="big" data-a="y">${t('Zakończ i pokaż dzień')}</button><div class="row"><button data-a="n">${t('Nagrywaj dalej')}</button></div>`, { y: stop }); }
async function stop() {
  const r = rec; if (!r) return; if (native && !r.paused) await poll(); await flush(); const e = r.env ?? await envFor(r.day).catch(() => null); rec = null; glow(null); watchOff(); wake(false); here = null;
  if (r.all.length < 2) { await store.removeDay(r.day.id).catch(() => {}); dim(); toast('Za mało danych GPS, nic nie zapisano.'); return show('ride'); }
  const res = analyze(r.all, e ?? {}), day = { ...r.day, open: false, end: r.all.at(-1).t, stats: res.stats, got: gotOf(res) };
  await store.saveDay(day).catch(() => toast('Nie udało się zapisać dnia.')); dim(); await use(day.region, false); view = { day, raw: r.all, ...res }; show('day'); if (res.stats.runs && opinion.due()) setTimeout(() => { if (!rec && !document.querySelector('dialog[open]')) askOpinion(true); }, 1800);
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
const GO = `<span class="go"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M7 4.5v15l12.5-7.5z"/></svg></span>`;
async function drawDay(fit) {
  const el = $('day');
  if (!view) { const d = (await store.days().catch(() => [])).find(d => !d.open); if (d) { await openDay(d); return; } }
  if (!view) { M.track(null); shown(false); el.innerHTML = `<h1>${t('Jeszcze bez śladu')}</h1><p class="mut">${t('Nagraj dzień, wczytaj plik GPX (na przykład z zegarka) albo obejrzyj przykład.')}</p><div class="row"><button data-a="gpx">${t('Wczytaj GPX')}</button><button data-a="demo">${t('Przykładowy dzień')}</button></div>`; return; }
  const { day, segs, stats: s, pts } = view; M.run(null); M.track(view); M.me(null); M.focus(null); shown(true); if (fit) M.fit(pts.map(p => [p.lon, p.lat])); let n = 0;
  el.innerHTML = `<div><h1>${day.demo ? t('Przykładowy dzień') : esc(date(day.start))}</h1><p class="mut">${day.demo ? t('Symulacja na prawdziwych trasach') : `${esc(env?.name ?? '')}, ${hm(s.t0)}–${hm(s.t1)}`}, ${s.runs} ${runs(s.runs)}</p></div>
    ${stats([t('maks.'), kmh(s.max), U.v], [t('w dół'), alt(s.drop), U.h], [t('dystans'), ...km(s.dist).split(' ')], [t('w ruchu'), dur(s.ski)])}
    ${goal(s.drop)}
    <div class="row"><button data-a="film">${t('Odtwórz cały dzień')}</button><button data-a="card">${t('Zrób kartę dnia')}</button></div>
    ${s.gaps ? `<p class="warn">${t('Przerwy w sygnale GPS: {0}. W tym czasie prędkość nie była mierzona.', s.gaps)}</p>` : ''}
    <div class="prof"></div>
    ${segs.length ? '' : `<p class="mut">${t('W tym śladzie nie ma zjazdów.')}</p>`}
    <ol class="tl">${segs.map((g, i) => g.type === 'run'
      ? `<li><button data-i="${i}" aria-label="${t('Odtwórz zjazd {0}', ++n)}"><time>${hm(g.t0)}</time><span>${g.pistes.map(badge).join('') || t('Zjazd')}</span><b>${kmh(g.max)} ${U.v}<i style="background:${speedColor(g.max)}"></i></b>${GO}<small>${km(g.dist)}, ${alt(g.drop)} ${U.h} ${t('w dół')}, ${dur(g.t1 - g.t0)}, ${t('średnio')} ${kmh(g.avg)} ${U.v}</small></button></li>`
      : `<li class="l"><button data-i="${i}"><time>${hm(g.t0)}</time><span>${esc(g.name ?? t('Wyciąg'))}${g.down ? ` (${t('w dół')})` : ''}</span><span>${dur(g.t1 - g.t0)}</span></button></li>`).join('')}</ol>
    <div class="row"><button data-a="export">${t('Zapisz GPX')}</button>${day.demo ? '' : `<button data-a="del">${t('Usuń dzień')}</button>`}</div>`;
  profile(el.querySelector('.prof'), view, p => M.me(p));
}
$('day').onclick = e => {
  const a = e.target.closest('[data-a]')?.dataset.a, b = e.target.closest('[data-i]');
  if (a) ({ gpx: () => $('file').click(), demo, export: exportGPX, del: askDel, film: () => openPlay('all', true), card: makeCard })[a]?.();
  if (b) openPlay(+b.dataset.i, true);
};

// --- odtwarzacz zjazdów
function openPlay(i, go = false) {
  const { segs, pts, stats: s } = view, all = i === 'all', g = all ? { a: 0, b: pts.length - 1, all: true } : segs[i], order = segs.map((g, i) => g.type === 'run' ? i : -1).filter(k => k >= 0); P?.destroy(); if (!g) return;
  const prev = all ? null : segs[i].type === 'run' ? order[order.indexOf(i) - 1] : order.findLast(k => k < i), next = all ? null : segs[i].type === 'run' ? order[order.indexOf(i) + 1] : order.find(k => k > i);
  playing = i; queueMicrotask(drawMarks); setUp(false); $('sheet').classList.add('play'); $('day').hidden = true; $('play').hidden = false; M.me(null); M.focus(null); M.track(view); shown(false); M.run(all ? null : pts.slice(g.a, g.b + 1));
  const head = all ? `<b>${t('Cały dzień')}</b><small>${s.runs} ${runs(s.runs)}, ${t('postoje są pomijane')}</small>` : g.type === 'run' ? `<span class="names">${g.pistes.map(badge).join('') || `<b>${t('Zjazd')}</b>`}</span><small>${t('Zjazd {0} z {1}', order.indexOf(i) + 1, order.length)}, ${km(g.dist)}, ${alt(g.drop)} ${U.h} ${t('w dół')}</small>` : `<b>${esc(g.name ?? t('Wyciąg'))}</b><small>${t('Wyciąg')}, ${dur(g.t1 - g.t0)}</small>`;
  P = replay($('play'), { M, view, seg: g, head, prev: prev != null && (on => openPlay(prev, on)), next: next != null && (on => openPlay(next, on)), onClose: () => { closePlay(); drawDay(true); }, onEnd: () => { if (S.next && next != null) setTimeout(() => { if (playing === i) openPlay(next, true); }, 900); } });
  if (!S.camera) M.fit(coords(g.a, g.b)); if (go) P.play(true);
}
function closePlay() { if (!P) return; queueMicrotask(drawMarks); P.destroy(); P = null; playing = -1; M.run(null); $('play').hidden = true; $('sheet').classList.remove('play'); $('day').hidden = tab !== 'day'; }
let cardUrl; async function makeCard() {
  try {
    const f = await card(view, env?.name ?? t('Dzień na nartach')); URL.revokeObjectURL(cardUrl); cardUrl = URL.createObjectURL(f);
    dialog(`<img src="${cardUrl}" alt="${t('Karta dnia ze śladem i statystykami')}"><button class="big" data-a="s">${t('Udostępnij')}</button><div class="row"><button data-a="x">${t('Zamknij')}</button></div>`, { s: () => send(f) });
  } catch { toast('Nie udało się zrobić karty.'); }
}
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
  await loaded; const e = await use(d.region ?? 'arlberg', false), raw = await store.points(d.id); view = { day: d, raw, ...analyze(raw, e) };
  if (!d.got) { d.got = gotOf(view); store.saveDay(d).catch(() => {}); } show('day');
}
function askDel() { const d = view.day; dialog(`<h1>${t('Usunąć ten dzień?')}</h1><p>${t('Tego nie da się cofnąć.')}</p><div class="row"><button data-a="n">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { y: async () => { await store.removeDay(d.id); view = null; M.focus(null); M.track(null); show('hist'); } }); }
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
async function drawHist() {
  const el = $('hist'), d = (await store.days().catch(() => [])).filter(d => !d.open && d.stats); M.track(null); shown(false);
  if (!d.length) { el.innerHTML = `<h1>${t('Historia')}</h1><p class="mut">${t('Tu pojawią się zapisane dni, zdobyte góry i kolekcja przejechanych tras.')}</p><div class="row"><button data-a="demo">${t('Zobacz przykładowy dzień')}</button></div>`; el.onclick = e => { if (e.target.closest('[data-a]')) demo(); }; return; }
  const sum = k => d.reduce((s, x) => s + x.stats[k], 0), drop = sum('drop'), nx = TOPS.find(m => m[1] > drop); await loaded;
  const all = new Map(); for (const f of env.geo.pistes.features) { const p = f.properties; if (p.name || p.ref) (all.get(key(p)) ?? all.set(key(p), { ...p, ids: [] }).get(key(p))).ids.push(p.id); }
  const got = [...new Set(d.filter(x => (x.region ?? 'arlberg') === env.id).flatMap(x => x.got ?? []))].filter(k => all.has(k)), tm = m => S.unit === 'mi' ? `${alt(m)} ft` : `${num(m)} m`;
  el.innerHTML = `<h1>${t('Historia')}</h1>${stats([plu(d.length, 'dzień'), d.length], [runs(sum('runs')), num(sum('runs'))], [t('w dół'), alt(drop), U.h], [t('rekord'), kmh(Math.max(...d.map(x => x.stats.max))), U.v])}
    <div class="goal"><span><b>${nx ? t('Następna góra: {0}', t(nx[0])) : t('Wszystkie góry zdobyte')}</b><span>${nx ? t('{0} z {1}', tm(drop), tm(nx[1])) : ''}</span></span><div class="bar"><i style="width:${nx ? drop / nx[1] * 100 : 100}%"></i></div></div>
    <ul class="peaks">${TOPS.map(([n, h]) => `<li class="${drop >= h ? 'y' : ''}"><svg viewBox="0 0 44 36" aria-hidden="true"><path d="M2 34 17 7l7 11 5-7 13 23z"/></svg><b>${t(n)}</b>${tm(h)}</li>`).join('')}</ul>
    <h2>${t('Kolekcja tras: {0}', esc(env.name))}</h2><div class="goal"><span><span>${t('Przejechane trasy')}</span><b>${t('{0} z {1}', got.length, all.size)}</b></span><div class="bar"><i style="width:${all.size ? got.length / all.size * 100 : 0}%"></i></div></div>
    ${got.length ? `<div class="col">${got.map(k => badge(all.get(k))).join('')}</div><p class="mut">${t('Zdobyte trasy świecą na mapie na żółto.')}</p>` : `<p class="mut">${t('Przejedź trasę z numerem lub nazwą, a pojawi się tutaj.')}</p>`}
    <h2>${t('Dni')}</h2><ul class="days">${d.map(x => `<li><button data-id="${esc(x.id)}"><b>${esc(date(x.start))}</b><span class="mut">${x.stats.runs} ${runs(x.stats.runs)}, ${alt(x.stats.drop)} ${U.h} ${t('w dół')}, ${t('maks.')} ${kmh(x.stats.max)} ${U.v}</span></button></li>`).join('')}</ul>`;
  M.got(got.flatMap(k => all.get(k).ids)); if (got.length) M.home();
  el.onclick = e => { const x = d.find(x => x.id === e.target.closest('[data-id]')?.dataset.id); if (x) openDay(x); };
}

// --- ustawienia
const DOT = { zorza: '#12a06a', lod: '#1583d8', alpen: '#e25a70', slonce: '#ffc02e', jagoda: '#7c56d6' };
function drawSet() {
  const row = o => {
    const d = o.d ? `<small>${t(o.d)}</small>` : '', v = S[o.k];
    if (o.t === 'sw') return `<label class="opt r"><span>${t(o.n)}${d}</span><input class="sw" type="checkbox" role="switch" data-k="${o.k}" ${v ? 'checked' : ''}></label>`;
    if (o.t === 'tel') return `<label class="opt"><span>${t(o.n)}${d}</span><input class="in" type="tel" data-k="${o.k}" value="${esc(v)}" placeholder="+48 600 000 000" autocomplete="off"></label>`;
    return `<fieldset class="opt"><span>${t(o.n)}${o.k === 'limit' ? ` (${U.v})` : ''}${d}</span><div class="${o.t === 'dot' ? 'dots' : 'seg'}">${o.o.map(([x, n], i) => `<label><input type="radio" name="s-${o.k}" data-k="${o.k}" data-n="${i}" aria-label="${t(o.n)}: ${t(n)}" ${x === v ? 'checked' : ''}><span ${o.t === 'dot' ? `style="--d:${DOT[x]}"` : ''}>${o.k === 'goal' && x && S.unit === 'mi' ? alt(x) : t(n)}</span></label>`).join('')}</div></fieldset>`;
  };
  $('set').innerHTML = `<h1>${t('Ustawienia')}</h1>${FORM.map(([h, a]) => `<h2>${t(h)}</h2>${a.map(row).join('')}`).join('')}
    ${opinion.on ? `<h2>${t('Opinia')}</h2><div class="row"><button data-a="rate">${t('Oceń aplikację')}</button></div>` : ''}<h2>${t('Dane')}</h2><p class="mut" id="used">${t('Wszystko jest zapisane tylko w tym telefonie.')}</p><div class="row"><button data-a="regs">${t('Rejony')}</button>${pals.on ? `<button data-a="pals">${t('Znajomi')}</button>` : ''}<button data-a="save">${t('Zapisz kopię')}</button><button data-a="load">${t('Wczytaj kopię')}</button></div><div class="row"><button data-a="reset">${t('Domyślne ustawienia')}</button><button data-a="wipe" class="bad">${t('Usuń wszystko')}</button></div>`;
  navigator.storage?.estimate?.().then(e => { if ($('used') && e.usage) $('used').textContent = t('Wszystko jest zapisane tylko w tym telefonie. Zajęte miejsce: {0} MB.', num(e.usage / 1e6)); }).catch(() => {});
}
$('set').onchange = e => { const k = e.target.dataset.k; if (!k) return; const o = FORM.flatMap(f => f[1]).find(o => o.k === k); setOpt(k, o.t === 'sw' ? e.target.checked : o.t === 'tel' ? e.target.value.replace(/[^\d+ ]/g, '').trim() : o.o[+e.target.dataset.n][0]); buzz(); if (k === 'unit' || k === 'lang') { const y = $('set').scrollTop; drawSet(); $('set').scrollTop = y; } };
$('set').onclick = e => ({
  regs: openRegs, save: backup, load: () => $('backFile').click(), reset: () => { reset(); drawSet(); toast('Przywrócono ustawienia domyślne.'); },
  pals: openPals, rate: () => askOpinion(false),
  wipe: () => rec ? toast('Najpierw zakończ nagrywanie.') : dialog(`<h1>${t('Usunąć wszystko?')}</h1><p>${t('Znikną wszystkie dni, pobrane rejony i znajomi. Tego nie da się cofnąć.')}</p><div class="row"><button data-a="n">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { y: async () => { await store.wipe(); await pals.wipe(); drawPals(); drawMarks(); view = null; await use('arlberg'); toast('Usunięto wszystkie dane.'); } }),
})[e.target.closest('[data-a]')?.dataset.a]?.();
async function backup() {
  const out = []; for (const d of await store.days()) if (!d.open) out.push({ ...d, pts: (await store.points(d.id)).map(p => [p.t, p.lat, p.lon, p.acc, p.spd, p.alt]) });
  if (!out.length) return toast('Nie ma jeszcze żadnych dni do zapisania.'); const now = new Date(); const { ice, ...opts } = allOpts();
  send(new File([JSON.stringify({ arlberg: 'kopia', days: out, opts })], `narty-kopia-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`, { type: 'application/json' }));
}
$('backFile').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    let o; try { o = JSON.parse(await f.text()); } catch { o = null; } if (o?.arlberg !== 'kopia' || !Array.isArray(o.days)) throw new Error('To nie jest kopia zapasowa z tej aplikacji.');
    const have = new Set((await store.days()).map(d => d.id)); let n = 0;
    for (const { pts, ...d } of o.days) { if (typeof d.id !== 'string' || have.has(d.id) || !Array.isArray(pts) || !Number.isFinite(d.start) || !d.stats) continue; const ok = pts.filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2])).map(([t, lat, lon, acc, spd, alt]) => ({ t, lat, lon, acc, spd, alt })); if (ok.length < 2) continue; await store.addPoints(d.id, ok); await store.saveDay({ ...d, open: false, stats: analyze(ok, await envFor(d)).stats, got: null }); n++; }
    toast(n ? t('Wczytane dni: {0}', n) : 'Wszystkie dni z tej kopii już tu są.');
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

// --- narzędzia mapy
$('b3d').onclick = () => { const on = !M.is3D; $('b3d').setAttribute('aria-pressed', on); M.set3D(on); };
$('bMe').onclick = () => { follow = true; if (tab !== 'ride') show('ride'); if (here) M.follow(here); else { watchOn(); toast('Szukam Twojej pozycji…'); } };
M.map.on('dragstart', () => follow = false);
$('bSos').onclick = () => {
  const n = reg.SOS(env?.cc), h = here ?? rec?.last, old = h && Math.round((Date.now() - h.t) / 60000);
  dialog(`<h1>${t('Pomoc na stoku')}</h1><div>${n ? `<a href="tel:${n[1]}">${t(n[0])} <span>${n[1]}</span></a>` : ''}${['US', 'CA', 'AU', 'NZ', 'JP', 'KR'].includes(env?.cc) ? '' : `<a href="tel:112">${t('Numer alarmowy')} <span>112</span></a>`}${S.ice ? `<a href="tel:${esc(S.ice.replace(/ /g, ''))}" style="background:var(--ink);color:var(--paper)">${t('Bliska osoba')} <span>${esc(S.ice)}</span></a>` : ''}</div>
    <p>${h ? `${t('Twoja pozycja')}${old > 1 ? ` (${t('sprzed {0} min', old)})` : ''}:<br><span class="sel">${h.lat.toFixed(5)}, ${h.lon.toFixed(5)}</span>` : t('Pozycja nieznana. Dotknij strzałki na mapie, żeby ją ustalić.')}</p><button class="big calm" data-a="x">${t('Zamknij')}</button>`);
};
$('bSearch').onclick = async () => { $('search').showModal(); $('q').value = ''; await loaded.catch(() => {}); find(); };
let hits = [];
function find() {
  if (!env) return; const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').toLowerCase(), q = norm($('q').value.trim()), g = new Map();
  for (const [k, F] of [['l', env.geo.lifts], ['p', env.geo.pistes]]) for (const f of F.features) { const p = f.properties; if (!p.name && !p.ref) continue; const id = `${k}|${p.ref ?? ''}|${p.name ?? ''}`; (g.get(id) ?? g.set(id, { k, ...p, lines: [] }).get(id)).lines.push(f.geometry.coordinates); }
  hits = [...g.values()].filter(x => !q || norm(x.name).includes(q) || norm(x.ref).startsWith(q)).sort((a, b) => (norm(b.ref) === q) - (norm(a.ref) === q) || (a.k > b.k ? 1 : a.k < b.k ? -1 : 0) || (parseInt(a.ref) || 999) - (parseInt(b.ref) || 999) || norm(a.name).localeCompare(norm(b.name))).slice(0, 60);
  $('found').innerHTML = hits.map((x, i) => `<li><button data-i="${i}">${x.k === 'l' ? `<span>${esc(x.name)}</span><span class="mut">${t('wyciąg')}</span>` : `${badge(x)}<span class="mut">${t({ green: 'bardzo łatwa', blue: 'łatwa', red: 'średnia', black: 'trudna', route: 'skiroute' }[x.c] ?? '')}</span>`}</button></li>`).join('') || `<li class="mut" style="padding:14px 0">${t('Nic nie znaleziono.')}</li>`;
}
$('q').oninput = find;
$('found').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const x = hits[b.dataset.i]; $('search').close(); if (P) { closePlay(); drawDay(false); } follow = false; setUp(false); M.focus(x.lines); M.fit(x.lines.flat()); };

// --- opinia
function askOpinion(auto) {
  if (auto) opinion.later(); // zamknięcie okna bez wyboru też znaczy „później”
  dialog(`<h1>${auto ? t('Jak Ci się jeździło z aplikacją?') : t('Oceń aplikację')}</h1><fieldset class="stars"><legend class="mut">${t('Wybierz liczbę gwiazdek.')}</legend>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="g" value="${n}" aria-label="${t('Gwiazdki: {0} z 5', n)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.8 2.85 5.9 6.450.9-4.7 4.5 1.15 6.4L12 17.4l-5.75 3.1 1.15-6.4-4.7-4.5 6.450-.9z"/></svg></label>`).join('')}</fieldset>
    <textarea id="oText" maxlength="1000" rows="3" placeholder="${t('Co Ci się podoba, a co poprawić? (nieobowiązkowe)')}" aria-label="${t('Twój opis')}"></textarea><button class="big" data-a="s" id="oSend" disabled>${t('Wyślij opinię')}</button>
    <div class="row"><button data-a="l">${auto ? t('Przypomnij później') : t('Anuluj')}</button>${auto ? `<button data-a="n">${t('Nie pytaj więcej')}</button>` : ''}</div><p class="mut">${t('Opinia trafi do twórcy aplikacji bez Twojego imienia i pozycji.')}</p>`,
    { n: opinion.never, s: async () => { const g = +document.querySelector('.stars input:checked').value, r = await opinion.send(g, $('oText').value); toast(r === 'ok' ? 'Dziękuję za opinię!' : r === 'wait' ? 'Dziękuję! Opinia wyśle się, gdy będzie internet.' : 'Nie udało się wysłać opinii.'); } });
  document.querySelector('.stars').onchange = () => { $('oSend').disabled = false; };
}
addEventListener('online', () => opinion.flush()); opinion.flush();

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
  if (!pals.on) return; const now = rec?.res?.stats, d = (await store.days().catch(() => [])).filter(x => !x.open && !x.demo && x.stats), from = season(), s = now ?? d[0]?.stats, u = now ? Date.now() : d[0]?.end ?? d[0]?.start;
  mine = { s: s ?? null, u, z: sum([...d.filter(x => x.start >= from).map(x => x.stats), ...(now ? [now] : [])]) }; pals.setExtra(pals.pack(mine.s, u, mine.z)); if (native) native('liveStats', { x: pals.getExtra() }).catch(() => {});
}
const marks = new Map();
function drawMarks() {
  const show = pals.on && !P && tab !== 'day' ? pals.state().friends.filter(f => pals.last.has(f.id)) : [], keep = new Set(show.map(f => f.id));
  for (const [id, m] of marks) if (!keep.has(id)) { m.remove(); marks.delete(id); }
  for (const f of show) {
    let m = marks.get(f.id); const q = pals.last.get(f.id), old = Date.now() - q.t;
    if (!m) { const n = document.createElement('button'); n.className = 'pal'; n.onclick = e => { e.stopPropagation(); peek(f.id); }; m = M.marker(n); marks.set(f.id, m); m.setLngLat([q.lon, q.lat]).addTo(M.map); }
    const n = m.getElement(); n.style.setProperty('--c', hue(f)); n.classList.toggle('old', old > 3e5); n.innerHTML = `<i>${esc([...f.name][0]?.toUpperCase() ?? '?')}</i><span>${esc(f.name)}<small>${old < 90000 ? `${kmh(q.spd)} ${U.v}` : ago(old)}</small></span>`; m.setLngLat([q.lon, q.lat]);
  }
}
function peek(id) { const f = pals.state().friends.find(f => f.id === id), q = pals.last.get(id); if (!f || !q) return; person(id); }
function person(id) {
  const f = pals.state().friends.find(f => f.id === id), x = pals.stats.get(id), q = pals.last.get(id); if (!f) return;
  const box = (h, s) => `<h2>${h}</h2>${stats([runs(s.runs), num(s.runs)], [t('w dół'), alt(s.drop), U.h], [t('dystans'), ...km(s.dist).split(' ')], [t('maks.'), kmh(s.max), U.v])}`;
  dialog(`<h1>${esc(f.name)}</h1><p class="mut">${q ? about(f) : t('Teraz nie udostępnia pozycji')}</p>${x?.s ? box(today(x.u) ? t('Dziś') : esc(date(x.u)), x.s) : ''}${x?.z?.days ? box(`${t('Sezon')}, ${x.z.days} ${plu(x.z.days, 'dzień')}`, x.z) : ''}${x?.s || x?.z?.days ? '' : `<p>${t('Brak statystyk. Pojawią się, gdy ta osoba zacznie jeździć i je udostępni.')}</p>`}
    ${q ? `<button class="big" data-a="m">${t('Pokaż na mapie')}</button>` : ''}<div class="row"><button data-a="x">${t('Zamknij')}</button></div>`, { m: () => goto(q) });
}
function goto(q) { $('pals').close(); show('ride'); setUp(false); follow = false; M.fit([[q.lon - .004, q.lat - .003], [q.lon + .004, q.lat + .003]]); drawMarks(); }
let span = 'day'; function drawRank() {
  const el = $('pRank'); if (!el) return; const pick = x => x && (span === 'day' ? x.s && today(x.u) ? x.s : null : x.z?.days ? x.z : null);
  const a = [{ name: t('Ty'), me: true, s: pick(mine) }, ...pals.state().friends.map(f => ({ name: f.name, s: pick(pals.stats.get(f.id)) }))].filter(x => x.s).sort((a, b) => b.s.drop - a.s.drop);
  el.innerHTML = `<h2>${t('Ranking')}</h2><div class="seg">${[['day', 'Dziś'], ['season', 'Sezon']].map(([v, n]) => `<label><input type="radio" name="span" value="${v}" ${span === v ? 'checked' : ''} aria-label="${t(n)}"><span>${t(n)}</span></label>`).join('')}</div>
    ${a.length ? `<table><tr><th></th><th>${t('zjazdy')}</th><th>${t('w dół')}</th><th>${t('maks.')}</th></tr>${a.map((x, i) => `<tr ${x.me ? 'class="me"' : ''}><td><i>${i + 1}</i>${esc(x.name)}</td><td>${num(x.s.runs)}</td><td>${alt(x.s.drop)} ${U.h}</td><td>${kmh(x.s.max)}</td></tr>`).join('')}</table>` : `<p class="mut">${span === 'day' ? t('Dziś nikt jeszcze nie jeździł.') : t('Brak dni w tym sezonie.')}</p>`}`;
}
let boxed = 0; async function syncPals(box) {
  const s = pals.state(); if (!pals.on || document.hidden || (!s.friends.length && !s.me)) return; box ||= Date.now() - boxed > 60000; if (box) boxed = Date.now();
  const names = await pals.sync(box).catch(() => []); if (names.length) toast(t('Nowy znajomy: {0}', names.join(', '))); drawMarks(); if ($('pals').open) { drawList(); drawRank(); }
}
setInterval(() => { if (!S.saver || Date.now() - boxed > 60000) syncPals(); }, pals.EVERY); document.addEventListener('visibilitychange', () => { if (!document.hidden) syncPals(true); });
async function openPals() { if (!$('pals').open) $('pals').showModal(); drawPals(); tally().then(drawRank); syncPals(true); }
function drawPals() {
  const s = pals.state();
  $('plist').innerHTML = `<label class="opt"><span>${t('Twoje imię')}<small>${t('Tak zobaczą Cię znajomi.')}</small></span><input id="pName" maxlength="24" autocomplete="given-name" value="${esc(s.name)}"></label>
    <label class="opt r"><span>${t('Pokazuj mnie znajomym')}<small>${t('Tylko podczas nagrywania. Widzi to każdy, kto ma Twój link.')}</small></span><input class="sw" type="checkbox" role="switch" id="pLive" ${s.live ? 'checked' : ''}></label>
    <label class="opt r"><span>${t('Pokazuj też moje statystyki')}<small>${t('Dzień i sezon. Zostają widoczne po zakończeniu jazdy, pozycja znika.')}</small></span><input class="sw" type="checkbox" role="switch" id="pShare" ${s.stats ? 'checked' : ''} ${s.live ? '' : 'disabled'}></label>
    <button class="big" data-a="invite">${t('Zaproś znajomego')}</button>
    <form id="pForm"><input id="pLink" placeholder="${t('Wklej link od znajomego')}" aria-label="${t('Wklej link od znajomego')}" autocomplete="off" autocapitalize="off"><button>${t('Dodaj')}</button></form>
    <ul id="pFriends"></ul><div id="pRank"></div><p class="mut">${t('Pozycje są szyfrowane w telefonie, więc serwer nie wie, gdzie jesteście. Bez zasięgu zobaczysz ostatnie znane miejsce.')}</p>`; drawList(); drawRank();
}
function drawList() {
  const s = pals.state(), el = $('pFriends'); if (!el) return;
  el.innerHTML = (pals.offline() ? `<li class="mut">${t('Brak internetu, pozycje mogą być nieaktualne.')}</li>` : '') + (s.friends.map(f => `<li><button data-f="${f.id}"><i style="--c:${hue(f)}">${esc([...f.name][0]?.toUpperCase() ?? '?')}</i><span><b>${esc(f.name)}</b><small>${about(f)}</small></span></button><button class="x bad" data-d="${f.id}">${t('Usuń')}</button></li>`).join('') || `<li class="mut">${t('Nie masz jeszcze znajomych. Wyślij im swój link.')}</li>`);
}
const named = () => { pals.rename($('pName').value); if (pals.state().name) return true; toast('Najpierw wpisz swoje imię.'); $('pName').focus(); return false; };
$('pals').addEventListener('change', async e => {
  if (e.target.id === 'pName') { pals.rename(e.target.value); if (rec && !rec.paused) beam(); }
  if (e.target.name === 'span') { span = e.target.value; drawRank(); }
  if (e.target.id === 'pShare') { const v = e.target.checked; await tally(); await pals.setStats(v, rec && !rec.paused); await tally(); if (rec && !rec.paused && !native && rec.last) pals.send(rec.last, true); }
  if (e.target.id === 'pLive') { const v = e.target.checked; if (v && !named()) { e.target.checked = false; return; } if (v) await pals.me(); if (!v && native) await native('live', { url: '' }).catch(() => {}); await pals.live(v); $('pShare').disabled = !v; if (v && !(rec && !rec.paused)) { await tally(); pals.end(); } if (v && rec && !rec.paused) { beam(); if (!native && rec.last) pals.send(rec.last, true); } if (tab === 'ride') drawRide(); }
});
const BASE = () => native ? 'https://hubertszumera-lang.github.io/arlberg/' : location.origin + location.pathname;
$('pals').addEventListener('submit', e => { e.preventDefault(); const f = pals.parse($('pLink').value); if (!f) return toast('To nie jest link od znajomego.'); if (named()) join(f); });
$('pals').addEventListener('click', async e => {
  const b = e.target.closest('button')?.dataset; if (!b) return; if (b.a === 'close') return $('pals').close();
  if (b.a === 'invite' && named()) sendText(await pals.link(BASE()));
  if (b.f) person(b.f);
  if (b.d) { const f = pals.state().friends.find(f => f.id === b.d); if (f) dialog(`<h1>${t('Usunąć {0}?', esc(f.name))}</h1><p>${t('Ta osoba przestanie widzieć Twoją pozycję, a Twój stary link przestanie działać.')}</p><div class="row"><button data-a="n">${t('Zostaw')}</button><button data-a="y" class="bad">${t('Usuń')}</button></div>`, { y: async () => { if (native) await native('live', { url: '' }).catch(() => {}); await pals.remove(b.d); if (rec && !rec.paused) beam(); else { await tally(); pals.end(); } drawMarks(); drawList(); } }); }
});
async function join(f) { const r = await pals.add(f); toast(r === 'self' ? 'To Twój własny link.' : r === 'known' ? 'Ta osoba już jest na liście.' : t('Dodano: {0}', f.name)); if ($('pals').open) drawPals(); syncPals(true); }
// Otwarcie linku zaproszenia
function invited() {
  const f = pals.on && pals.parse(location.hash); if (!f) return; const url = location.href; history.replaceState(null, '', location.pathname + location.search);
  dialog(`<h1>${t('{0} zaprasza Cię do znajomych', esc(f.name))}</h1><p>${t('Zobaczycie się na mapie, gdy będziecie nagrywać i włączycie „Pokazuj mnie znajomym”.')}</p><label class="opt"><span>${t('Twoje imię')}</span><input id="iName" maxlength="24" value="${esc(pals.state().name)}"></label><button class="big" data-a="y">${t('Dodaj znajomego')}</button><div class="row"><button data-a="c">${t('Kopiuj link')}</button><button data-a="n">${t('Nie teraz')}</button></div><p class="mut">${t('Masz aplikację na ekranie początkowym? Skopiuj link i wklej go tam w Znajomych.')}</p>`,
    { y: async () => { pals.rename($('iName').value); await openPals(); if (named()) join(f); else $('pLink').value = url; }, c: () => copy(url) });
}
addEventListener('hashchange', invited); $('bPals').hidden = !pals.on; $('bPals').onclick = openPals;

// --- start
statics(); dress(); M.options(); show('ride'); invited(); syncPals(true);
loaded.catch(() => toast('Nie udało się wczytać mapy. Sprawdź połączenie.'));
store.days().then(async a => {
  const d = a.find(x => x.open); if (!d) return; const pts = await store.points(d.id), st = native ? await native('state').catch(() => null) : null, mine = st?.id === d.id, last = pts.at(-1) ?? (mine ? { t: d.start } : null);
  if (!last) return store.removeDay(d.id);
  const e = await envFor(d).catch(() => null), make = () => ({ day: { ...d, region: d.region ?? 'arlberg' }, env: e, placed: true, all: pts, buf: [], next: 0, ok: null, bad: 0, last: null, res: null });
  const go = () => { rec = make(); beam(); watchOn(); wake(true); drawRide(); };
  if (mine && st.on) return go();
  dialog(`<h1>${t('Nagranie zostało przerwane')}</h1><p>${t('{0}, ostatni punkt o {1}. Nic nie zginęło.', esc(date(d.start)), hm(last.t))}</p><button class="big" data-a="go">${t('Nagrywaj dalej')}</button><div class="row"><button data-a="end">${t('Zakończ ten dzień')}</button></div>`, { go, end: () => { rec = make(); stop(); } });
}).catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(r => {
  const w = r.installing; if (w && !navigator.serviceWorker.controller) w.onstatechange = () => { if (w.state === 'activated') toast('Mapa pobrana. Aplikacja działa bez internetu.'); };
}).catch(() => {});
