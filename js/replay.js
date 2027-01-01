// Odtwarzacz: suwak czasu, marker na mapie i prędkość w danej chwili.
import { t } from './i18n.js';
import { S } from './settings.js';
import { U, kmh, toV, alt, num, hms, ms } from './fmt.js';
import { speedColor, look } from './map.js';
import { sun, glow } from './scene.js';
const calm = matchMedia('(prefers-reduced-motion: reduce)'), TEMPO = [1, 2, 5, 10, 20, 60];
const turn = (a, b, k) => a + ((((b - a) % 360) + 540) % 360 - 180) * k;

// Stan w chwili t: położenie i prędkość między dwoma pomiarami.
export function at(pts, a, b, t) {
  let l = a, r = b; while (r - l > 1) { const m = (l + r) >> 1; pts[m].t <= t ? l = m : r = m; }
  const p = pts[l], q = pts[r], f = q.gap || q.t === p.t ? (t >= q.t ? 1 : 0) : Math.max(0, Math.min(1, (t - p.t) / (q.t - p.t))), z = k => p[k] + (q[k] - p[k]) * f;
  let i = l, j = r; while (i > a && p.s - pts[i].s < 40) i--; while (j < b && pts[j].s - q.s < 40) j++;
  const d = pts[j].s - pts[i].s, dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y;
  return { t, i: l, lon: z('lon'), lat: z('lat'), v: z('v'), h: z('hs'), s: z('s'), slope: d > 30 && p.v > .8 ? (pts[i].hs - pts[j].hs) / d * 100 : null, dir: Math.hypot(dx, dy) > 15 ? (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360 : null };
}
// Dłuższe postoje i przerwy w sygnale, które odtwarzacz przeskakuje.
export function idle(pts, a, b) {
  const out = []; let s = null; for (let i = a + 1; i <= b; i++) { const still = pts[i].gap || pts[i].v < .6; if (still) s ??= pts[i - 1].t; if ((!still || i === b) && s != null) { const e = still ? pts[i].t : pts[i - 1].t; if (e - s > 25000) out.push([s + 4000, e - 3000]); s = null; } } return out;
}

// Wyjazdy i przerwy między zjazdami lecą zawsze 100×, więc wybiera się tylko tempo zjazdu. null: w odcinku nie ma wyciągu.
export const LIFT = 100;
export const slow = (segs, a, b) => { const q = (segs ?? []).filter(s => s.b > a && s.a < b); return q.some(s => s.type === 'lift') ? q.filter(s => s.type === 'run').map(s => [s.t0, s.t1]) : null; };
export const resting = (T, runs) => !!runs && !runs.some(q => T >= q[0] && T < q[1]);
// Następna chwila powtórki. Szybki wyjazd zatrzymuje się dokładnie na starcie kolejnego zjazdu.
export function advance(T, dt, tempo, runs) { if (!resting(T, runs)) return T + dt * tempo; const n = runs.find(q => q[0] > T); return Math.min(n ? n[0] : Infinity, T + dt * LIFT); }

export function replay(box, { M, view, seg, head, prev, next, onEnd, onClose, ghost }) {
  const { pts } = view, a = seg.a, b = seg.b, t0 = pts[a].t, t1 = pts[b].t, skip = idle(pts, a, b), runs = slow(view.segs, a, b); let T = t0, on = false, raf = 0, last = 0, tempo = seg.all ? Math.max(20, S.tempo) : S.tempo, follow = S.camera, dead = false, deg = null, camZ = 0, camP = 0, was3D = M.is3D;
  let mi = a; for (let i = a; i <= b; i++) if (pts[i].v > pts[mi].v && (pts[i].acc ?? 0) <= 25) mi = i;
  const I = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`, PLAY = I('<path class="f" d="M7 4.5v15l12.5-7.5z"/>'), STOP = I('<path class="f" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>');
  box.innerHTML = `<header><button data-r="close" aria-label="${t('Zamknij odtwarzacz')}">${I('<path d="m6 6 12 12M18 6 6 18"/>')}</button><div>${head}</div><button data-r="prev" aria-label="${t('Poprzedni')}" ${prev ? '' : 'disabled'}>${I('<path d="m15 5-7 7 7 7"/>')}</button><button data-r="next" aria-label="${t('Następny')}" ${next ? '' : 'disabled'}>${I('<path d="m9 5 7 7-7 7"/>')}</button></header>
    <div class="now"><b id="rV">0</b><span>${U.v}</span><dl><div><dt>${t('godzina')}</dt><dd id="rT"></dd></div><div><dt>${t('wysokość')}</dt><dd id="rH"></dd></div><div><dt>${t('nachylenie')}</dt><dd id="rS"></dd></div></dl></div>
    ${ghost ? `<div class="vs"><i>${ghost.face}</i><b></b><span></span></div>` : ''}<div class="scrub" role="slider" tabindex="0" aria-label="${t('Przesuń po przejeździe')}" aria-valuemin="0" aria-valuemax="${Math.round((t1 - t0) / 1000)}"><svg></svg><div class="head"><i></i></div></div>
    <div class="times"><span id="rA">0:00</span><span id="rF" hidden>${I('<path d="M3 6.500 21 3.500M12 5v4M7 9h10a2 2 0 0 1 2 2v5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-5a2 2 0 0 1 2-2ZM5 14h14"/>')}${t('Wyjazd {0}×', LIFT)}</span><span>${ms(t1 - t0)}</span></div>
    <div class="ctl"><button data-r="tempo" aria-label="${t('Zmień tempo')}"></button><button data-r="max">${t('Maks.')}</button><button data-r="play" class="play" aria-label="${t('Odtwarzaj')}">${PLAY}</button><button data-r="cam" aria-pressed="${follow}">${t('Kamera')}</button><button data-r="fit">${t('Całość')}</button></div>`;
  const $ = q => box.querySelector(q), sc = $('.scrub'), svg = $('.scrub svg'), hd = $('.head'), el = { V: $('#rV'), T: $('#rT'), H: $('#rH'), S: $('#rS'), A: $('#rA'), F: $('#rF') };
  const pin = document.createElement('div'); pin.className = ghost ? 'pin duo' : 'pin'; pin.innerHTML = '<b></b><i></i>'; const mk = M.marker(pin), lab = pin.firstChild, gp = document.createElement('div'), vs = $('.vs'); gp.className = 'gh gh-p'; gp.innerHTML = `<i>${ghost?.face ?? ''}</i>`; const gk = ghost && M.marker(gp); let W = 0; const H = 92;
  const top = Math.max(toV(5), ...(ghost?.speeds ?? []).map(q => toV(q[1])), ...Array.from({ length: b - a + 1 }, (_, i) => toV(pts[a + i].v))) * 1.12;
  function draw() { // prędkość jako kolorowa góra, wysokość jako cienka linia
    W = svg.clientWidth; if (!W) return; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); const X = t => (t - t0) / (t1 - t0 || 1) * W, Y = v => H - toV(v) / top * (H - 16), s = look().s, k = Math.max(1, Math.floor((b - a) / W));
    let d = `M0,${H}`, up = '', lo = Infinity, hi = -Infinity, hl = '', st = '', ls = -1; for (let i = a; i <= b; i++) { lo = Math.min(lo, pts[i].hs); hi = Math.max(hi, pts[i].hs); }
    for (let i = a; i <= b; i += k) { const p = pts[i], x = X(p.t).toFixed(1); d += `L${x},${Y(p.v).toFixed(1)}`; up += `${up ? 'L' : 'M'}${x},${Y(p.v).toFixed(1)}`; hl += `${hl ? 'L' : 'M'}${x},${(12 + (hi - p.hs) / (hi - lo || 1) * (H - 26)).toFixed(1)}`; const f = (p.t - t0) / (t1 - t0 || 1); if (f - ls > .008) { st += `<stop offset="${f.toFixed(4)}" stop-color="${speedColor(p.v, s)}"/>`; ls = f; } }
    svg.innerHTML = `<defs><linearGradient id="rg" gradientUnits="userSpaceOnUse" x1="0" x2="${W}" y1="0" y2="0">${st}</linearGradient></defs><path d="${d}L${W},${H}Z" fill="url(#rg)" opacity=".28"/><path d="${hl}" class="hl"/>${ghost ? `<path d="${ghost.speeds.filter(q => q[0] >= t0 && q[0] <= t1).map((q, i) => `${i ? 'L' : 'M'}${X(q[0]).toFixed(1)},${Y(q[1]).toFixed(1)}`).join('')}" class="gl"/>` : ''}<path d="${up}" stroke="url(#rg)" class="up"/><circle cx="${X(pts[mi].t)}" cy="${Y(pts[mi].v)}" r="3.5" class="mx"/><text x="${Math.max(20, Math.min(W - 20, X(pts[mi].t)))}" y="11" text-anchor="middle">${kmh(pts[mi].v)}</text>`; place();
  }
  const place = () => { hd.style.transform = `translateX(${((T - t0) / (t1 - t0 || 1) * W).toFixed(1)}px)`; };
  function render(dt = 0, jump = false) {
    const p = at(pts, a, b, T), c = speedColor(p.v); el.V.textContent = lab.textContent = kmh(p.v); el.T.textContent = hms(T); el.H.textContent = `${alt(p.h)} ${U.h}`; el.S.textContent = p.slope == null ? '–' : `${num(Math.abs(p.slope))}%${p.slope < -3 ? ' ↑' : ''}`; el.A.textContent = ms(T - t0); const up = resting(T, runs); if (el.F.hidden === up) el.F.hidden = !up;
    sc.setAttribute('aria-valuenow', Math.round((T - t0) / 1000)); sc.setAttribute('aria-valuetext', `${ms(T - t0)}, ${kmh(p.v)} ${U.v}`); pin.style.setProperty('--c', c); mk.setLngLat([p.lon, p.lat]); if (ghost) { gk.setLngLat(ghost.at(T)); const x = ghost.text(T); vs.className = `vs ${x.d < 0 ? 'y' : 'n'}`; vs.children[1].textContent = x.big; vs.children[2].textContent = x.small; } place(); glow(p.v); M.sun(sun(T, p.lat, p.lon));
    if (!follow) return; const m = M.map, k = jump ? 1 : 1 - Math.exp(-dt / (up ? 130 : 350)), o = m.getCenter(), cam = { center: [o.lng + (p.lon - o.lng) * k, o.lat + (p.lat - o.lat) * k] };
    if (camZ > 0) { camZ -= dt; cam.zoom = m.getZoom() + (14.9 - m.getZoom()) * Math.min(1, dt / 250); }
    // Kamera co klatkę ustawia mapę, więc sama musi dokończyć przechylenie po naciśnięciu 3D.
    if (M.is3D !== was3D) { was3D = M.is3D; camP = 1400; } if (camP > 0 && dt) { camP -= dt; cam.pitch = m.getPitch() + ((was3D ? 62 : 0) - m.getPitch()) * (camP <= 0 ? 1 : Math.min(1, dt / 250)); }
    if ((M.is3D || S.turn) && p.dir != null) { deg = turn(deg ?? p.dir, p.dir, jump ? 1 : 1 - Math.exp(-dt / 900)); cam.bearing = turn(m.getBearing(), deg, jump ? 1 : 1 - Math.exp(-dt / 500)); }
    m.jumpTo(cam);
  }
  function frame(now) {
    if (dead || !on) return; const dt = Math.min(100, now - last); last = now; T = advance(T, dt, tempo, runs); const g = skip.find(g => T > g[0] && T < g[1]); if (g) T = g[1];
    if (T >= t1) { T = t1; render(dt); play(false); if (!seg.all) onEnd?.(); return; } render(dt); raf = requestAnimationFrame(frame);
  }
  function play(x) { if (x === on) return; on = x; $('[data-r=play]').innerHTML = on ? STOP : PLAY; $('[data-r=play]').setAttribute('aria-label', on ? t('Zatrzymaj') : t('Odtwarzaj')); if (on) { if (T >= t1) T = t0; if (follow) camZ = 1500; last = performance.now(); raf = requestAnimationFrame(frame); } else cancelAnimationFrame(raf); }
  const cam = x => { follow = x; $('[data-r=cam]').setAttribute('aria-pressed', x); if (x) { camZ = 1500; if (!on) M.map.easeTo({ center: mk.getLngLat(), zoom: 14.9, duration: calm.matches ? 0 : 500 }); } };
  const temp = () => { $('[data-r=tempo]').innerHTML = `${tempo}×<small>${runs || seg.type === 'run' ? t('zjazd') : t('tempo')}</small>`; };
  const act = { close: () => onClose(), prev: () => prev?.(on), next: () => next?.(on), play: () => play(!on), tempo: () => { tempo = TEMPO[(TEMPO.indexOf(tempo) + 1) % TEMPO.length]; temp(); }, max: () => { play(false); T = pts[mi].t; render(0, true); if (follow) cam(true); }, cam: () => cam(!follow), fit: () => { cam(false); M.fit(pts.slice(a, b + 1).map(p => [p.lon, p.lat]), { maxZoom: 16 }); } };
  box.onclick = e => { const r = e.target.closest('[data-r]'); if (r && !r.disabled) act[r.dataset.r](); };
  let was = false; const pick = e => { const r = svg.getBoundingClientRect(); T = t0 + Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (t1 - t0); render(0, true); };
  sc.onpointerdown = e => { sc.setPointerCapture(e.pointerId); was = on; play(false); sc.classList.add('on'); pick(e); }; sc.onpointermove = e => { if (sc.hasPointerCapture(e.pointerId)) pick(e); };
  sc.onpointerup = sc.onpointercancel = () => { sc.classList.remove('on'); if (was) play(true); was = false; };
  sc.onkeydown = e => { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key]; if (k) T = Math.max(t0, Math.min(t1, T + k * 1000)); else if (e.key === 'Home') T = t0; else if (e.key === 'End') T = t1; else if (e.key === ' ') play(!on); else return; e.preventDefault(); render(0, true); };
  M.margin(true); const drag = e => { if (e.originalEvent && follow) cam(false); }; M.map.on('dragstart', drag);
  const ro = new ResizeObserver(draw); ro.observe(svg); temp(); if (ghost) { gk.setLngLat(ghost.at(t0)).addTo(M.map); M.foe(ghost.path); } mk.setLngLat([pts[a].lon, pts[a].lat]).addTo(M.map); draw(); render(0, false);
  return { play, redraw: draw, get playing() { return on; }, destroy() { dead = true; play(false); ro.disconnect(); mk.remove(); if (ghost) { gk.remove(); M.foe(null); } M.map.off('dragstart', drag); box.innerHTML = ''; glow(null); M.sun(null); M.margin(false); } };
}
