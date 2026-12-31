// Wyścig z duchem w aplikacji: karta na ekranie Jazda, znaczniki na mapie, głos i wyzwania dla znajomych.
import * as gh from './ghost.js';
import { S } from './settings.js';
import { t, plu, speech } from './i18n.js';
import { num, km, ms, esc } from './fmt.js';
import { native } from './native.js';
import { say } from './scene.js';
import { snow } from './anim.js';
const FACE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20.5V11a7 7 0 0 1 14 0v9.5l-2.4-1.9-2.2 1.9-2.4-1.9-2.4 1.9-2.2-1.9z"/><circle class="f" cx="9.7" cy="11" r="1.3"/><circle class="f" cx="14.3" cy="11" r="1.3"/></svg>';
const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', sec = d => `${d < 0 ? '−' : '+'}${num(Math.abs(d) / 1000, 1)} s`;
export function chase({ M, dialog, toast, share, me, trace, redraw, buzz, pocket }) {
  let R = null, last = null, shown = false; const pin = cls => { const n = document.createElement('div'); n.className = cls; n.innerHTML = `<i>${FACE}</i>`; return M.marker(n); }, start = pin('gh gh-s'), run = pin('gh gh-r');
  const words = () => {
    const g = gh.state().g, own = !g?.who, s = n => `${n} ${plu(n, 'sekunda')}`, list = k => Array.from({ length: 61 }, (_, n) => t(k, s(n))); return { go: own ? t('Start. Goń ducha.') : t('Start. Ścigasz się z: {0}.', g.who), even: t('Łeb w łeb.'), ahead: list('Przewaga: {0}.'), behind: list('Strata: {0}.'), lead: t('Wyprzedzasz ducha.'), lag: t('Duch Cię wyprzedził.'), win: list('Meta. Wygrywasz. Przewaga: {0}.'), lose: list('Meta. Strata: {0}.'), tie: t('Meta. Remis.'), lost: t('Koniec wyścigu, to inna trasa.') };
  };
  // Ten sam wybór zdania robi Swift (Ghost.line).
  const line = (e, w) => { const n = Math.min(60, Math.round(Math.abs(e.d) / 1000)); return e.what === 'mark' ? n ? w[e.d < 0 ? 'ahead' : 'behind'][n] : w.even : e.what === 'end' ? n ? w[e.d < 0 ? 'win' : 'lose'][n] : w.tie : w[e.what]; };
  function push() { if (!native) return; const g = gh.state().g; native('ghost', g ? { id: `${g.id}|${speech()}|${S.ghostVoice}`, pts: g.pts, lang: speech(), say: S.ghostVoice ? words() : {} } : { id: '', pts: [] }).catch(() => {}); }
  function load() { const g = gh.state().g; R = g ? gh.race(g.pts) : null; last = null; run.remove(); start.remove(); if (g) start.setLngLat([g.pts[0][1], g.pts[0][0]]).addTo(M.map); push(); }
  function set(g) { const x = gh.arm(g); load(); redraw(); return x; }
  function drop() { gh.clear(); load(); redraw(); }
  function step(p, quiet = false) {
    if (!R) return; const e = R.step(p); if (R.on && !quiet) { run.setLngLat(R.ghost(p.t)); if (!shown) { run.addTo(M.map); shown = true; } } else if (!R.on && shown) { run.remove(); shown = false; } if (!e) return;
    if (!native && !quiet && S.ghostVoice) say(line(e, words()), speech()); if (e.what !== 'end') { if (!quiet && e.what === 'lost') toast('Koniec wyścigu, to inna trasa.'); return; }
    const pts = gh.redo(e, trace()), r = gh.result(e, pts); last = { d: e.d, ms: e.ms }; if (!r) return; if (r.next) { const keep = last; load(); last = keep; } if (quiet) return; buzz(); toast(r.win ? t('Meta! Wygrywasz: {0}', sec(e.d)) : t('Meta! Strata: {0}', sec(e.d))); if (r.win && !pocket()) snow(document.body);
  }
  const box = g => `<b>${esc(g.name || t('Zjazd'))}</b><small>${g.who ? `${t('Duch: {0}', esc(g.who))}, ` : ''}${ms(g.dur)}, ${km(g.len)}</small>`;
  function card() {
    const { g, res, mine } = gh.state(); if (!g) return ''; if (R.on) return `<div class="chase on ${R.d < 0 ? 'y' : 'n'}"><i>${FACE}</i><div><b>${sec(R.d)}</b><small>${R.d < 0 ? t('przed duchem') : t('za duchem')}</small></div><div class="bar"><i style="width:${Math.min(100, R.at / R.c.len * 100).toFixed(0)}%"></i></div></div>`;
    const z = res.at(-1), best = res.length ? Math.min(...res.map(x => x.d)) : null; return `<div class="chase"><i>${FACE}</i><div>${box(g)}<small>${z ? `${t('Ostatnio: {0}', sec(z.d))}${res.length > 1 ? `, ${t('najlepiej: {0}', sec(best))}` : ''}` : t('Wyścig ruszy sam na starcie trasy.')}</small></div><button data-a="gx" aria-label="${t('Usuń ducha')}">${X}</button>${mine ? `<button class="wide" data-a="gd">${t('Rzuć wyzwanie znajomemu')}</button>` : ''}</div>`;
  }
  const safe = () => `<p class="mut fine">${t('Ścigaj się tylko na pustej trasie i tak, żeby zawsze móc się zatrzymać.')}</p>`;
  function ready(g) { set(g); dialog(`<h1>${t('Duch gotowy')}</h1><div class="chase"><i>${FACE}</i><div>${box(gh.state().g)}</div></div><p>${t('Włącz nagrywanie i rusz z tego samego miejsca. Wyścig zacznie się sam, a telefon powie, ile masz przewagi.')}</p>${safe()}<button class="big" data-a="x">OK</button>`); }
  function dare(g) { const url = `#${gh.encode({ ...g, who: me() })}`, len = gh.course(g.pts); share(t('Rzuć wyzwanie'), url, t('Pobijesz mój czas? {0}: {1}. Ścigaj się z moim duchem w aplikacji Arlberg:', g.name || t('Zjazd'), ms(len.dur)), `<div class="chase"><i>${FACE}</i><div>${box({ ...g, who: '', dur: len.dur, len: len.len })}</div></div>`, `<p class="mut fine">${t('W linku jest ślad tego jednego zjazdu i Twoje imię.')}</p>`); }
  // Przyciski pod odtwarzaczem zjazdu
  function offer(el, pts, g, name) {
    const make = () => { const p = gh.cut(pts, g.a, g.b); if (!p) toast('Ten zjazd jest za krótki na wyścig.'); return p && { pts: p, name, who: '' }; }, d = document.createElement('div'); d.className = 'row'; d.innerHTML = `<button data-q="race">${t('Ścigaj się')}</button><button data-q="dare">${t('Rzuć wyzwanie')}</button>`;
    d.onclick = e => { const q = e.target.closest('[data-q]')?.dataset.q, x = q && make(); if (x) q === 'race' ? ready(x) : dare(x); }; el.append(d);
  }
  // Wyzwanie otwarte z linku
  function asked(s, more) {
    const g = gh.decode(s); if (!g) return false;
    dialog(`<h1 data-inv>${g.who ? t('{0} rzuca Ci wyzwanie', esc(g.who)) : t('Ktoś rzuca Ci wyzwanie')}</h1><div class="chase"><i>${FACE}</i><div>${box({ ...g, who: '' })}</div></div><p>${t('Pojedź tę samą trasę z włączonym nagrywaniem. Duch pojedzie razem z Tobą.')}</p>${safe()}<button class="big" data-a="y">${t('Przyjmuję')}</button>${more}<div class="row"><button data-a="n">${t('Nie teraz')}</button></div>`, { y: () => { set({ ...g, who: g.who || '?' }); M.fit(g.pts.map(p => [p[1], p[0]])); toast('Duch czeka na starcie.'); } }); return true;
  }
  load(); return { step, card, drop, offer, asked, push, back: () => { const m = gh.state().mine; if (m) dare(m); }, reload: load, get armed() { return !!R; }, get text() { return R?.on ? `${sec(R.d)} ${R.d < 0 ? t('przed duchem') : t('za duchem')}` : ''; } };
}
