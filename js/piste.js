// Trasa pod lupą: przebieg, nachylenie w każdym miejscu, porównanie z innymi trasami, kierunek stoku i słońce.
// Nachylenie liczymy z modelu terenu wzdłuż trasy, na odcinkach 60 m. Krótsza ścianka może być bardziej stroma.
import { toLL, toXY, near, project, setOrigin } from './geo.js';
import { sees, at as sunAt } from './shade.js';
import { UP } from './nav.js';
import { t } from './i18n.js';
import { U, num, alt, km, hm, esc } from './fmt.js';
const ST = 15, WIN = 4, JOIN = 40; // próbka co 15 m, okno 4 próbek, łączenie odcinków (m)
export const BAND = [14, 22, 30];             // stopnie: 25% to zwykle granica tras niebieskich, 40% czerwonych
export const deg = g => Math.atan(g) * 180 / Math.PI;
export const band = g => { const d = deg(Math.abs(g)); let b = 0; while (b < 3 && d >= BAND[b]) b++; return b; };
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// --- spis: ta sama trasa bywa na mapie w kilku kawałkach i z drobnymi różnicami w nazwie
const books = new WeakMap();
export function book(e) {
  if (books.has(e)) return books.get(e); const refs = new Map(), m = new Map(), put = (M, k, v) => (M.get(k) ?? M.set(k, []).get(k)).push(v);
  for (const l of e.pistes) { const n = norm(l.name); if (n && l.ref && !refs.get(n)?.includes(l.ref)) put(refs, n, l.ref); }
  e.pistes.forEach((l, i) => { const n = norm(l.name), r = l.ref ?? (n && refs.get(n)?.length === 1 ? refs.get(n)[0] : ''); put(m, n || r ? `${r}|${n}` : `#${i}`, { l, co: e.geo.pistes.features[i].geometry.coordinates }); });
  const runs = [...m.values()].flatMap(apart).map(a => {
    const by = {}; for (const { l } of a) by[l.c] = (by[l.c] ?? 0) + l.len; const big = a.reduce((x, y) => y.l.len > x.l.len ? y : x).l;
    return { k: 'p', ref: a.find(x => x.l.ref)?.l.ref, name: big.name?.replace(/^[\s–-]+/, ''), c: Object.entries(by).sort((x, y) => y[1] - x[1])[0][0], segs: a.map(x => x.l), lines: a.map(x => x.co), keys: new Set(a.map(({ l }) => `${l.ref ?? ''}|${l.name ?? ''}`)) };
  });
  const q = new Map(); e.lifts.forEach((l, i) => put(q, l.name || l.ref ? `${l.ref ?? ''}|${l.name ?? ''}` : `#${i}`, { l, co: e.geo.lifts.features[i].geometry.coordinates }));
  const lifts = [...q.values()].map(a => ({ k: 'l', ref: a[0].l.ref, name: a[0].l.name, kind: a[0].l.k, segs: a.map(x => x.l), lines: a.map(x => x.co) })), of = { p: new Map(), l: new Map() };
  for (const g of [...runs, ...lifts]) for (const s of g.segs) of[g.k].set(s.id, g); const b = { runs, lifts, of }; books.set(e, b); return b;
}
// Ten sam numer w dwóch różnych częściach rejonu to dwie trasy.
function apart(a) {
  const out = []; for (const x of a) { const hit = out.filter(g => g.some(y => close(x.l, y.l))); out.splice(0, out.length, ...out.filter(g => !hit.includes(g)), [x, ...hit.flat()]); } return out;
}
const close = (a, b) => { const far = a.name && b.name ? 1500 : 500; return [[a, b], [b, a]].some(([x, y]) => [x.xy[0], x.xy.at(-1)].some(p => near(y, ...p, far) && project(y, ...p).d < far)); };

// --- główna nitka: kawałki połączone od góry do dołu w najdłuższą całość
const spot = (l, m) => { let i = 1; while (i < l.cum.length - 1 && l.cum[i] < m) i++; const f = clamp((m - l.cum[i - 1]) / (l.cum[i] - l.cum[i - 1] || 1), 0, 1), a = l.xy[i - 1], b = l.xy[i]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
const cut = (l, a, b) => [spot(l, a), ...l.xy.filter((_, i) => l.cum[i] > a && l.cum[i] < b), spot(l, b)];
const line = xy => { const cum = [0]; for (let i = 1; i < xy.length; i++) cum.push(cum[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1])); return { xy, cum, len: cum.at(-1) }; };
function chain(segs) {
  const ways = new Map(segs.map(s => [s, Math.abs(s.top - s.bot) < s.len * .035 ? [s, line([...s.xy].reverse())] : [s]])); let best = null; // płaski łącznik bywa narysowany pod prąd
  for (const s of segs) {
    const used = new Set([s]); let xy = s.xy;
    for (const down of [true, false]) for (;;) {
      const p = down ? xy.at(-1) : xy[0]; let b = null; for (const [o, L] of ways) if (!used.has(o)) for (const l of L) { const q = project(l, ...p), rest = down ? l.len - q.at : q.at; if (q.d < JOIN && rest > 25 && !(b?.rest >= rest)) b = { o, l, at: q.at, rest }; }
      if (!b) break; used.add(b.o); xy = down ? [...xy, ...cut(b.l, b.at, b.l.len)] : [...cut(b.l, 0, b.at), ...xy];
    }
    const l = line(xy); if (!(best?.len >= l.len)) best = l;
  }
  return best;
}
// Wszystkie liczby o trasie. Liczą się raz i zostają w pamięci.
export function facts(e, g) {
  if (g.f) return g.f; setOrigin(e.origin); const l = g.k === 'l' ? g.segs.reduce((a, b) => b.len > a.len ? b : a) : chain(g.segs), n = Math.max(2, Math.round(l.len / ST)), d = l.len / n, P = [];
  for (let i = 0, k = 1; i <= n; i++) { const m = d * i; while (k < l.cum.length - 1 && l.cum[k] < m) k++; const f = (m - l.cum[k - 1]) / (l.cum[k] - l.cum[k - 1] || 1), a = l.xy[k - 1], b = l.xy[k], [lon, lat] = toLL(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f); P.push({ s: m, lon, lat, h: e.elev(lon, lat) }); }
  let last = P.find(p => p.h != null)?.h ?? 0; for (const p of P) last = p.h ??= last; const h = P.map(p => p.h); P.forEach((p, i) => { p.h = (h[Math.max(0, i - 1)] + 2 * h[i] + h[Math.min(n, i + 1)]) / 4; });
  const w = Math.min(WIN, n); P.forEach((p, i) => { const a = clamp(i - (w >> 1), 0, n - w); p.g = (P[a].h - P[a + w].h) / (w * d); });
  let top = 0; P.forEach((p, i) => { if (p.g > P[top].g) top = i; }); const share = [0, 0, 0, 0]; for (const p of P) share[band(p.g)] += 1 / P.length;
  const a = P[0].h, b = P[n].h, all = g.segs.reduce((s, x) => s + x.len, 0);
  return g.f = { pts: P, len: l.len, hi: Math.max(a, b), lo: Math.min(a, b), drop: Math.abs(a - b), avg: Math.abs(a - b) / l.len, max: Math.max(P[top].g, 0), at: top, share, more: g.k === 'p' ? all - l.len : 0, face: face(e, P) };
}
// Kierunek, w który patrzy stok: suma spadków terenu na trasie. Gdy trasa kręci wokół góry, kierunku nie ma.
export const SIDE = ['północ', 'północny wschód', 'wschód', 'południowy wschód', 'południe', 'południowy zachód', 'zachód', 'północny zachód'];
function face(e, P) {
  let x = 0, y = 0, all = 0; const r = 45; for (const p of P) { const [px, py] = toXY(p.lon, p.lat), h = (a, b) => e.elev(...toLL(px + a, py + b)), w = h(-r, 0), q = h(r, 0), s = h(0, -r), n = h(0, r); if (w == null || q == null || s == null || n == null) continue; const gx = w - q, gy = s - n; x += gx; y += gy; all += Math.hypot(gx, gy); }
  return all && Math.hypot(x, y) / all > .45 ? SIDE[Math.round((Math.atan2(x, y) * 180 / Math.PI + 360) / 45) % 8] : null;
}
// Miejsce wśród tras tego samego koloru w rejonie, według najbardziej stromego odcinka.
export function rank(e, g) {
  const a = book(e).runs.filter(x => x.c === g.c && (x.name || x.ref)).map(x => facts(e, x)).filter(f => f.len > 250), f = facts(e, g); if (g.c === 'link' || a.length < 6 || f.len <= 250) return null;
  return { n: a.length, pos: a.filter(x => x.max > f.max).length + 1, pct: Math.round(a.filter(x => x.max < f.max).length / (a.length - 1) * 100), len: book(e).runs.map(x => facts(e, x).len).filter(v => v > f.len).length + 1 };
}
// Kiedy trasa jest dziś w słońcu: pierwsza i ostatnia chwila, gdy świeci na co najmniej połowę.
export function sunny(e, g, now) {
  const P = facts(e, g).pts, k = Math.max(1, Math.floor(P.length / 12)), a = P.filter((_, i) => i % k === 0), d = new Date(now); d.setHours(0, 0, 0, 0); let from = null, to = null;
  const part = x => { const s = sunAt(e, x); return s.alt <= .3 ? 0 : a.filter(p => sees(e, p.lon, p.lat, p.h, s.az, s.alt)).length / a.length; };
  for (let i = 0; i < 96; i++) { const x = +d + i * 9e5; if (part(x) >= .5) { from ??= x; to = x; } } return { from, to, now: part(now) };
}
// Czym tu dojechać, co jest na dole i dokąd zjechać z górnej stacji.
export function links(e, g) {
  setOrigin(e.origin); const B = book(e), f = facts(e, g), xy = p => toXY(p.lon, p.lat), st = (p, end, r) => B.lifts.map(l => [Math.min(...l.segs.map(s => { const c = end ? s.xy.at(-1) : s.xy[0]; return Math.hypot(c[0] - p[0], c[1] - p[1]); })), l]).filter(x => x[0] < r).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  if (g.k === 'p') return { up: st(xy(f.pts[0]), true, 220).slice(0, 3), down: st(xy(f.pts.at(-1)), false, 260).slice(0, 3) };
  const p = xy(f.pts.at(-1)), got = new Map(); for (const l of e.pistes) { if (!near(l, ...p, 140) || l.c === 'link') continue; const q = project(l, ...p), r = B.of.p.get(l.id); if (q.d < 140 && l.len - q.at > 150 && (r.name || r.ref) && !(got.get(r) <= q.d)) got.set(r, q.d); } return { runs: [...got].sort((a, b) => a[1] - b[1]).slice(0, 6).map(x => x[0]) };
}
// Trasa pod palcem: z tras i wyciągów widocznych w pobliżu dotknięcia bierze najbliższą.
export function pick(e, p, hits) {
  setOrigin(e.origin); const [x, y] = toXY(p.lon, p.lat); let b = null, d = Infinity; for (const [k, L] of [['p', e.pistes], ['l', e.lifts]]) { const ids = new Set(hits.filter(h => h.k === k).map(h => h.id)); for (const l of L) if (ids.has(l.id)) { const q = project(l, x, y).d + (k === 'l' ? 1 : 0); if (q < d) { d = q; b = book(e).of[k].get(l.id); } } } return b;
}

// --- wygląd
export const pc = g => `${num(g * 100)}%`, dg = g => `${num(deg(g))}°`;
const HARD = { green: 'bardzo łatwa', blue: 'łatwa', red: 'średnia', black: 'trudna', route: 'skiroute', link: 'łącznik' };
const KIND = { gondola: 'gondola', cable_car: 'kolej linowa', chair_lift: 'krzesełko', mixed_lift: 'krzesełka i gondole', 't-bar': 'orczyk', platter: 'talerzyk', 'j-bar': 'orczyk', drag_lift: 'orczyk', rope_tow: 'wyciąg z liną', magic_carpet: 'taśma' };
export const hard = g => t(g.k === 'l' ? KIND[g.kind] ?? 'wyciąg' : HARD[g.c] ?? 'łącznik');
export const title = g => [g.ref, g.name].filter(Boolean).join(' ') || t(g.k === 'l' ? 'wyciąg' : g.c === 'link' ? 'łącznik' : 'trasa bez nazwy');
// Kolorowy profil bez podpisów, na kafelek.
export function mini(f) {
  const W = 300, H = 64, lo = f.lo, hi = Math.max(f.hi, ...f.pts.map(p => p.h)), low = Math.min(lo, ...f.pts.map(p => p.h)), X = p => (p.s / f.len * W).toFixed(1), Y = p => (4 + (hi - p.h) / (hi - low || 1) * (H - 12)).toFixed(1), k = Math.max(1, Math.floor(f.pts.length / 110)), P = f.pts.filter((_, i) => i % k === 0 || i === f.pts.length - 1); let s = '';
  for (let i = 1, a = 0; i < P.length; i++) if (i === P.length - 1 || band(P[i].g) !== band(P[a].g)) { const q = P.slice(a, i + 1), d = q.map(p => `${X(p)},${Y(p)}`).join('L'); s += `<path class="a b${band(P[a].g)}" d="M${X(q[0])},${H}L${d}L${X(q.at(-1))},${H}Z"/><path class="l b${band(P[a].g)}" d="M${d}"/>`; a = i; }
  return `<svg class="stp" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
}
// Skrót do karty nawigacji.
export const brief = (e, g) => { if (g?.k !== 'p') return ''; const f = facts(e, g); return `<p class="brief"><span>${t('najstromiej')} <b>${dg(f.max)}</b></span><span>${t('średnio')} <b>${dg(f.avg)}</b></span><span>${t('długość')} <b>${km(f.len)}</b></span></p>`; };
const row = (l, v) => v ? `<li><span>${l}</span><b>${v}</b></li>` : '', CROSS = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', GO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21v-7a4 4 0 0 1 4-4h10M14.5 5.5 19 10l-4.5 4.5"/></svg>';
// been: ile dni tu było i kiedy ostatnio, last: gotowy napis z datą.
export function card(e, g, { badge, now, been, last }) {
  const f = facts(e, g), lift = g.k === 'l', L = links(e, g), s = sunny(e, g, now), r = lift ? null : rank(e, g), cell = (k, n, v, u) => `<div class="k-${k}"><dt>${n}</dt><dd>${v}${u ? ` <small>${u}</small>` : ''}</dd></div>`, unit = m => km(m).split(' '), chip = a => a.map(x => `<button data-o="${x.k}${x.segs[0].id}">${x.k === 'p' ? badge(x) : esc(title(x))}</button>`).join('');
  const sun = s.from == null ? t('dziś głównie cień') : `${hm(s.from)}–${hm(s.to)}`, kind = { blue: 'niebieskich', red: 'czerwonych', black: 'czarnych', green: 'zielonych', route: 'skiroutes' }[g.c];
  const word = r && (r.pos === 1 ? t('Najbardziej stroma z {0} w tym rejonie', t(kind)) : r.pct >= 50 ? t('Bardziej stroma niż {0}% {1} w tym rejonie', r.pct, t(kind)) : t('Łagodniejsza niż {0}% {1} w tym rejonie', 100 - r.pct, t(kind)));
  return `<header><div>${lift ? `<b>${esc(title(g))}</b>` : g.ref || g.name ? badge(g) : `<b>${esc(title(g))}</b>`}<small>${hard(g)}${lift ? `, ${alt(f.lo)} → ${alt(f.hi)} ${U.h}` : ''}</small></div><button data-t="x" aria-label="${t('Zamknij')}">${CROSS}</button></header>
    ${lift ? '' : `<div class="stq"><p class="s${band(f.max)}"><b>${dg(f.max)}</b><span>${t('najstromiej')}<small>${pc(f.max)}</small></span></p><p><b>${dg(f.avg)}</b><span>${t('średnio')}<small>${pc(f.avg)}</small></span></p></div>`}
    <dl>${cell('di', t('długość'), ...unit(f.len))}${cell('dr', lift ? t('w górę') : t('w dół'), alt(f.drop), U.h)}${lift ? cell('ru', t('nachylenie'), dg(f.avg)) + cell('ti', t('wyjazd ok.'), num(Math.max(1, f.len / (UP[g.kind] ?? 2.5) / 60)), 'min') : cell('ti', t('start'), alt(f.hi), U.h) + cell('up', t('koniec'), alt(f.lo), U.h)}</dl>
    ${lift ? '' : `<div class="prof" id="tkP"></div><div class="stb" role="img" aria-label="${t('Ile trasy ma jakie nachylenie')}">${f.share.map((v, i) => v > .004 ? `<i class="b${i}" style="flex:${v.toFixed(3)}"></i>` : '').join('')}</div><p class="stl">${f.share.map((v, i) => `<span><i class="b${i}"></i>${[t('do {0}°', BAND[0]), `${BAND[0]}–${BAND[1]}°`, `${BAND[1]}–${BAND[2]}°`, t('ponad {0}°', BAND[2])][i]} <b>${v > 0 && v < .01 ? '<1' : num(v * 100)}%</b></span>`).join('')}</p>`}
    <button class="big" data-t="go">${GO}${lift ? t('Prowadź do dolnej stacji') : t('Prowadź na początek trasy')}</button>
    ${g.c === 'route' ? `<p class="warn">${t('Skiroute zwykle nie jest ratrakowana ani kontrolowana. Przed wjazdem sprawdź tablicę.')}</p>` : ''}
    <ul class="stf">${word ? `<li class="w">${word}</li>` : ''}${row(t('Kierunek stoku'), lift ? '' : f.face ? t(f.face) : t('zmienny'))}${row(t('Słońce na trasie'), lift ? '' : sun)}${lift ? '' : row(t('Twoje przejazdy'), been ? `${been}${last ? `<small>${last}</small>` : ''}` : t('jeszcze nie jechana'))}${f.more > 150 ? row(t('Warianty i odnogi'), km(f.more)) : ''}</ul>
    ${L.up?.length ? `<h3>${t('Dojazd wyciągiem')}</h3><div class="stc">${chip(L.up)}</div>` : ''}${L.down?.length ? `<h3>${t('Wyciąg na dole')}</h3><div class="stc">${chip(L.down)}</div>` : ''}${L.runs?.length ? `<h3>${t('Zjazdy z górnej stacji')}</h3><div class="stc">${chip(L.runs)}</div>` : ''}
    ${lift ? '' : `<p class="mut fine">${t('Stromizna liczona z modelu terenu wzdłuż tras, na odcinkach ok. 60 m. Krótkie ścianki mogą być bardziej strome.')}</p>`}`;
}
// Profil trasy w kolorach stromizny. Palec na wykresie pokazuje nachylenie i miejsce na mapie.
export function profile(box, f, onPick) {
  const P = f.pts, H = 132, T = 20, B = 20, Lm = 42, R = 8, hi0 = Math.max(...P.map(p => p.h)), lo0 = Math.min(...P.map(p => p.h)), gap = Math.max(20, (hi0 - lo0) * .06), hi = hi0 + gap, lo = lo0 - gap; let W = 0, X, Y;
  box.innerHTML = `<svg role="img" aria-label="${t('Profil trasy')}"></svg><output></output>`; const svg = box.firstChild, out = box.lastChild; svg.style.height = `${H}px`;
  const draw = () => {
    W = svg.clientWidth; if (!W) return; X = s => Lm + s / f.len * (W - Lm - R); Y = h => T + (hi - h) / (hi - lo) * (H - T - B); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); let s = '';
    const mi = U.h === 'ft' ? .3048 : 1, st = [10, 20, 50, 100, 200, 500, 1000].find(v => (hi - lo) / (v * mi) <= 3.6) * mi || 1000; for (let h = Math.ceil(lo / st) * st; h < hi; h += st) s += `<line class="grid" x1="${Lm}" x2="${W - R}" y1="${Y(h).toFixed(1)}" y2="${Y(h).toFixed(1)}"/><text x="${Lm - 7}" y="${(Y(h) + 4).toFixed(1)}" text-anchor="end">${alt(h)}</text>`;
    for (let i = 1, a = 0; i < P.length; i++) if (i === P.length - 1 || band(P[i].g) !== band(P[a].g)) { const q = P.slice(a, i + 1).map(p => `${X(p.s).toFixed(1)},${Y(p.h).toFixed(1)}`).join('L'), b = band(P[a].g); s += `<path class="a b${b}" d="M${X(P[a].s).toFixed(1)},${H - B}L${q}L${X(P[i].s).toFixed(1)},${H - B}Z"/><path class="l b${b}" d="M${q}"/>`; a = i; }
    const m = P[f.at], mx = X(m.s); s += `<text x="${Lm}" y="${H - 4}">0</text><text x="${W - R}" y="${H - 4}" text-anchor="end">${km(f.len)}</text><g class="mxs"><circle cx="${mx.toFixed(1)}" cy="${Y(m.h).toFixed(1)}" r="5"/><text x="${clamp(mx, Lm + 16, W - R - 16).toFixed(1)}" y="${Math.max(12, Y(m.h) - 11).toFixed(1)}" text-anchor="middle">${dg(f.max)}</text></g><g class="cur" hidden><line y1="${T - 8}" y2="${H - B}"/><circle r="5.5"/></g>`; svg.innerHTML = s;
  };
  const pick = x0 => { if (!X) return; const s = clamp((x0 - svg.getBoundingClientRect().left - Lm) / (W - Lm - R), 0, 1) * f.len, p = P[Math.round(s / f.len * (P.length - 1))], g = svg.querySelector('.cur'); if (!g) return; g.removeAttribute('hidden'); g.firstChild.setAttribute('x1', X(p.s)); g.firstChild.setAttribute('x2', X(p.s)); g.lastChild.setAttribute('cx', X(p.s)); g.lastChild.setAttribute('cy', Y(p.h)); out.innerHTML = `<b class="g">${dg(Math.abs(p.g))}</b> ${pc(Math.abs(p.g))}${p.g < -.02 ? ` ${t('pod górę')}` : ''}<span>${alt(p.h)} ${U.h}</span><span>${km(p.s)}</span>`; onPick(p); };
  svg.onpointerdown = e => { svg.setPointerCapture?.(e.pointerId); pick(e.clientX); }; svg.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) pick(e.clientX); };
  out.innerHTML = `<span class="mut">${t('Przesuń palcem po profilu.')}</span>`; box._ro?.disconnect(); (box._ro = new ResizeObserver(draw)).observe(svg); draw();
}
