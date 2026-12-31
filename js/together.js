// Wspólne chwile: czas spędzony blisko znajomych i ich wyniki dzień po dniu. Zostaje tylko w tym telefonie, dla Wrapped.
const KEY = 'arlberg.razem', NEAR = 150, LONG = 9e5; let st = { near: {}, days: {}, names: {} }; try { st = { ...st, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { /* tryb prywatny */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* pełna pamięć */ } }, day = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }, last = new Map();
export const state = () => st; export const wipe = () => { st = { near: {}, days: {}, names: {} }; last.clear(); save(); };
// me: moja pozycja w czasie nagrywania. Między dwoma spotkaniami liczymy czas, jeśli przerwa nie jest dłuższa niż 15 minut.
export function seen(f, pos, me, metres, now = Date.now()) {
  st.names[f.pub] = f.name; if (!me || !pos || now - pos.t > 12e4 || now - me.t > 12e4 || metres > NEAR) { if (metres > NEAR * 3) last.delete(f.pub); return; }
  const p = last.get(f.pub); last.set(f.pub, now); if (!p || now - p > LONG) return; const k = day(now); (st.near[f.pub] ??= {})[k] = (st.near[f.pub][k] ?? 0) + (now - p); save();
}
export function score(f, x) { if (!x?.s || !x.u) return; const k = day(x.u), a = [x.s.drop, x.s.dist, x.s.runs, Math.round(x.s.max * 10)].map(Math.round), o = (st.days[f.pub] ??= {}); st.names[f.pub] = f.name; if (JSON.stringify(o[k]) !== JSON.stringify(a)) { o[k] = a; save(); } }
export function sum(from, to, mine) { // mine: Map dzień → metry w dół
  const a = day(from), b = day(to), inn = k => k >= a && k <= b, near = Object.entries(st.near).map(([p, o]) => ({ name: st.names[p] ?? '?', ms: Object.entries(o).reduce((s, [k, v]) => s + (inn(k) ? v : 0), 0) })).filter(x => x.ms > 6e4).sort((x, y) => y.ms - x.ms);
  const riv = Object.entries(st.days).map(([p, o]) => { let n = 0, win = 0, gap = 0; for (const [k, v] of Object.entries(o)) { const m = mine.get(k); if (!inn(k) || !m || !v[0]) continue; n++; if (m > v[0]) win++; gap += Math.abs(m - v[0]) / Math.max(m, v[0]); } return { name: st.names[p] ?? '?', n, win, lose: n - win, gap: n ? gap / n : 1 }; }).filter(x => x.n).sort((x, y) => (x.gap - .06 * Math.min(x.n, 8)) - (y.gap - .06 * Math.min(y.n, 8)));
  return { near, rival: riv[0] ?? null };
}
export { day };
