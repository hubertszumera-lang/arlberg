// Nawigacja po trasach i wyciągach: graf z mapy rejonu, najszybsza droga, wskazówki.
// W dół jedzie się trasą, w górę wyciągiem. Czy coś jest dziś otwarte, tego mapa nie wie.
import { makeLine, toXY, toLL, setOrigin } from './geo.js';
const STEP = 25, JOIN = 24, STATION = 130, SNAP = 450;
const V = { green: 6, blue: 8, red: 8.5, black: 7, route: 5, link: 5 };                  // m/s, spokojna jazda
export const UP = { gondola: 5, cable_car: 7, chair_lift: 3.6, mixed_lift: 4, 't-bar': 2.6, platter: 2.6, 'j-bar': 2.4, drag_lift: 2.6, rope_tow: 1.8, magic_carpet: .8 }; const WAIT = 150, WALK = .9;
// Podchodzenie to ostateczność: metr w górę o własnych siłach kosztuje tyle, co półtorej minuty, więc wyciąg i zjazd prawie zawsze wygrywają.
const CLIMB = 90, AFOOT = 3;
const BOTH = new Set(['gondola', 'cable_car']);

export function graph(env) {
  setOrigin(env.origin); const N = [], E = [], L = []; // N: [x, y, h, linia, miejsce wzdłuż], E: [cel, linia, m, kierunek]
  const add = (x, y, l, at) => { const [lon, lat] = toLL(x, y); N.push([x, y, env.elev(lon, lat) ?? 0, l, at]); E.push([]); return N.length - 1; };
  for (const [kind, a] of [['p', env.geo.pistes], ['l', env.geo.lifts]]) for (const f of a.features) {
    const l = makeLine(f), li = L.length; if (l.len < 8) continue; L.push({ ...l, kind, k: kind === 'l' ? l.k : null, first: N.length });
    if (kind === 'l') { const a = add(...l.xy[0], li, 0), b = add(...l.xy.at(-1), li, l.len); E[a].push([b, li, l.len, 1]); if (BOTH.has(l.k)) E[b].push([a, li, l.len, -1]); L[li].last = b; continue; }
    let prev = add(...l.xy[0], li, 0), flat = Math.abs(l.top - l.bot) / l.len < .035;
    for (let i = 1; i < l.xy.length; i++) {
      const [ax, ay] = l.xy[i - 1], [bx, by] = l.xy[i], d = l.cum[i] - l.cum[i - 1], n = Math.max(1, Math.ceil(d / STEP));
      for (let k = 1; k <= n; k++) { const c = add(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, li, l.cum[i - 1] + d * k / n); E[prev].push([c, li, d / n, 1]); if (flat || N[prev][2] - N[c][2] < .035 * d / n) E[c].push([prev, li, d / n, -1]); prev = c; }
    }
    L[li].last = prev;
  }
  const G = new Map(), C = 65, key = (x, y) => `${Math.floor(x / C)}|${Math.floor(y / C)}`; N.forEach((n, i) => { if (L[n[3]].kind === 'p' || n[4] === 0 || i === L[n[3]].last) { const k = key(n[0], n[1]); (G.get(k) ?? G.set(k, []).get(k)).push(i); } });
  const around = (x, y, r) => { const o = [], q = Math.ceil(r / C), cx = Math.floor(x / C), cy = Math.floor(y / C); for (let i = cx - q; i <= cx + q; i++) for (let j = cy - q; j <= cy + q; j++) for (const k of G.get(`${i}|${j}`) ?? []) { const d = Math.hypot(N[k][0] - x, N[k][1] - y); if (d <= r) o.push([d, k]); } return o.sort((a, b) => a[0] - b[0]); };
  const link = (a, b, d) => { if (N[b][2] - N[a][2] < 3 + d * .3) E[a].push([b, -1, Math.max(d, 1), 1]); };
  N.forEach((n, i) => { // przejścia: blisko siebie leżące trasy oraz okolice stacji
    const st = L[n[3]].kind === 'l', seen = new Set(); for (const [d, k] of around(n[0], n[1], st ? STATION : JOIN)) { const o = N[k][3]; if (o === n[3] || seen.has(o) || (!st && L[o].kind === 'l')) continue; seen.add(o); link(i, k, d); link(k, i, d); }
  });
  return { N, E, L, around, h: (lon, lat) => env.elev(lon, lat) ?? 0 };
}
const slow = { all: {}, red: { black: 7, route: 7 }, blue: { black: 12, route: 12, red: 5 } };
function cost(g, e, h0, mode) {
  const [to, li, d, dir] = e; const up = Math.max(0, g.N[to][2] - h0); if (li < 0) return d / WALK * AFOOT + up * CLIMB + 4; const l = g.L[li];
  if (l.kind === 'l') return d / (UP[l.k] ?? 2.5) + WAIT + (dir < 0 ? 2400 : 0);
  return dir < 0 ? d / 1.1 * AFOOT + up * CLIMB : d / (V[l.c] ?? 5) * (slow[mode]?.[l.c] ?? 1) + up * 4;
}
class Heap { a = []; push(x) { const a = this.a; let i = a.push(x) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= x[0]) break; a[i] = a[p]; i = p; } a[i] = x; } pop() { const a = this.a, r = a[0], x = a.pop(); if (a.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[c][0] >= x[0]) break; a[i] = a[c]; i = c; } a[i] = x; } return r; } get size() { return this.a.length; } }

const snap = (g, x, y) => { const a = g.around(x, y, 60); return a.length ? a : g.around(x, y, SNAP).slice(0, 14); };
// from, to: {lon, lat}. Zwraca null, gdy nie da się dojechać.
// Prawdziwy czas do pokazania, bez kar za podchodzenie.
const real = (g, e, h0) => { const [to, li, d, dir] = e, up = Math.max(0, g.N[to][2] - h0), l = g.L[li]; return li < 0 || (l.kind === 'p' && dir < 0) ? d / WALK + up * 6 : l.kind === 'l' ? d / (UP[l.k] ?? 2.5) + WAIT : d / (V[l.c] ?? 5); };
export function route(g, from, to, mode = 'all', lift = null) {
  const [fx, fy] = toXY(from.lon, from.lat), [tx, ty] = toXY(to.lon, to.lat), { N, E, L } = g;
  let S = lift != null ? L.flatMap(l => l.kind === 'l' && l.id === lift ? [[0, l.last]] : []) : []; if (!S.length) S = snap(g, fx, fy); const hs = g.h(from.lon, from.lat), ht = g.h(to.lon, to.lat), T = new Map(snap(g, tx, ty).map(([d, k]) => [k, d])), last = i => T.get(i) / WALK * AFOOT + Math.max(0, ht - N[i][2] - 3) * CLIMB;
  if (!S.length) return { error: 'start' }; if (!T.size) return { error: 'end' };
  const D = new Float64Array(N.length).fill(Infinity), P = new Array(N.length), H = new Heap(); for (const [d, k] of S) { D[k] = d / WALK * AFOOT + (lift != null ? 0 : Math.max(0, N[k][2] - hs - 3) * CLIMB); H.push([D[k], k]); }
  let best = Infinity, end = -1;
  while (H.size) { const [c, i] = H.pop(); if (c > D[i]) continue; if (c >= best) break; if (T.has(i) && c + last(i) < best) { best = c + last(i); end = i; } for (const e of E[i]) { const n = c + cost(g, e, N[i][2], mode); if (n < D[e[0]]) { D[e[0]] = n; P[e[0]] = [i, e]; H.push([n, e[0]]); } } }
  if (end < 0) return { error: 'none' };
  const path = []; let i = end; while (P[i]) { path.push([i, P[i][1]]); i = P[i][0]; } path.reverse(); return build(g, i, path, T.get(end));
}
const same = (a, b) => a && b && a.kind === b.kind && (a.li === b.li || (a.kind === 'p' && (a.ref || a.name) && a.ref === b.ref && a.name === b.name));
function build(g, start, path, off) {
  const { N, L } = g; let legs = [], cur = null, a = start;
  const open = (li, dir) => { const l = li < 0 ? null : L[li]; return { kind: l ? l.kind : 'w', li, dir, c: l?.c, ref: l?.ref ?? null, name: l?.name ?? null, k: l?.k, xy: [], len: 0, sec: 0, foot: 0, climb: 0 }; };
  for (const [i, e] of path) {
    const n = open(e[1], e[3]); if (!same(cur, n) || (n.kind === 'l' && cur.li !== n.li)) { cur = n; cur.xy.push(N[a]); legs.push(cur); }
    if (cur.kind === 'l') { const l = L[cur.li], p = e[3] > 0 ? l.xy : [...l.xy].reverse(); for (const q of p.slice(1, -1)) cur.xy.push([q[0], q[1], 0]); }
    cur.xy.push(N[i]); cur.len += e[2]; cur.sec += real(g, e, N[a][2]); if (cur.kind !== 'l' && (e[1] < 0 || e[3] < 0)) { cur.foot += e[2]; cur.climb += Math.max(0, N[i][2] - N[a][2]); } a = i;
  }
  // Krótkie przejścia i bezimienne łączniki doklejamy do sąsiadów, żeby nie zasypywać wskazówkami.
  const glue = (x, y) => { x.xy.push(...y.xy.slice(1)); x.len += y.len; x.sec += y.sec; x.foot += y.foot; x.climb += y.climb; };
  const out = []; let pend = null;
  legs.forEach((l, i) => {
    const prev = out.at(-1), small = l.kind === 'w' ? l.len < 60 : l.kind === 'p' && l.len < 90 && (i < legs.length - 1 || (prev && prev.kind !== 'l'));
    if (small) { if (prev && prev.kind !== 'l') glue(prev, l); else if (pend) glue(pend, l); else pend = { ...l, xy: [...l.xy] }; return; }
    if (pend) { l = { ...l, xy: [...pend.xy, ...l.xy.slice(1)], len: l.len + pend.len, sec: l.sec + pend.sec, foot: l.foot + pend.foot, climb: l.climb + pend.climb }; if (l.kind === 'l') { l.xy = l.xy.slice(pend.xy.length - 1); l.len -= pend.len; } pend = null; }
    if (prev && same(prev, l) && l.kind === 'p') glue(prev, l); else out.push(l);
  });
  if (!out.length && pend) out.push(pend);
  let at = 0; const pts = []; // cała droga: [x, y, metr]
  for (const l of out) { l.from = at; l.xy.forEach((q, i) => { if (!pts.length) pts.push([q[0], q[1], 0]); else { const p = pts.at(-1), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < .5) return; at += d; pts.push([q[0], q[1], at]); } }); l.to = at; const h = q => q[2]; l.h0 = h(l.xy[0]); l.h1 = h(l.xy.at(-1)); }
  out.forEach((l, i) => { l.turn = i ? turn(pts, l.from) : 0; delete l.xy; });
  return { legs: out, pts, len: at, sec: out.reduce((s, l) => s + l.sec, 0), off: off ?? 0, foot: out.reduce((s, l) => s + l.foot, 0), climb: out.reduce((s, l) => s + l.climb, 0), down: out.reduce((s, l) => s + (l.kind === 'l' ? 0 : Math.max(0, l.h0 - l.h1)), 0), up: out.reduce((s, l) => s + (l.kind === 'l' && l.dir > 0 ? Math.max(0, l.h1 - l.h0) : 0), 0) };
}
export const at = (pts, m) => { let a = 0, b = pts.length - 1; if (b < 1) return pts[0]; while (b - a > 1) { const c = (a + b) >> 1; if (pts[c][2] <= m) a = c; else b = c; } const p = pts[a], q = pts[b], f = Math.max(0, Math.min(1, (m - p[2]) / (q[2] - p[2] || 1))); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
// Skręt w miejscu m: stopnie, dodatnie w prawo.
function turn(pts, m) { const [a, b, c] = [at(pts, m - 45), at(pts, m), at(pts, m + 45)], h = (p, q) => Math.atan2(q[0] - p[0], q[1] - p[1]) * 180 / Math.PI; return Math.round(((h(b, c) - h(a, b)) % 360 + 540) % 360 - 180); }
export const side = deg => Math.abs(deg) < 28 ? 'prosto' : Math.abs(deg) > 150 ? 'zawróć' : deg < 0 ? 'w lewo' : 'w prawo';

// Gdzie jestem na drodze: metr i odległość. Szuka najpierw blisko ostatniego miejsca, bo droga może się przecinać.
export function locate(r, lon, lat, last = 0) {
  const [x, y] = toXY(lon, lat), scan = (lo, hi) => { let b = { d: Infinity, m: 0 }; for (let i = 1; i < r.pts.length; i++) { const p = r.pts[i - 1], q = r.pts[i]; if (q[2] < lo || p[2] > hi) continue; const dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy, f = l2 ? Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / l2)) : 0, d = Math.hypot(x - p[0] - f * dx, y - p[1] - f * dy); if (d < b.d) b = { d, m: p[2] + f * (q[2] - p[2]) }; } return b; };
  const a = scan(last - 60, last + 500); if (a.d < 45) return a; const all = scan(0, Infinity); return all.d < a.d - 25 ? all : a;
}
export const legAt = (r, m) => { let i = 0; while (i < r.legs.length - 1 && m >= r.legs[i].to - 1) i++; return i; };
export const left = (r, m) => { const i = legAt(r, m), l = r.legs[i]; return { len: Math.max(0, r.len - m), sec: r.legs.slice(i + 1).reduce((s, x) => s + x.sec, 0) + l.sec * Math.max(0, Math.min(1, (l.to - m) / (l.to - l.from || 1))) }; };
export const coords = (r, m = 0) => [at(r.pts, m), ...r.pts.filter(p => p[2] > m)].map(p => toLL(p[0], p[1]));
// Miejsca, w których trzeba coś powiedzieć: przed zmianą trasy, przy zmianie i na końcu.
export function cues(r, text) {
  const out = [], put = (m, s) => { const [lon, lat] = toLL(...at(r.pts, m)); out.push({ m, lon, lat, r: 40, s }); };
  r.legs.forEach((l, i) => { const n = r.legs[i + 1]; if (!n) return put(Math.max(l.from, l.to - 30), text(null, 0)); if (l.kind === 'l') return put(l.to - Math.min(80, l.len / 3), text(n, 0, l)); if (l.to - l.from > 420) put(l.to - 250, text(n, 250, l)); put(Math.max(l.from + 5, l.to - 55), text(n, 0, l)); });
  return out;
}
