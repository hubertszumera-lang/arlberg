// Prowadzenie na mapie: dotknięcie punktu, podgląd drogi i wskazówki na żywo.
import * as nav from './nav.js';
import { S, set } from './settings.js';
import { t, speech } from './i18n.js';
import { U, num, alt, km, esc } from './fmt.js';
import { dist, toXY, project, setOrigin, near } from './geo.js';
import { native } from './native.js';
import { say, unlock } from './scene.js';
const graphs = new WeakMap(), FRESH = 3e5;
const ARROW = deg => `<svg viewBox="0 0 24 24" style="transform:rotate(${deg}deg)" aria-hidden="true"><path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/></svg>`, LIFT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7l18-3M12 5.5V10M6.5 10h11a2 2 0 0 1 2 2v5a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-5a2 2 0 0 1 2-2ZM4.5 15h15"/></svg>', CROSS = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', FLAG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 21V4M6 5h12l-3 4 3 4H6"/></svg>';

export function guide({ $, M, env, here, badge, toast, dur, sheet, watchOn, find, brief }) {
  const box = $('go'), bar = $('turn'), pin = document.createElement('div'), pin2 = document.createElement('div'); pin.className = 'goal-pin'; pin.innerHTML = '<svg viewBox="0 0 30 40"><path d="M15 39C8 28 2 22 2 14a13 13 0 0 1 26 0c0 8-6 14-13 25Z"/><circle cx="15" cy="14" r="5"/></svg>'; pin2.className = 'from-pin';
  const mk = M.marker(pin), mk2 = M.marker(pin2); let c = null, picking = false, on = null; // c: podgląd, on: jazda
  const lit = () => $('bGo').setAttribute('aria-pressed', !!(c || on)); // przycisk świeci, póki trwa wybór celu, podgląd albo prowadzenie
  const G = e => graphs.get(e) ?? graphs.set(e, nav.graph(e)).get(e), fresh = () => { const h = here(); return h && Date.now() - h.t < FRESH ? h : null; };
  const title = l => l.kind === 'w' ? t('przejście') : [l.ref, l.name].filter(Boolean).join(' ') || t(l.kind === 'l' ? 'wyciąg' : 'łącznik');
  const metres = d => S.unit === 'mi' ? t('{0} stóp', num(Math.max(50, Math.round(d * 3.28084 / 50) * 50))) : t('{0} metrów', num(Math.max(20, Math.round(d / 10) * 10)));
  const short = d => d < 1000 && S.unit !== 'mi' ? `${num(Math.max(0, Math.round(d / 10) * 10))} m` : S.unit === 'mi' && d < 300 ? `${num(Math.round(d * 3.28084 / 50) * 50)} ft` : km(d);
  const spoken = (n, d, l) => {
    if (!n) return t('Jesteś na miejscu.'); const w = n.kind === 'l' ? t('wyciąg {0}', n.name ?? '') : n.kind === 'w' ? t('przejdź kawałek') : n.ref || n.name ? t('trasa {0}', title(n)) : t('trasa bez nazwy');
    const s = `${n.kind === 'l' && Math.abs(n.turn) < 28 ? '' : `${t(nav.side(n.turn))}, `}${w.trim()}`; return l?.kind === 'l' ? t('Na górze {0}.', s) : d ? t('Za {0} {1}.', metres(d), s) : t('Teraz {0}.', s);
  };
  // Nazwa miejsca pod palcem
  function nameAt(p) {
    const e = env(); setOrigin(e.origin); const [x, y] = toXY(p.lon, p.lat), pick = (L, m) => { let b = null, d = m; for (const l of L) if (near(l, x, y, m)) { const k = project(l, x, y).d; if (k < d) { d = k; b = l; } } return b; };
    const l = pick(e.lifts, 35), q = pick(e.pistes, 45), named = (e.geo.points?.features ?? []).map(f => [dist(p, { lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }), f.properties]).sort((a, b) => a[0] - b[0])[0];
    if (named && named[0] < (named[1].k === 'town' ? 350 : 120)) return { text: named[1].name }; if (l?.name) return { text: l.name }; if (q && (q.ref || q.name)) return { html: badge(q), text: title(q), info: brief?.(q) }; return { text: t('Zaznaczony punkt') };
  }
  function open(p, name, info) { if (on || !env()) return; const n = name ? { text: name, info } : nameAt(p); c = { to: p, name: n, from: c?.choose ? null : c?.from ?? null }; lit(); picking = false; mk.setLngLat([p.lon, p.lat]).addTo(M.map); if (!fresh() && !c.from) watchOn(); calc(true); }
  // Wybór celu zaczyna się dopiero po przycisku „Prowadź”. Bez niego dotknięcie mapy nic nie robi.
  function choose() { if (on) stop(); if (c) close(); c = { choose: true }; lit(); sheet(true); box.hidden = false; if (!fresh()) watchOn(); box.innerHTML = `<header><div><b>${t('Dokąd prowadzić?')}</b><small>${t('Dotknij miejsca na mapie albo wpisz nazwę.')}</small></div><button data-g="x" aria-label="${t('Zamknij')}">${CROSS}</button></header><button class="find" data-g="find"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>${t('Trasa, numer lub wyciąg')}</button>`; }
  function tap(p) { if (on || !c || !(c.choose || picking)) return false; if (picking && !c.choose) { c.from = p; picking = false; mk2.setLngLat([p.lon, p.lat]).addTo(M.map); calc(true); } else open(p); return true; }
  function calc(fit) {
    const f = c.from ?? fresh(); c.r = f ? nav.route(G(env()), f, c.to, S.navMode) : null; c.live = !c.from; const ok = c.r && !c.r.error; M.way(ok ? nav.coords(c.r) : null); draw();
    if (fit) requestAnimationFrame(() => M.fit(ok ? nav.coords(c.r) : [[c.to.lon - .004, c.to.lat - .003], [c.to.lon + .004, c.to.lat + .003]]));
  }
  const step = l => `<li><i>${l.kind === 'l' ? LIFT : l.kind === 'w' ? ARROW(0) : ARROW(Math.max(-90, Math.min(90, Math.round(l.turn / 45) * 45)))}</i><span>${l.kind === 'p' ? badge(l) + (l.ref || l.name ? '' : t('łącznik')) : esc(title(l))}</span><small>${l.kind === 'l' ? `${num(Math.max(1, l.sec / 60))} min` : km(l.len)}</small></li>`;
  function draw() {
    sheet(true); box.hidden = false; const r = c.r, h = env().elev(c.to.lon, c.to.lat), pick = `<button data-g="pick">${t('Wybierz start na mapie')}</button>`;
    const err = r?.error && { start: t('Start jest daleko od tras w tym rejonie.'), end: t('Ten punkt jest daleko od tras i wyciągów.'), none: t('Nie ma stąd połączenia trasami i wyciągami. Może trzeba podjechać skibusem.') }[r.error];
    box.innerHTML = `<header><div><b>${c.name.html ?? esc(c.name.text)}</b><small>${h == null ? '' : `${alt(h)} ${U.h}`}</small></div><button data-g="x" aria-label="${t('Zamknij')}"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>${c.name.info ?? ''}
      ${picking ? `<p>${t('Dotknij na mapie miejsca, z którego ruszasz.')}</p>` : !r ? `<p>${t('Czekam na Twoją pozycję z GPS…')}</p><div class="row">${pick}</div>` : err ? `<p>${err}</p><div class="row">${pick}</div>` : `
      <dl><div><dt>${t('czas')}</dt><dd>${dur(r.sec * 1000)}</dd></div><div><dt>${t('dystans')}</dt><dd>${km(r.len)}</dd></div><div><dt>${t('w dół')}</dt><dd>${alt(r.down)} <small>${U.h}</small></dd></div><div><dt>${t('wyciągi')}</dt><dd>${r.legs.filter(l => l.kind === 'l').length}</dd></div></dl>
      <div class="seg">${[['blue', 'Łatwe trasy'], ['red', 'Bez czarnych'], ['all', 'Najszybciej']].map(([k, n]) => `<label><input type="radio" name="gmode" value="${k}" ${S.navMode === k ? 'checked' : ''} aria-label="${t(n)}"><span>${t(n)}</span></label>`).join('')}</div>
      <ol class="steps">${r.legs.map(step).join('')}</ol>${r.climb > 12 || r.foot > 250 ? `<p class="warn">${r.climb > 12 ? t('Bez podejścia się nie da: ok. {0} pieszo, {1} w górę.', short(r.foot), `${alt(r.climb)} ${U.h}`) : t('Kawałek płaski do przejścia: ok. {0}.', short(r.foot))}</p>` : ''}${r.legs.some(l => l.c === 'black' || l.c === 'route') ? `<p class="warn">${t('Na tej drodze jest czarna trasa albo skiroute. Inaczej się nie da lub jest dużo dalej.')}</p>` : ''}
      ${c.live ? `<button class="big" data-g="go">${t('Ruszaj')}</button><div class="links"><button data-g="again">${t('Zmień cel')}</button></div>` : `<div class="row"><button data-g="mine">${t('Licz od mojej pozycji')}</button></div>`}<p class="mut fine">${t('Mapa nie wie, co jest dziś otwarte. Sprawdź tablice w ośrodku.')}${r.off > 60 ? ` ${t('Droga kończy się {0} od punktu.', short(r.off))}` : ''}</p>`}`;
  }
  box.onclick = e => { const g = e.target.closest('[data-g]')?.dataset.g; if (g === 'x') close(); if (g === 'find') find(); if (g === 'again') choose(); if (g === 'pick') { picking = true; draw(); } if (g === 'mine') { c.from = null; mk2.remove(); watchOn(); calc(true); } if (g === 'go') start(); };
  box.onchange = e => { if (e.target.name === 'gmode') { set('navMode', e.target.value); if (c && !c.choose) calc(false); } };
  function close() { M.focus(null); c = null; lit(); picking = false; box.hidden = true; box.innerHTML = ''; mk.remove(); mk2.remove(); M.way(null); sheet(false); }

  // --- na żywo
  const speak = s => { if (!S.navVoice) return; if (native) native('say', { text: s, lang: speech() }).catch(() => {}); else say(s, speech()); };
  const arm = () => { on.cues = nav.cues(on.r, spoken); on.next = 0; if (native) native('cues', { list: S.navVoice ? on.cues.map(({ lat, lon, r, s }) => ({ lat, lon, r, s })) : [], lang: speech() }).catch(() => {}); };
  function start() { M.focus(null); unlock(S.navVoice); const r = c.r, to = c.to, name = c.name.text; box.hidden = true; box.innerHTML = ''; sheet(false); c = null; on = { r, to, name, m: 0, bad: 0, badT: 0, calc: Date.now() }; lit(); arm(); watchOn(); const f = r.legs[0]; speak(f.kind === 'l' ? t('Zacznij: {0}.', t('wyciąg {0}', f.name ?? '').trim()) : t('Zacznij: {0}.', f.ref || f.name ? t('trasa {0}', title(f)) : t('jedź w dół'))); const h = fresh(); if (h) pos(h); else paint(); }
  function stop() { if (!on) return; on = null; lit(); bar.hidden = true; mk.remove(); M.way(null); if (native) native('cues', { list: [] }).catch(() => {}); }
  function reroute(p) {
    on.calc = Date.now(); const r = nav.route(G(env()), p, on.to, S.navMode); if (r.error) { on.lost = true; return paint(); }
    on.lost = false; on.r = r; on.m = 0; on.bad = 0; arm(); speak(t('Zmieniam drogę.')); M.way(nav.coords(r)); paint();
  }
  function pos(p) {
    if (c && !c.choose && !on && !c.from && !picking && (!c.r || c.r.error === 'start') && (p.acc ?? 0) < 80 && !(c.tried > Date.now() - 5000)) { c.tried = Date.now(); calc(!c.r); return; }
    if (!on || !env()) return; setOrigin(env().origin); const acc = Math.min(p.acc ?? 10, 60), q = nav.locate(on.r, p.lon, p.lat, on.m), end = on.r.len - q.m;
    if (q.d < 50 + acc) { on.bad = 0; on.badT = 0; on.lost = false; on.m = Math.max(q.m, on.m - 80); } else { on.bad++; on.badT ||= p.t; if (on.bad >= 3 && p.t - on.badT > 6000 && Date.now() - on.calc > 12000) return reroute(p); }
    while (on.next < on.cues.length - 1 && on.cues[on.next].m < on.m - 70) on.next++; // przerwa w GPS
    if (!native) for (let i = on.next; i < Math.min(on.cues.length, on.next + 3); i++) if (dist(p, on.cues[i]) < on.cues[i].r + Math.min(acc, 20)) { on.next = i + 1; speak(on.cues[i].s); break; }
    if (end < 35 && q.d < 60 + acc) { toast(t('Jesteś na miejscu.')); if (!native && on.next < on.cues.length) speak(t('Jesteś na miejscu.')); const name = on.name; stop(); return name; }
    if (Math.abs(on.m - (on.drawn ?? -99)) > 15) { on.drawn = on.m; M.way(nav.coords(on.r, on.m)); } paint();
  }
  function paint() {
    const r = on.r, i = nav.legAt(r, on.m), l = r.legs[i], n = r.legs[i + 1], d = l.to - on.m, w = nav.left(r, on.m); bar.hidden = false;
    bar.innerHTML = on.lost ? `<i>${FLAG}</i><div><b>${t('Poza trasą')}</b><span>${t('Wróć na trasę lub do wyciągu.')}</span></div><button data-t="x" aria-label="${t('Koniec prowadzenia')}">${CROSS}</button>` : `<i>${!n ? FLAG : n.kind === 'l' ? LIFT : ARROW(Math.max(-160, Math.min(160, n.turn)))}</i><div><b>${short(d)}</b><span>${!n ? esc(on.name) : `${n.kind === 'p' ? `${t(nav.side(n.turn))} ${badge(n)}${n.ref || n.name ? '' : t('łącznik')}` : esc(title(n))}`}</span><small>${l.kind === 'l' ? `${t('jedziesz: {0}', esc(title(l)))}, ` : ''}${t('zostało {0}, {1}', dur(w.sec * 1000), km(w.len))}</small></div><button data-t="x" aria-label="${t('Koniec prowadzenia')}">${CROSS}</button>`;
  }
  bar.onclick = e => { if (e.target.closest('[data-t]')) stop(); };
  return { tap, choose, open, get choosing() { return !!c?.choose; }, close, pos, stop, get card() { return !!c; }, get on() { return !!on; }, revoice: () => on && arm(), retitle: () => { if (on) { arm(); paint(); } } };
}
