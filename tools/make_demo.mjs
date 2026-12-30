// Symuluje dzień na nartach po prawdziwych trasach i wyciągach. node tools/make_demo.mjs
import fs from 'node:fs';
import { makeLine, makeElev, toLL } from '../js/geo.js';
const D = new URL('../data/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, D)));
export function load() {
  const b = fs.readFileSync(new URL('elev.bin', D)), data = new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  return { elev: makeElev(J('elev.json'), data), lifts: J('lifts.geojson').features.map(makeLine), pistes: J('pistes.geojson').features.map(makeLine) };
}
export const PLAN = ['Galzigbahn', 'Zammermoosbahn', 'Tanzbödenbahn', 'Arlenmähderbahn', 'St. Christophbahn', 'Zammermoosbahn', 'Tanzbödenbahn', 'Schindlergratbahn', 'Flexenbahn', 'Trittkopfbahn II', 'Hexenboden', 'Zürsersee', 'Seekopfbahn', 'Trittalpbahn'];
export function simulate({ elev, lifts, pistes }, plan = PLAN, { seed = 7, noise = 4, step = 2, start = Date.UTC(2026, 11, 29, 7, 45) } = {}) {
  let r = seed; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.7;
  const H = (x, y) => elev(...toLL(x, y));
  // graf: punkty tras co ~25 m, krawędzie w dół oraz przejścia między bliskimi trasami
  const nodes = [], grid = new Map(), cell = 40, key = (x, y) => `${Math.floor(x / cell)},${Math.floor(y / cell)}`;
  for (const P of pistes) {
    let prev = null; const n = Math.max(2, Math.ceil(P.len / 25));
    for (let i = 0, s = 1; i <= n; i++) {
      const at = P.len * i / n; while (s < P.xy.length - 1 && P.cum[s] < at) s++;
      const f = (at - P.cum[s - 1]) / (P.cum[s] - P.cum[s - 1] || 1), x = P.xy[s - 1][0] + f * (P.xy[s][0] - P.xy[s - 1][0]), y = P.xy[s - 1][1] + f * (P.xy[s][1] - P.xy[s - 1][1]);
      const k = { x, y, h: H(x, y) ?? 0, e: [], cost: { blue: 1, red: .95, black: 1.2, route: 1.8, link: 1.1 }[P.c] }; nodes.push(k);
      if (prev) { prev.e.push(k); k.e.push(prev); } prev = k;
      const c = key(x, y); grid.has(c) ? grid.get(c).push(k) : grid.set(c, [k]);
    }
  }
  const around = (x, y, m) => { const o = [], R = Math.ceil(m / cell), a = Math.floor(x / cell), b = Math.floor(y / cell); for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const k of grid.get(`${a + i},${b + j}`) ?? []) if (Math.hypot(k.x - x, k.y - y) < m) o.push(k); return o; };
  const route = (from, to) => {
    const S = around(...from, 260), T = new Set(around(...to, 260)), g = new Map(), pv = new Map(), open = [];
    const push = (k, c, p) => { if (c < (g.get(k) ?? Infinity)) { g.set(k, c); pv.set(k, p); let i = open.push([c, k]) - 1; while (i) { const j = (i - 1) >> 1; if (open[j][0] <= open[i][0]) break; [open[i], open[j]] = [open[j], open[i]]; i = j; } } };
    const pop = () => { const t = open[0], l = open.pop(); if (open.length) { open[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= open.length) break; if (c + 1 < open.length && open[c + 1][0] < open[c][0]) c++; if (open[i][0] <= open[c][0]) break; [open[i], open[c]] = [open[c], open[i]]; i = c; } } return t; };
    for (const k of S) push(k, Math.hypot(k.x - from[0], k.y - from[1]) * 3, null);
    let best = null, bc = Infinity;
    while (open.length) {
      const [c, k] = pop(); if (c > g.get(k)) continue; if (c >= bc) break;
      if (T.has(k)) { const e = c + Math.hypot(k.x - to[0], k.y - to[1]) * 3; if (e < bc) { bc = e; best = k; } }
      for (const [q, w] of [...k.e.map(q => [q, 1]), ...around(k.x, k.y, 38).map(q => [q, 2])]) push(q, c + Math.hypot(q.x - k.x, q.y - k.y) * w * q.cost + Math.max(0, q.h - k.h) * 25, k);
    }
    if (!best) return null; const o = []; for (let k = best; k; k = pv.get(k)) o.unshift([k.x, k.y]); return [from, ...o, to];
  };
  const pts = [], truth = []; let t = start, ex = 0, ey = 0;
  const emit = (x, y, v) => {
    ex = ex * .93 + gauss() * noise * .37; ey = ey * .93 + gauss() * noise * .37;
    const [lon, lat] = toLL(x + ex, y + ey);
    pts.push({ t: Math.round(t), lat: +lat.toFixed(6), lon: +lon.toFixed(6), acc: Math.round(4 + rnd() * 7), spd: +Math.max(0, v + gauss() * .25).toFixed(2), alt: +((H(x, y) ?? 0) + gauss() * 3).toFixed(1) });
    t += step * 1000;
  };
  const wait = (p, s) => { for (let i = 0; i < s; i += step) emit(...p, 0); };
  const walk = (path, speed, wiggle) => {
    const L = makeLine({ properties: {}, geometry: { coordinates: path.map(p => toLL(...p)) } }); let at = 0, v = 1, s = 1, ph = 0;
    while (at < L.len) {
      while (s < L.xy.length - 1 && L.cum[s] < at) s++;
      const [a, b] = [L.xy[s - 1], L.xy[s]], l = L.cum[s] - L.cum[s - 1] || 1, f = (at - L.cum[s - 1]) / l, x = a[0] + f * (b[0] - a[0]), y = a[1] + f * (b[1] - a[1]);
      const nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; v = speed(x, y, (b[0] - a[0]) / l, (b[1] - a[1]) / l, v);
      ph += v * step / 55; const w = wiggle * Math.sin(ph) * Math.min(1, at / 60, (L.len - at) / 60);
      emit(x + nx * w, y + ny * w, v); at += v * step;
    }
  };
  plan.forEach((name, i) => {
    const L = lifts.find(l => l.name === name); if (!L) throw new Error('brak ' + name);
    wait(L.xy[0], 60 + rnd() * 150);
    walk(L.xy, () => ({ gondola: 6, cable_car: 8, chair_lift: 5 }[L.k] ?? 3), 0); truth.push(name);
    wait(L.xy.at(-1), 20 + rnd() * 60);
    if (i === 6) wait(L.xy.at(-1), 1500); // przerwa na obiad
    const next = (plan[i + 1] && lifts.find(l => l.name === plan[i + 1])) ?? L; // ostatni zjazd wraca do dolnej stacji
    const gap = Math.hypot(L.xy.at(-1)[0] - next.xy[0][0], L.xy.at(-1)[1] - next.xy[0][1]);
    if (gap < 120) return;
    const p = route(L.xy.at(-1), next.xy[0]); if (!p) throw new Error(`brak zjazdu ${name} → ${next.name}`);
    const bold = .8 + rnd() * .45;
    walk(p, (x, y, dx, dy, v) => { const sl = ((H(x, y) ?? 0) - (H(x + dx * 60, y + dy * 60) ?? 0)) / 60, w = Math.max(2.5, Math.min(22, (5 + sl * 42) * bold)); return v + Math.max(-1.5 * step, Math.min(1.1 * step, w - v)); }, 9);
    truth.push('run');
  });
  return { pts, truth };
}
if (process.argv[1]?.endsWith('make_demo.mjs')) {
  const { pts } = simulate(load());
  fs.writeFileSync(new URL('demo.json', D), JSON.stringify(pts.map(p => [Math.round((p.t - pts[0].t) / 1000), p.lat, p.lon, p.acc, p.spd, p.alt])));
  console.log(pts.length, 'punktów');
}
