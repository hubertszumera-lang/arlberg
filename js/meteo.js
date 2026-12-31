// Pogoda godzina po godzinie: najwyższy wyciąg i miejscowość na dole (Open-Meteo).
import { S } from './settings.js';
import { t, locale } from './i18n.js';
import { U, num, kmh, alt, esc } from './fmt.js';
import { dist } from './geo.js';
import { KIND } from './scene.js';
const cache = new Map(), pt = f => ({ lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1], name: f.properties.name });
export function places(e, here) {
  const L = e.geo.lifts.features, hi = L.reduce((a, b) => (b.properties.top ?? 0) > (a?.properties.top ?? 0) ? b : a, null); if (!hi) return null; const c = hi.geometry.coordinates.at(-1), top = { lon: c[0], lat: c[1], h: hi.properties.top, name: null };
  const base = L.map(l => ({ lon: l.geometry.coordinates[0][0], lat: l.geometry.coordinates[0][1] })), towns = (e.geo.points?.features ?? []).filter(f => f.properties.k === 'town').map(pt); let town = null;
  if (here) town = towns.map(p => [dist(p, here), p]).sort((a, b) => a[0] - b[0]).find(x => x[0] < 6000)?.[1]; // blisko mnie
  town ??= towns.map(p => [base.filter(b => dist(b, p) < 2200).length, p]).sort((a, b) => b[0] - a[0])[0]?.[1];
  if (!town) { const lo = L.reduce((a, b) => (b.properties.bot ?? 9e9) < (a.properties.bot ?? 9e9) ? b : a), q = lo.geometry.coordinates[0]; town = { lon: q[0], lat: q[1], name: t('Dolna stacja') }; }
  return { top, town: { ...town, h: Math.round(e.elev(town.lon, town.lat) ?? 1000) } };
}
export async function hours(e, here) {
  const p = places(e, here); if (!p) throw new Error('pogoda'); const k = `${e.id}|${p.town.name}`, old = cache.get(k); if (old && Date.now() - old.at < 18e5) return old; const q = f => [p.top, p.town].map(f).join(',');
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${q(x => x.lat.toFixed(2))}&longitude=${q(x => x.lon.toFixed(2))}&elevation=${q(x => x.h)}&hourly=temperature_2m,weather_code,wind_speed_10m,wind_gusts_10m,snowfall,rain,is_day&forecast_days=2&timezone=auto`); if (!r.ok) throw new Error('pogoda');
  const j = await r.json(), part = i => { const h = j[i].hourly; return h.time.map((s, n) => ({ d: s.slice(0, 10), h: +s.slice(11, 13), temp: h.temperature_2m[n], code: h.weather_code[n], wind: h.wind_speed_10m[n] / 3.6, gust: h.wind_gusts_10m[n] / 3.6, snow: h.snowfall[n] ?? 0, rain: h.rain[n] ?? 0, day: h.is_day[n] })); };
  const o = { at: Date.now(), ...p, a: part(0), b: part(1), now: new Date(Date.now() + j[0].utc_offset_seconds * 1000).toISOString() }; cache.set(k, o); return o;
}
const CL = '<path d="M7 18h10a4 4 0 0 0 .6-7.9A6 6 0 0 0 6.1 11.6 3.2 3.2 0 0 0 7 18Z" class="cl"/>', SUN = '<g class="su"><circle cx="12" cy="12" r="4.4"/><path d="M12 3.2v2M12 18.8v2M3.2 12h2M18.8 12h2M5.8 5.8l1.4 1.4M16.8 16.8l1.4 1.4M18.2 5.8l-1.4 1.4M7.2 16.8l-1.4 1.4"/></g>', MOON = '<path class="mo" d="M19 14.5A8 8 0 1 1 10 4.5a6.5 6.5 0 0 0 9 10Z"/>';
export function pic(code, day = 1) {
  const k = KIND(code), dots = (c, n) => `<g class="${c}" transform="translate(0 1)">${n}</g>`, up = `<g transform="translate(0 -3)">${CL}</g>`;
  const b = { bezchmurnie: day ? SUN : MOON, 'lekkie chmury': `<g transform="translate(${day ? '4 -4) scale(.85' : '7 -2) scale(.7'})">${day ? SUN : MOON}</g>${CL}`, pochmurno: CL, mgła: `${up}<path d="M5 18h14M7 21h10" class="fo"/>`, deszcz: up + dots('ra', '<path d="m9 17-1 3M13 17l-1 3M17 17l-1 3"/>'), 'przelotny deszcz': up + dots('ra', '<path d="m10 17-1 3M15 17l-1 3"/>'), śnieg: up + dots('sn', '<path d="M8 18.5h.01M12 20.5h.01M16 18.5h.01"/>'), burza: `${up}<path class="su" d="m13 14-3 4h3l-2 4"/>` }[k];
  return `<svg class="wi" viewBox="0 0 24 24" role="img" aria-label="${t(k)}">${b ?? CL}</svg>`;
}
const deg = c => `${num(S.unit === 'mi' ? c * 1.8 + 32 : c).replace('-', '−')}°`;
export function render(w, day) {
  const d0 = w.now.slice(0, 10), days = [...new Set(w.a.map(x => x.d))], d = days[Math.max(0, days.indexOf(d0)) + day] ?? days.at(-1), nowH = day ? -1 : +w.now.slice(11, 13), pick = a => a.filter(x => x.d === d && Number.isFinite(x.temp)), A = pick(w.a), B = pick(w.b); if (!A.length) return `<p>${t('Brak prognozy.')}</p>`;
  const box = (name, h, a) => { const T = a.map(x => x.temp), sn = a.reduce((s, x) => s + x.snow, 0), ra = a.reduce((s, x) => s + x.rain, 0), noon = a.find(x => x.h === (nowH >= 0 ? nowH : 12)) ?? a[0]; return `<div><h2>${esc(name)}</h2><small>${alt(h)} ${U.h}</small><p>${pic(noon.code, noon.day)}<b>${deg(noon.temp)}</b></p><small>${deg(Math.min(...T))} … ${deg(Math.max(...T))}<br>${t('porywy {0}', `${kmh(Math.max(...a.map(x => x.gust)))} ${U.v}`)}${sn >= .5 ? `<br>${t('śnieg {0} cm', num(sn))}` : ''}${ra >= .5 ? `<br>${t('deszcz {0} mm', num(ra))}` : ''}</small></div>`; };
  // wykres temperatury: dwie linie na jednej osi, podpisane na końcach
  const all = [...A, ...B].map(x => x.temp), lo = Math.min(...all), hi = Math.max(...all), W = 320, H = 92, X = h => 4 + h / 23 * 268, Y = v => 80 - (v - lo) / (hi - lo || 1) * 66, L = a => 'M' + a.map(x => `${X(x.h).toFixed(1)},${Y(x.temp).toFixed(1)}`).join('L'), ya = Y(A.at(-1).temp), yb = Y(B.at(-1).temp), gap = Math.abs(ya - yb) < 15 ? (15 - Math.abs(ya - yb)) / 2 : 0, up = ya < yb ? -gap : gap;
  const zero = lo < 0 && hi > 0 ? `<path class="z" d="M4 ${Y(0).toFixed(1)}H272"/><text x="4" y="${(Y(0) - 4).toFixed(1)}">0°</text>` : '';
  return `<div class="two">${box(t('Szczyt'), w.top.h, A)}${box(w.town.name, w.town.h, B)}</div>
    <svg class="tc" viewBox="0 0 ${W} ${H}" role="img" aria-label="${t('Temperatura w ciągu dnia')}">${zero}${nowH >= 0 ? `<path class="n" d="M${X(nowH)} 6V84"/>` : ''}<path class="b" d="${L(B)}"/><path class="a" d="${L(A)}"/><text x="278" y="${(ya + 4 + up).toFixed(1)}">${t('szczyt')}</text><text x="278" y="${(yb + 4 - up).toFixed(1)}">${t('dół')}</text></svg>
    <ol class="hrs"><li class="hd"><span></span><span>${t('Szczyt')}</span><span>${t('Wiatr')}</span><span>${esc(w.town.name)}</span></li>${A.map((x, i) => x.h < (nowH >= 0 ? nowH : 6) ? '' : `<li ${x.h === nowH ? 'class="now-h"' : ''}><time>${String(x.h).padStart(2, '0')}:00</time><span>${pic(x.code, x.day)}<b>${deg(x.temp)}</b>${x.snow >= .1 ? `<small>${num(x.snow, 1)} cm</small>` : ''}</span><span>${kmh(x.wind)}<small> ${U.v}</small></span><span>${B[i] ? `${pic(B[i].code, B[i].day)}<b>${deg(B[i].temp)}</b>` : ''}</span></li>`).join('')}</ol><p class="mut">Open-Meteo, ${new Date(w.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' })}. ${t('To prognoza z modelu, na grani bywa inaczej.')}</p>`;
}
