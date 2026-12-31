// Wyścig z duchem: zjazd (swój albo znajomego) staje się torem, a telefon na żywo liczy przewagę i stratę.
// Ten sam silnik jest w Swifcie (class Ghost), żeby głos działał przy zablokowanym ekranie. Zmieniaj oba naraz.
const KY = 111195, STEP = 12, MAX = 160, LINE = 20; // LINE: linia pomiaru 20 m za startem, żeby stanie i rozpędzanie nie psuły wyniku
export function course(pts) { // pts: [[lat, lon, ms od startu]]
  const [la, lo] = pts[0], kx = KY * Math.cos(la * Math.PI / 180), xy = pts.map(p => [(p[1] - lo) * kx, (p[0] - la) * KY]), cum = [0]; for (let i = 1; i < xy.length; i++) cum.push(cum[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
  const len = cum.at(-1), dur = pts.at(-1)[2], seg = (a, v) => { let i = 1; while (i < a.length - 1 && a[i] < v) i++; return i; }, mixAt = (i, f, k) => pts[i - 1][k] + (pts[i][k] - pts[i - 1][k]) * f;
  return { pts, len, dur,
    time: m => { const i = seg(cum, m), w = cum[i] - cum[i - 1]; return mixAt(i, w ? Math.max(0, Math.min(1, (m - cum[i - 1]) / w)) : 0, 2); },
    place: ms => { let i = 1; while (i < pts.length - 1 && pts[i][2] < ms) i++; const w = pts[i][2] - pts[i - 1][2], f = w ? Math.max(0, Math.min(1, (ms - pts[i - 1][2]) / w)) : 0; return [mixAt(i, f, 1), mixAt(i, f, 0)]; },
    find(lat, lon, a, b) { const x = (lon - lo) * kx, y = (lat - la) * KY; let best = { d: Infinity, at: 0 }; for (let i = 1; i < xy.length; i++) { if (cum[i] < a || cum[i - 1] > b) continue; const [ax, ay] = xy[i - 1], dx = xy[i][0] - ax, dy = xy[i][1] - ay, l2 = dx * dx + dy * dy, f = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0, d = Math.hypot(x - ax - f * dx, y - ay - f * dy); if (d < best.d) best = { d, at: cum[i - 1] + f * Math.sqrt(l2) }; } return best; } };
}
// Zdarzenia: go start, mark punkt pomiaru, lead/lag zmiana prowadzenia, end meta, lost zjazd z trasy. d: ms, ujemne to przewaga.
export function race(pts) {
  const c = course(pts), marks = (c.len < 500 ? [.5] : [.25, .5, .75]).map(f => f * c.len); let on = false, at = 0, t0 = 0, cand = null, prev = null, line = null, off = 0, k = 0, lead = 0, said = 0, was = 0, d = 0;
  const quit = what => { on = false; cand = prev = line = null; return { what, d }; };
  return { c, get on() { return on; }, get at() { return at; }, get d() { return d; }, ghost: t => c.place(t - t0), get from() { return t0; },
    step(p) {
      const acc = p.acc ?? 10, v = p.spd ?? -1, dt = was ? p.t - was : 0; if (acc > 60) return null;
      if (!on) {
        const q = c.find(p.lat, p.lon, 0, 150); was = p.t; if (q.d > 35 + Math.min(acc, 15)) { cand = prev = line = null; return null; }
        if (q.at < LINE) line = null; else if (prev && prev.at < LINE) line = prev.t + (p.t - prev.t) * (LINE - prev.at) / (q.at - prev.at); prev = { at: q.at, t: p.t };
        if (!cand || q.at < cand.at - 5 || (v >= 0 && v < 1.5) || p.t - cand.t > 15000) { cand = { at: q.at, t: p.t }; return null; } if (q.at - cand.at < 15 || q.at < LINE) return null;
        on = true; at = q.at; t0 = line != null ? line - c.time(LINE) : cand.t - c.time(cand.at); off = lead = d = 0; said = p.t; k = marks.findIndex(m => m > at); if (k < 0) k = marks.length; return { what: 'go', d: 0 };
      }
      if (dt > 120000 || p.t - t0 > 3 * c.dur + 600000) return quit('lost'); was = p.t;
      const q = c.find(p.lat, p.lon, at - 60, at + Math.max(80, dt * .045)); if (q.d > 45 + Math.min(acc, 20)) { off ||= p.t; return p.t - off > 20000 ? quit('lost') : null; } off = 0; at = Math.max(at, q.at); d = p.t - t0 - c.time(at);
      if (at >= c.len - 20) return { ...quit('end'), from: t0, t: p.t, ms: Math.round(c.dur + d) };
      let hit = false; while (k < marks.length && at >= marks[k]) { k++; hit = true; } const s = d < -1000 ? -1 : d > 1000 ? 1 : 0, turn = s && lead && s !== lead && p.t - said > 8000; if (s) lead = s; if (!hit && !turn) return null; said = p.t; return { what: hit ? 'mark' : s < 0 ? 'lead' : 'lag', d };
    } };
}
// Tor ze śladu: punkty co najmniej 12 m od siebie, najwyżej 160. pts: { t, lat, lon, s droga }
export function cut(pts, a, b) {
  const s0 = pts[a].s, len = pts[b].s - s0, t0 = pts[a].t; if (!(len >= 150) || pts[b].t - t0 < 15000) return null; const n = Math.min(MAX, Math.max(2, Math.floor(len / STEP) + 1)), out = []; let i = a;
  for (let k = 0; k < n; k++) { const m = s0 + len * k / (n - 1); while (i < b - 1 && pts[i + 1].s < m) i++; const p = pts[i], q = pts[i + 1], f = q.s > p.s ? Math.max(0, Math.min(1, (m - p.s) / (q.s - p.s))) : 0, z = x => p[x] + (q[x] - p[x]) * f; out.push([+z('lat').toFixed(5), +z('lon').toFixed(5), Math.round((z('t') - t0) / 100) * 100]); }
  return out;
}

// Powtórka: różnica do ducha w każdej chwili już przejechanego zjazdu. from: chwila, w której duch rusza.
export function follow(g, pts, a, b, from) {
  const c = course(g), out = new Float64Array(b - a + 1); let at = 0, far = 150, was = from, d = 0, done = false;
  for (let i = a; i <= b; i++) { const p = pts[i]; if (p.t >= from && !done) { const q = c.find(p.lat, p.lon, at - 60, at + Math.max(far, (p.t - was) * .045)); if (q.d <= 65) { at = Math.max(at, q.at); far = 80; d = p.t - from - c.time(at); } was = p.t; done = at >= c.len - 20; } out[i - a] = d; }
  return { c, from, delta(t) { let l = a, r = b; while (r - l > 1) { const m = (l + r) >> 1; pts[m].t <= t ? l = m : r = m; } const f = pts[r].t > pts[l].t ? Math.max(0, Math.min(1, (t - pts[l].t) / (pts[r].t - pts[l].t))) : 0; return out[l - a] + (out[r - a] - out[l - a]) * f; } };
}
// Czy ten zjazd pokrywa się z torem ducha? Jeśli tak, zwraca wynik, jakby to był wyścig.
export function match(g, pts, a, b) { const r = race(g); for (let i = a; i <= b; i++) { const e = r.step(pts[i]); if (e?.what === 'end') return e; } return null; }

// --- wyzwanie w linku: różnice współrzędnych i czasu jako krótkie liczby
const b64 = a => btoa(String.fromCharCode(...a)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), txt = s => b64(new TextEncoder().encode(s)), un = s => new TextDecoder().decode(raw(s));
const tidy = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n);
export function encode(g) {
  const o = [1], put = v => { v = v < 0 ? -v * 2 - 1 : v * 2; while (v > 127) { o.push(v % 128 + 128); v = Math.floor(v / 128); } o.push(v); }; let p = [0, 0, 0]; put(g.pts.length);
  for (const [la, lo, t] of g.pts) { const q = [Math.round(la * 1e5), Math.round(lo * 1e5), Math.round(t / 100)]; q.forEach((v, i) => put(v - p[i])); p = q; } return `d=${b64(o)}.${txt(g.name)}.${txt(g.who || '-')}`;
}
export function decode(s) {
  const m = /[#&]d=([\w-]{20,4000})\.([\w-]{0,200})\.([\w-]{1,200})/.exec(s); if (!m) return null;
  try {
    const a = raw(m[1]); let i = 1; if (a[0] !== 1) return null; const get = () => { let v = 0, k = 1, b; do { b = a[i++]; if (b === undefined || k > 2 ** 42) throw 0; v += (b & 127) * k; k *= 128; } while (b > 127); return v % 2 ? -(v + 1) / 2 : v / 2; };
    const n = get(), pts = []; if (n < 2 || n > 200) return null; let p = [0, 0, 0]; for (let k = 0; k < n; k++) { p = p.map(v => v + get()); const t = p[2] * 100; if (Math.abs(p[0]) > 9e6 || Math.abs(p[1]) > 18e6 || t < (pts.at(-1)?.[2] ?? 0)) return null; pts.push([p[0] / 1e5, p[1] / 1e5, t]); }
    const c = course(pts); if (c.len < 100 || c.len > 40000 || c.dur < 5000 || c.dur > 108e5) return null; const who = tidy(un(m[3]), 24); return { pts, name: tidy(un(m[2]), 40), who: who === '-' ? '' : who, dur: c.dur, len: c.len };
  } catch { return null; }
}

// --- pamięć telefonu
const KEY = 'arlberg.duch'; let st = { g: null, res: [], mine: null }; try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { /* tryb prywatny */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* do zamknięcia */ } };
export const state = () => st;
export function arm(g) { const c = course(g.pts); st = { g: { ...g, since: Date.now(), dur: c.dur, len: c.len, id: Math.random().toString(36).slice(2, 10) }, res: [], mine: null }; save(); return st.g; }
export function clear() { st = { g: null, res: [], mine: null }; save(); }
// Tor z ukończonego wyścigu: ten sam start i ta sama meta co u ducha, żeby kolejne rekordy go nie skracały.
export function redo(e, pts) {
  const a = pts.findIndex(p => p.t >= e.from), b = pts.findLastIndex(p => p.t <= e.t); if (a < 0 || b - a < 5) return null; const m = cut(pts, a, b), g = st.g.pts, z = pts[a].t - e.from; if (!m) return null;
  return [[g[0][0], g[0][1], 0], ...m.map(([la, lo, t]) => [la, lo, t + z]).filter(q => q[2] > 0 && q[2] < e.ms), [g.at(-1)[0], g.at(-1)[1], Math.round(e.ms / 100) * 100]];
}
// Wynik przejazdu. Własny duch po przegranej z Tobą ustępuje miejsca nowemu rekordowi, duch znajomego zostaje.
export function result(e, pts) {
  if (st.res.some(r => r.t >= e.t - 15000)) return null; const win = e.d < 0; st.res = [...st.res, { t: e.t, d: Math.round(e.d), ms: e.ms }].slice(-20); if (pts && (!st.mine || e.ms < st.mine.dur)) st.mine = { pts, name: st.g.name, dur: e.ms };
  let next = false; if (win && !st.g.who && pts) { const c = course(pts); st.g = { ...st.g, pts, src: undefined, since: e.t, dur: c.dur, len: c.len, id: Math.random().toString(36).slice(2, 10) }; next = true; } save(); return { win, next };
}
