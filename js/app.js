import { createMap } from './map.js';
import { analyze, accept, parseGPX, toGPX } from './track.js';
import { makeLine, makeElev, project, near, toXY } from './geo.js';
import { profile } from './profile.js';
import { native, fromNative } from './native.js';
import * as store from './store.js';
import { num, kmh, km, hm, date, dur, esc, plural } from './fmt.js';

const $ = id => document.getElementById(id), wide = matchMedia('(min-width:800px)');
const pad = () => wide.matches ? { left: 440, right: 80, top: 40, bottom: 40 } : { left: 24, right: 70, top: 80, bottom: $('sheet').classList.contains('up') ? 60 : $('sheet').offsetHeight + 34 };
const M = createMap('map', pad);
let env = null, tab = 'ride', view = null, rec = null, watch = null, here = null, lock = null, follow = true, picked = -1;

const json = f => fetch(`data/${f}`).then(r => { if (!r.ok) throw new Error(f); return r.json(); });
const loaded = Promise.all([json('elev.json'), fetch('data/elev.bin').then(r => r.arrayBuffer()), json('lifts.geojson'), json('pistes.geojson')])
  .then(([m, b, l, p]) => env = { elev: makeElev(m, new Int16Array(b)), lifts: l.features.map(makeLine), pistes: p.features.map(makeLine), geo: { lifts: l.features, pistes: p.features } });

let tt; const toast = s => { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3500); };
const dialog = (html, acts = {}) => { $('msgBody').innerHTML = html; $('msgBody').onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a) { $('msg').close(); acts[a]?.(); } }; if (!$('msg').open) $('msg').showModal(); };
const badge = p => p.off ? '<span class="p">poza trasą</span>' : `<span class="p ${p.c}">${p.ref ? `<i>${esc(p.ref)}</i>` : '<i>&nbsp;</i>'}${esc(p.name ?? '')}</span>`;
const stats = (...a) => `<dl>${a.map(([l, v, u]) => `<div><dt>${l}</dt><dd>${v}${u ? ` <small>${u}</small>` : ''}</dd></div>`).join('')}</dl>`;

// --- zakładki
function show(t) {
  tab = t; for (const s of ['ride', 'day', 'hist']) $(s).hidden = s !== t;
  document.querySelectorAll('nav button').forEach(b => b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (t === 'ride') { M.focus(null); drawRide(); M.track(rec?.res ?? null); $('legend').hidden = !rec?.res?.segs.length; if (here) M.me(here, true); else M.me(null); }
  if (t === 'day') drawDay(true); if (t === 'hist') drawHist();
}
document.querySelector('nav').onclick = e => { const t = e.target.dataset.tab; if (t) show(t); };
const setUp = on => $('sheet').classList.toggle('up', on);
{ let y0 = null, moved = false; const g = $('grip');
  g.onpointerdown = e => { y0 = e.clientY; moved = false; g.setPointerCapture(e.pointerId); };
  g.onpointermove = e => { if (y0 != null && Math.abs(e.clientY - y0) > 24) { moved = true; setUp(e.clientY < y0); y0 = null; } };
  g.onclick = () => { if (!moved) setUp(!$('sheet').classList.contains('up')); moved = false; }; }

// --- jazda
function drawRide() {
  const el = $('ride');
  if (!rec) {
    el.innerHTML = `<h1>Ski Arlberg</h1><p class="mut">Nagraj dzień: prędkość, zjazdy i trasy na mapie. Dane zostają w tym telefonie.</p>
      <button class="big" data-a="start">Zacznij nagrywać</button>
      <div class="row"><button data-a="gpx">Wczytaj GPX</button><button data-a="demo">Przykładowy dzień</button></div>`; return;
  }
  const r = rec.res?.stats, p = rec.last, stale = !p || Date.now() - p.t > 15000;
  el.innerHTML = `<div class="live"><b>${rec.paused || stale ? '–' : kmh(p.spd ?? 0)}</b><span>km/h</span><div>${rec.paused ? 'Pauza' : stale ? 'Szukam GPS…' : rec.where ?? ''}<br><span class="mut" style="font-size:15px">${p?.alt != null || rec.h ? `${num(rec.h ?? p.alt)} m n.p.m.` : ''}</span></div></div>
    ${stats(['zjazdy', num(r?.runs ?? 0)], ['w dół', num(r?.drop ?? 0), 'm'], ['dystans', num((r?.dist ?? 0) / 1000, 1), 'km'], ['maks.', kmh(r?.max ?? 0), 'km/h'])}
    ${native ? '<p class="warn">Możesz zablokować telefon i schować go do kieszeni. Nagrywanie trwa dalej.</p>' : '<button class="big" data-a="pocket">Schowaj do kieszeni</button>'}
    <div class="row"><button data-a="pause">${rec.paused ? 'Wznów' : 'Pauza'}</button><button data-a="stop">Zakończ dzień</button></div>
    <p class="mut">${native ? 'Nie zamykaj aplikacji przesunięciem w górę, bo to kończy pomiar.' : 'Nie blokuj telefonu bocznym przyciskiem, bo iPhone zatrzyma wtedy GPS.'}</p>`;
}
$('ride').onclick = e => ({ start, gpx: () => $('file').click(), demo, pocket, pause, stop: askStop })[e.target.closest('[data-a]')?.dataset.a]?.();

const GEO = { 1: 'Brak zgody na lokalizację. Włącz ją w Ustawieniach telefonu dla tej aplikacji lub Safari i spróbuj ponownie.', 2: 'Telefon nie może teraz ustalić pozycji.', 3: 'GPS nie odpowiada. Wyjdź na otwartą przestrzeń.' };
const toPoint = g => ({ t: g.timestamp > 1e12 ? Math.round(g.timestamp) : Date.now(), lat: g.coords.latitude, lon: g.coords.longitude, acc: g.coords.accuracy, spd: g.coords.speed, alt: g.coords.altitude });
function denied() {
  watchOff(); if (rec && !rec.all.length) { store.removeDay(rec.day.id).catch(() => {}); rec = null; wake(false); closePocket(); } else if (rec) rec.paused = true;
  if (tab === 'ride') drawRide(); dialog(`<h1>Lokalizacja wyłączona</h1><p>${GEO[1]}</p><button class="big" data-a="x">OK</button>`);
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
async function wake(on) { if (native) return; try { if (on && !lock) { lock = await navigator.wakeLock.request('screen'); lock.onrelease = () => lock = null; } else if (!on) { await lock?.release(); lock = null; } } catch { if (on) toast('Ustaw w telefonie autoblokadę na „Nigdy”, żeby ekran nie zgasł.'); } }

function whereAmI() {
  const a = rec.all, p = a.at(-1); if (!env || !p) return ''; const [x, y] = toXY(p.lon, p.lat); let i = a.length - 1; while (i > 0 && p.t - a[i].t < 25000) i--;
  const h = q => env.elev(q.lon, q.lat) ?? q.alt ?? 0, up = h(p) - h(a[i]); rec.h = h(p);
  const best = (L, m) => { let b = null, d = m; for (const l of L) if (near(l, x, y, m)) { const k = project(l, x, y).d; if (k < d) { d = k; b = l; } } return b; };
  const lift = up > 8 && best(env.lifts, 35); if (lift) return `<b style="font:600 18px Barlow">${esc(lift.name ?? 'Wyciąg')}</b>`;
  const P = best(env.pistes, 45); return P && (P.ref || P.name) ? badge(P) : '';
}
function onPos(p, quiet = false) {
  here = p; if (tab === 'ride' && !quiet) { M.me(p, true); if (follow && (rec || watch != null)) M.follow(p); }
  if (!rec || rec.paused) return;
  const prev = rec.all.at(-1);
  if (p.spd == null && prev && p.t > prev.t) { const [a, b] = [toXY(prev.lon, prev.lat), toXY(p.lon, p.lat)]; p.spd = null; p.calc = Math.hypot(a[0] - b[0], a[1] - b[1]) / ((p.t - prev.t) / 1000); }
  const { calc, ...clean } = p;
  if (prev && p.t <= prev.t) return;
  rec.all.push(clean); rec.buf.push(clean);
  if (accept(rec.ok, p) || ++rec.bad >= 5) rec.ok = clean, rec.bad = 0, rec.last = { ...clean, spd: p.spd ?? Math.min(calc ?? 0, 40) };
  if (quiet) { rec.next = 0; return; }
  rec.where = whereAmI(); if (rec.buf.length >= 10) flush();
  const now = performance.now(); if (now > rec.next && env) { rec.res = analyze(rec.all, env); rec.next = performance.now() + Math.max(5000, (performance.now() - now) * 30); if (tab === 'ride' && $('pocket').hidden) { M.track(rec.res); $('legend').hidden = !rec.res.segs.length; } }
  paint();
}
function paint() {
  if (!rec) return; if (tab === 'ride') drawRide();
  if (!$('pocket').hidden) { const s = rec.res?.stats, p = rec.last, stale = !p || Date.now() - p.t > 15000; $('pSpeed').textContent = stale ? '–' : kmh(p.spd ?? 0); $('pState').textContent = stale ? 'Szukam GPS…' : 'Nagrywam'; $('pStats').textContent = s ? `${s.runs} ${plural(s.runs, 'zjazd', 'zjazdy', 'zjazdów')}, maks. ${kmh(s.max)} km/h` : ''; }
}
setInterval(() => { if (rec && !rec.paused) paint(); }, 5000);
async function flush() {
  if (!rec?.buf.length) return; const r = rec, b = r.buf; r.buf = [];
  try { await store.addPoints(r.day.id, b); } catch { r.buf = [...b, ...r.buf]; if (!r.warned) { r.warned = true; toast('Nie mogę zapisać danych w telefonie. Zwolnij miejsce.'); } }
}
async function start() {
  if (rec) return; if (native) watchOff(); const day = { id: `d${Date.now()}`, start: Date.now(), open: true };
  rec = { day, all: [], buf: [], next: 0, ok: null, bad: 0, last: null, res: null }; here = null; follow = true; watchOn(); wake(true); drawRide(); navigator.storage?.persist?.().catch(() => {});
  try { await store.saveDay(day); } catch { toast('Tryb prywatny: dzień nie zapisze się po zamknięciu.'); }
}
async function pause() { if (native && !rec.paused) { await poll(); watchOff(); } if (!rec) return; rec.paused = !rec.paused; rec.last = null; flush(); if (rec.paused) wake(false); else { watchOn(); wake(true); } drawRide(); }
function askStop() { dialog('<h1>Zakończyć dzień?</h1><p>Nagranie zapisze się w historii.</p><button class="big" data-a="y">Zakończ i pokaż dzień</button><div class="row"><button data-a="n">Nagrywaj dalej</button></div>', { y: stop }); }
async function stop() {
  const r = rec; if (!r) return; if (native && !r.paused) await poll(); await flush(); await loaded.catch(() => {}); rec = null; watchOff(); wake(false); here = null;
  if (r.all.length < 2) { await store.removeDay(r.day.id).catch(() => {}); toast('Za mało danych GPS, nic nie zapisano.'); return show('ride'); }
  const res = analyze(r.all, env), day = { ...r.day, open: false, end: r.all.at(-1).t, stats: res.stats };
  await store.saveDay(day).catch(() => toast('Nie udało się zapisać dnia.')); view = { day, raw: r.all, ...res }; picked = -1; show('day');
}
// wygaszenie, powrót, awaria
document.addEventListener('visibilitychange', () => { if (!rec) return; if (document.hidden) flush(); else if (!rec.paused) { if (native) return poll(); wake(true); watchOff(); watchOn(); } });
addEventListener('pagehide', flush);

// --- kieszeń
function pocket() { $('pocket').hidden = false; wake(true); paint(); }
function closePocket() { $('pocket').hidden = true; $('pHold').classList.remove('on'); }
{ let h; const b = $('pHold'), off = () => { clearTimeout(h); b.classList.remove('on'); };
  b.onpointerdown = e => { e.preventDefault(); b.classList.add('on'); h = setTimeout(() => { closePocket(); M.track(rec?.res ?? null); drawRide(); }, 1500); };
  b.onpointerup = b.onpointercancel = b.onpointerleave = off; b.oncontextmenu = e => e.preventDefault();
  b.onkeydown = e => { if (e.key === 'Enter') closePocket(); }; $('pocket').addEventListener('touchmove', e => e.preventDefault(), { passive: false }); }

// --- dzień
const coords = (a, b) => view.pts.slice(a, b + 1).map(p => [p.lon, p.lat]);
async function drawDay(fit) {
  const el = $('day');
  if (!view) { const d = (await store.days().catch(() => [])).find(d => !d.open); if (d) { await openDay(d); return; } }
  if (!view) { M.track(null); $('legend').hidden = true; el.innerHTML = `<h1>Jeszcze bez śladu</h1><p class="mut">Nagraj dzień, wczytaj plik GPX (na przykład z zegarka) albo obejrzyj przykład.</p><div class="row"><button data-a="gpx">Wczytaj GPX</button><button data-a="demo">Przykładowy dzień</button></div>`; return; }
  const { day, segs, stats: s, pts } = view; M.track(view); M.me(null); $('legend').hidden = false; if (fit) { M.focus(null); picked = -1; M.fit(pts.map(p => [p.lon, p.lat])); }
  el.innerHTML = `<div><h1>${day.demo ? 'Przykładowy dzień' : esc(date(day.start))}</h1><p class="mut">${day.demo ? 'Symulacja na prawdziwych trasach' : `${hm(s.t0)}–${hm(s.t1)}`}, ${s.runs} ${plural(s.runs, 'zjazd', 'zjazdy', 'zjazdów')}</p></div>
    ${stats(['maks.', kmh(s.max), 'km/h'], ['w dół', num(s.drop), 'm'], ['dystans', num(s.dist / 1000, 1), 'km'], ['w ruchu', dur(s.ski)])}
    ${s.gaps ? `<p class="warn">${s.gaps} ${plural(s.gaps, 'przerwa', 'przerwy', 'przerw')} w sygnale GPS. W tym czasie prędkość nie była mierzona.</p>` : ''}
    <div class="prof"></div>
    ${segs.length ? '' : '<p class="mut">W tym śladzie nie ma zjazdów.</p>'}
    <ol class="tl">${segs.map((g, i) => g.type === 'run'
      ? `<li><button data-i="${i}" aria-pressed="${i === picked}"><time>${hm(g.t0)}</time><span>${g.pistes.map(badge).join('') || 'Zjazd'}</span><b>${kmh(g.max)} km/h</b><small>${km(g.dist)}, ${num(g.drop)} m w dół, ${dur(g.t1 - g.t0)}, średnio ${kmh(g.avg)} km/h</small></button></li>`
      : `<li class="l"><button data-i="${i}" aria-pressed="${i === picked}"><time>${hm(g.t0)}</time><span>${esc(g.name ?? 'Wyciąg')}${g.down ? ' (w dół)' : ''}</span><span>${dur(g.t1 - g.t0)}</span></button></li>`).join('')}</ol>
    <div class="row"><button data-a="export">Zapisz GPX</button>${day.demo ? '' : '<button data-a="del">Usuń dzień</button>'}</div>`;
  profile(el.querySelector('.prof'), view, p => M.me(p));
}
$('day').onclick = e => {
  const a = e.target.closest('[data-a]')?.dataset.a, b = e.target.closest('[data-i]');
  if (a) ({ gpx: () => $('file').click(), demo, export: exportGPX, del: askDel })[a]?.();
  if (b) {
    const i = +b.dataset.i, on = picked !== i; picked = on ? i : -1; $('day').querySelectorAll('[data-i]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.i === picked));
    const c = on ? coords(view.segs[i].a, view.segs[i].b) : view.pts.map(p => [p.lon, p.lat]); if (on) setUp(false); M.focus(on ? [c] : null); M.fit(c);
  }
};
async function openDay(d) { await loaded; const raw = await store.points(d.id); view = { day: d, raw, ...analyze(raw, env) }; show('day'); }
function askDel() { const d = view.day; dialog('<h1>Usunąć ten dzień?</h1><p>Tego nie da się cofnąć.</p><div class="row"><button data-a="n">Zostaw</button><button data-a="y" style="color:var(--sos)">Usuń</button></div>', { y: async () => { await store.removeDay(d.id); view = null; M.focus(null); show('hist'); } }); }
async function exportGPX() {
  const d = view.day, day = new Date(d.start), iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  const f = new File([toGPX(view.raw, `Ski Arlberg ${iso}`)], `arlberg-${iso}.gpx`, { type: 'application/gpx+xml' });
  if (!native) try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; }
  if (native) return native('share', { name: f.name, text: await f.text() }).catch(() => toast('Nie udało się zapisać pliku.'));
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}
$('file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const raw = parseGPX(await f.text()); await loaded; const res = analyze(raw, env); if (res.pts.length < 2) throw new Error('W tym pliku jest za mało punktów.');
    const day = { id: `g${raw[0].t}`, start: raw[0].t, end: raw.at(-1).t, open: false, stats: res.stats };
    try { await store.removeDay(day.id); await store.addPoints(day.id, raw); await store.saveDay(day); } catch { toast('Nie udało się zapisać dnia w telefonie.'); }
    view = { day, raw, ...res }; show('day');
  } catch (err) { dialog(`<h1>Nie udało się wczytać</h1><p>${esc(err.message)}</p><button class="big" data-a="x">OK</button>`); }
};
async function demo() {
  try { const [a] = await Promise.all([json('demo.json'), loaded]), t = new Date(); t.setHours(8, 45, 0, 0);
    const raw = a.map(p => ({ t: +t + p[0] * 1000, lat: p[1], lon: p[2], acc: p[3], spd: p[4], alt: p[5] })); view = { day: { id: 'demo', demo: true, start: +t }, raw, ...analyze(raw, env) }; show('day');
  } catch { toast('Nie udało się wczytać danych mapy.'); }
}

// --- historia
async function drawHist() {
  const el = $('hist'), d = (await store.days().catch(() => [])).filter(d => !d.open && d.stats);
  if (!d.length) { el.innerHTML = '<h1>Historia</h1><p class="mut">Tu pojawią się zapisane dni i rekordy.</p>'; return; }
  const sum = k => d.reduce((s, x) => s + x.stats[k], 0);
  el.innerHTML = `<h1>Historia</h1>${stats([plural(d.length, 'dzień', 'dni', 'dni'), d.length], ['zjazdy', num(sum('runs'))], ['w dół', num(sum('drop')), 'm'], ['rekord', kmh(Math.max(...d.map(x => x.stats.max))), 'km/h'])}
    <ul class="days">${d.map(x => `<li><button data-id="${esc(x.id)}"><b>${esc(date(x.start))}</b><span class="mut">${x.stats.runs} ${plural(x.stats.runs, 'zjazd', 'zjazdy', 'zjazdów')}, ${num(x.stats.drop)} m w dół, maks. ${kmh(x.stats.max)} km/h</span></button></li>`).join('')}</ul>`;
  el.onclick = e => { const x = d.find(x => x.id === e.target.closest('[data-id]')?.dataset.id); if (x) openDay(x); };
}

// --- narzędzia mapy
$('b3d').onclick = () => { const on = !M.is3D; $('b3d').setAttribute('aria-pressed', on); M.set3D(on); };
$('bMe').onclick = () => { follow = true; if (tab !== 'ride') show('ride'); if (here) M.follow(here); else { watchOn(); toast('Szukam Twojej pozycji…'); } };
M.map.on('dragstart', () => follow = false);
$('bSos').onclick = () => {
  const h = here ?? rec?.last, old = h && Math.round((Date.now() - h.t) / 60000);
  dialog(`<h1>Pomoc na stoku</h1><div><a href="tel:140">Ratownictwo górskie <span>140</span></a><a href="tel:112">Numer alarmowy <span>112</span></a></div>
    <p>${h ? `Twoja pozycja${old > 1 ? ` (sprzed ${old} min)` : ''}:<br><span class="sel">${h.lat.toFixed(5)}, ${h.lon.toFixed(5)}</span>` : 'Pozycja nieznana. Dotknij strzałki na mapie, żeby ją ustalić.'}</p><button class="big" data-a="x" style="background:#e9eff3;color:inherit">Zamknij</button>`);
};
$('bSearch').onclick = async () => { $('search').showModal(); $('q').value = ''; await loaded.catch(() => {}); find(); };
let hits = [];
function find() {
  if (!env) return; const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').toLowerCase(), q = norm($('q').value.trim()), g = new Map();
  for (const [k, F] of [['l', env.geo.lifts], ['p', env.geo.pistes]]) for (const f of F) { const p = f.properties; if (!p.name && !p.ref) continue; const id = `${k}|${p.ref ?? ''}|${p.name ?? ''}`; (g.get(id) ?? g.set(id, { k, ...p, lines: [] }).get(id)).lines.push(f.geometry.coordinates); }
  hits = [...g.values()].filter(x => !q || norm(x.name).includes(q) || norm(x.ref).startsWith(q)).sort((a, b) => (norm(b.ref) === q) - (norm(a.ref) === q) || (a.k > b.k ? 1 : a.k < b.k ? -1 : 0) || (parseInt(a.ref) || 999) - (parseInt(b.ref) || 999) || norm(a.name).localeCompare(norm(b.name))).slice(0, 60);
  $('found').innerHTML = hits.map((x, i) => `<li><button data-i="${i}">${x.k === 'l' ? `<span>${esc(x.name)}</span><span class="mut">wyciąg</span>` : `${badge(x)}<span class="mut">${{ blue: 'łatwa', red: 'średnia', black: 'trudna', route: 'skiroute' }[x.c] ?? ''}</span>`}</button></li>`).join('') || '<li class="mut" style="padding:14px 0">Nic nie znaleziono.</li>';
}
$('q').oninput = find;
$('found').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const x = hits[b.dataset.i]; $('search').close(); follow = false; setUp(false); M.focus(x.lines); M.fit(x.lines.flat()); };

// --- start
show('ride');
loaded.catch(() => toast('Nie udało się wczytać mapy. Sprawdź połączenie.'));
store.days().then(async a => {
  const d = a.find(x => x.open); if (!d) return; const pts = await store.points(d.id), st = native ? await native('state').catch(() => null) : null, mine = st?.id === d.id, last = pts.at(-1) ?? (mine ? { t: d.start } : null);
  if (!last) return store.removeDay(d.id);
  const make = () => ({ day: d, all: pts, buf: [], next: 0, ok: null, bad: 0, last: null, res: null });
  const go = () => { rec = make(); watchOn(); wake(true); drawRide(); };
  if (mine && st.on) return go();
  dialog(`<h1>Nagranie zostało przerwane</h1><p>${esc(date(d.start))}, ostatni punkt o ${hm(last.t)}. Nic nie zginęło.</p><button class="big" data-a="go">Nagrywaj dalej</button><div class="row"><button data-a="end">Zakończ ten dzień</button></div>`, { go, end: () => { rec = make(); stop(); } });
}).catch(() => {});
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(r => {
  const w = r.installing; if (w && !navigator.serviceWorker.controller) w.onstatechange = () => { if (w.state === 'activated') toast('Mapa pobrana. Aplikacja działa bez internetu.'); };
}).catch(() => {});
