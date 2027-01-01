// Profil wysokości dnia: czas → wysokość, zjazdy na zielono. Przesuń palcem, by zobaczyć miejsce na mapie.
import { t } from './i18n.js';
import { U, hm, num, alt, kmh, esc } from './fmt.js';
export function profile(box, day, onPick) {
  const { pts, segs } = day; if (pts.length < 2) { box.innerHTML = ''; return; } box.innerHTML = `<svg role="img" aria-label="${t('Profil wysokości w ciągu dnia')}"></svg><output></output>`;
  const svg = box.firstChild, out = box.lastChild, H = 150, T = 10, B = 22, Lm = 40;
  const lift = new Uint8Array(pts.length); for (const s of segs) if (s.type === 'lift') lift.fill(1, s.a + 1, s.b + 1);
  const run = new Uint8Array(pts.length); for (const s of segs) if (s.type === 'run') run.fill(1, s.a + 1, s.b + 1);
  const t0 = pts[0].t, t1 = pts.at(-1).t, hs = pts.map(p => p.hs), lo = Math.min(...minmax(hs)), hi = Math.max(...minmax(hs));
  function minmax(a) { let l = Infinity, h = -Infinity; for (const v of a) { if (v < l) l = v; if (v > h) h = v; } return [l, h]; }
  const base = Math.floor((lo - 30) / 100) * 100, top = Math.ceil((hi + 30) / 100) * 100; let W = 0, X, Y;
  function draw() {
    W = svg.clientWidth; if (!W) return; X = t => Lm + (t - t0) / (t1 - t0 || 1) * (W - Lm - 6); Y = h => T + (top - h) / (top - base) * (H - T - B);
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); let s = '';
    const st = (top - base) > 900 ? 500 : (top - base) > 350 ? 200 : 100;
    for (let h = Math.ceil(base / st) * st; h <= top; h += st) s += `<line class="grid" x1="${Lm}" x2="${W}" y1="${Y(h)}" y2="${Y(h)}"/><text x="${Lm - 6}" y="${Y(h) + 4}" text-anchor="end">${alt(h)}</text>`;
    const span = (t1 - t0) / 36e5, ev = span > 6 ? 2 : span > 1.5 ? 1 : .25; const d = new Date(t0); d.setMinutes(0, 0, 0);
    for (let t = +d; t < t1; t += ev * 36e5) if (t > t0 && X(t) < W - 14 && X(t) > Lm + 12) s += `<text x="${X(t)}" y="${H - 5}" text-anchor="middle">${hm(t)}</text>`;
    const k = Math.max(1, Math.floor(pts.length / (W * 1.5))), P = { r: '', l: '', o: '' }; let area = `M${X(t0)},${H - B}`, prev = null, was = null;
    for (let i = 0; i < pts.length; i += k) {
      const p = pts[i], c = `${X(p.t).toFixed(1)},${Y(p.hs).toFixed(1)}`, kind = run[i] ? 'r' : lift[i] ? 'l' : 'o';
      area += `L${c}`; if (prev) P[kind] += (was === kind && P[kind] ? 'L' : `M${prev}L`) + c; prev = c; was = kind;
    }
    s += `<path class="area" d="${area}L${prev.split(',')[0]},${H - B}Z"/><path class="oth" d="${P.o}"/><path class="lift" d="${P.l}"/><path class="run" d="${P.r}"/><g class="cur" hidden><line y1="${T}" y2="${H - B}"/><circle r="5"/></g>`;
    svg.innerHTML = s;
  }
  const pick = e => {
    const x = e.clientX - svg.getBoundingClientRect().left, t = t0 + (x - Lm) / (W - Lm - 6) * (t1 - t0); let a = 0, b = pts.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; pts[m].t < t ? a = m : b = m; }
    const p = pts[a], g = svg.querySelector('.cur'), s = segs.find(s => a >= s.a && a <= s.b); if (!g) return; g.removeAttribute('hidden');
    g.firstChild.setAttribute('x1', X(p.t)); g.firstChild.setAttribute('x2', X(p.t)); g.lastChild.setAttribute('cx', X(p.t)); g.lastChild.setAttribute('cy', Y(p.hs));
    out.innerHTML = `<b>${hm(p.t)}</b> ${alt(p.hs)} ${U.h} <b>${kmh(p.v)} ${U.v}</b> ${s ? esc(s.type === 'lift' ? s.name ?? t('wyciąg') : t('zjazd')) : t('postój')}`; onPick(p);
  };
  svg.onpointerdown = e => { svg.setPointerCapture(e.pointerId); pick(e); }; svg.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) pick(e); };
  out.innerHTML = `<i class="k run"></i>${t('zjazd')} <i class="k lift"></i>${t('wyciąg')}`; box._ro?.disconnect(); (box._ro = new ResizeObserver(draw)).observe(svg); draw();
}
