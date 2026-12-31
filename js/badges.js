// Odznaki za ośrodki. Liczy się dopiero zjazd w ośrodku, samo pobranie mapy ani bycie na miejscu nie wystarczy.
import { index, inside } from './region.js';
import { esc } from './fmt.js';
export const keyOf = s => `${s.name}|${s.cc}`;
// res: wynik analizy dnia, env: rejon, w którym liczono trasy (może nie być żaden).
export async function spotsOf(res, env) {
  const out = new Map(), put = (name, cc) => out.set(`${name}|${cc}`, { name, cc }); let rest = [];
  for (const g of res.segs) { if (g.type !== 'run' || g.drop < 40) continue; if (env?.name && g.pistes?.some(p => !p.off)) { const p = res.pts[(g.a + g.b) >> 1]; if (env.id === 'arlberg' && p.lon < 10.083 && p.lat < 47.131) put('Sonnenkopf', 'AT'); else put(env.name, env.cc ?? ''); } else rest.push(res.pts[(g.a + g.b) >> 1]); }
  if (env?.box) rest = rest.filter(p => !inside(env.box, p.lon, p.lat)); // poza trasą w tym samym rejonie: nic nie dodajemy
  if (rest.length) { const a = await index(); for (const p of rest) { const x = a.find(x => inside([x[2] - .004, x[3] - .003, x[4] + .004, x[5] + .003], p.lon, p.lat)); if (x) put(x[0], x[1]); } }
  return [...out.values()];
}
const rnd = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
// Każdy ośrodek ma własny, zawsze taki sam widok gór. Obwódka: brąz od 1 dnia, srebro od 3, złoto od 7.
export function medal(s, days = 1) {
  const r = rnd(keyOf(s)), H = Math.round(r() * 360), rim = days >= 7 ? ['#ffe08a', '#c98a00'] : days >= 3 ? ['#f3f7fa', '#8e9ba6'] : ['#eebd93', '#9c5a2b'], id = `m${Math.floor(r() * 1e9)}`, ridge = (y, h, n) => { let p = 'M0 100'; const w = 100 / n; for (let i = 0; i < n; i++) p += ` L${(w * i + (i ? 0 : -6)).toFixed(1)} ${(y - h * r() * .3).toFixed(1)} L${(w * (i + .35 + r() * .3)).toFixed(1)} ${(y - h * (.62 + r() * .5)).toFixed(1)}`; return `${p} L106 ${y}V100Z`; };
  return `<svg class="medal" viewBox="0 0 100 100" role="img" aria-label="${esc(s.name)}"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop stop-color="hsl(${H} 62% 42%)"/><stop offset="1" stop-color="hsl(${(H + 40) % 360} 74% 74%)"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${rim[0]}"/><stop offset="1" stop-color="${rim[1]}"/></linearGradient><clipPath id="${id}c"><circle cx="50" cy="50" r="42"/></clipPath></defs>
    <circle cx="50" cy="50" r="49" fill="url(#${id}b)"/><g clip-path="url(#${id}c)"><rect width="100" height="100" fill="url(#${id}a)"/><circle cx="${(26 + r() * 48).toFixed(0)}" cy="${(24 + r() * 10).toFixed(0)}" r="7" fill="#fff" opacity=".92"/><path d="${ridge(66, 26, 3)}" fill="hsl(${H} 40% 48%)" opacity=".75"/><path d="${ridge(80, 34, 2)}" fill="#fff"/><path d="${ridge(94, 18, 3)}" fill="hsl(${H} 45% 26%)"/></g><circle cx="50" cy="50" r="42" fill="none" stroke="#0003" stroke-width="1.5"/></svg>`;
}
export const flag = cc => /^[A-Z]{2}$/.test(cc) ? String.fromCodePoint(...[...cc].map(c => 127397 + c.charCodeAt(0))) : '';
