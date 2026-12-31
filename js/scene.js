// Niebo nad rejonem: prawdziwe położenie słońca, sylwetka gór z danych o terenie, pogoda i światło ambientowe.
import { S } from './settings.js';
import { mix, speedColor } from './map.js';
const R = Math.PI / 180;
export function sun(t, lat, lon) {
  const d = t / 864e5 - 10957.5, g = (357.529 + .98560028 * d) * R, L = (280.459 + .98564736 * d) * R + (1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * R, e = 23.439 * R;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)), dec = Math.asin(Math.sin(e) * Math.sin(L)), H = ((280.46061837 + 360.98564736629 * d + lon) % 360) * R - ra;
  const alt = Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(lat * R) - Math.sin(lat * R) * Math.cos(H));
  return { alt: alt / R, az: (az / R + 360) % 360 };
}
// Najbliższy wschód lub zachód (ms) w ciągu doby.
export function nextSun(t, lat, lon) { const up = sun(t, lat, lon).alt > -.83; for (let k = t; k < t + 864e5; k += 60000) if ((sun(k, lat, lon).alt > -.83) !== up) return { t: k, set: up }; return null; }

const SKY = [[-14, '#0a1428', '#22325a'], [-6, '#1d2a55', '#8a6a92'], [-1, '#3f5c97', '#f0957a'], [6, '#5a8fcd', '#ffd0a0'], [16, '#3c8bd9', '#cfe8f8'], [70, '#2f80d2', '#c4e3f7']];
const skyAt = a => { if (a <= SKY[0][0]) return SKY[0].slice(1); for (let i = 1; i < SKY.length; i++) if (a < SKY[i][0]) { const p = SKY[i - 1], q = SKY[i], f = (a - p[0]) / (q[0] - p[0]); return [mix(p[1], q[1], f), mix(p[2], q[2], f)]; } return SKY.at(-1).slice(1); };
export function skyCard(e, t) {
  const s = sun(t, e.origin[1], e.origin[0]), [a, b] = skyAt(s.alt), { m, data } = e.grid, N = 72, W = 400, H = 190, bands = [[0, .4], [.4, .7], [.7, 1]];
  let lo = Infinity, hi = -Infinity; const rows = bands.map(([p, q]) => Array.from({ length: N }, (_, i) => {
    let h = -Infinity; const x0 = Math.floor(i / N * m.nx), x1 = Math.max(x0 + 1, Math.floor((i + 1) / N * m.nx)); for (let j = Math.floor(p * m.ny); j < Math.floor(q * m.ny); j += 3) for (let x = x0; x < x1; x += 2) h = Math.max(h, data[j * m.nx + x]);
    lo = Math.min(lo, h); hi = Math.max(hi, h); return h;
  }));
  const day = Math.max(0, Math.min(1, (s.alt + 8) / 14)), far = mix(b, mix('#16233c', '#7f9fbe', day), .45), near = mix('#0c1626', '#f4f8fb', day), sx = (((s.az - 90 + 360) % 360) / 180) * W, sy = 112 - Math.min(90, s.alt * 3.2);
  const path = (r, k) => { const y = h => 168 - (h - lo) / (hi - lo || 1) * (98 - k * 26) + k * 9, p = r.map((h, i) => `${(i / (N - 1) * W).toFixed(1)},${y(h).toFixed(1)}`); return `M0,${H}L${p.join('L')}L${W},${H}Z`; };
  const stars = s.alt < -6 ? Array.from({ length: 34 }, (_, i) => `<circle cx="${(i * 137.5) % W}" cy="${(i * 53.7) % 86 + 4}" r="${i % 3 ? .7 : 1.2}"/>`).join('') : '';
  return `<svg class="sky" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".8" stop-color="${b}"/></linearGradient><radialGradient id="gl"><stop stop-color="#fff3d6" stop-opacity=".9"/><stop offset=".25" stop-color="#ffe2ae" stop-opacity=".45"/><stop offset="1" stop-color="#ffd59a" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#gs)"/><g fill="#fff" opacity=".8">${stars}</g>${s.alt > -5 ? `<circle cx="${sx.toFixed(0)}" cy="${sy.toFixed(0)}" r="80" fill="url(#gl)"/><circle cx="${sx.toFixed(0)}" cy="${sy.toFixed(0)}" r="9" fill="#fff8e6"/>` : ''}
    ${rows.map((r, i) => [r, i]).map(([r, i]) => `<path d="${path(r, i)}" fill="${mix(far, near, i / 2)}"/>`).join('')}</svg>`;
}
export const isDark = e => sun(Date.now(), e.origin[1], e.origin[0]).alt < -3;

// --- pogoda na szczycie (Open-Meteo)
export const KIND = c => c === 0 ? 'bezchmurnie' : c < 3 ? 'lekkie chmury' : c === 3 ? 'pochmurno' : c < 50 ? 'mgła' : c < 70 && c !== 56 && c !== 57 ? 'deszcz' : c < 80 || c === 85 || c === 86 ? 'śnieg' : c < 90 ? 'przelotny deszcz' : 'burza';
const wx = new Map();
export async function weather(e) {
  if (!S.weather || S.saver || !navigator.onLine) return null; const old = wx.get(e.id); if (old && Date.now() - old.t < 18e5) return old.w;
  const top = Math.round(e.geo.lifts.features.reduce((m, f) => Math.max(m, f.properties.top ?? 0), 0)) || 2000, [lon, lat] = e.origin;
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&elevation=${top}&current=temperature_2m,wind_speed_10m,weather_code&daily=snowfall_sum&past_days=1&forecast_days=2&timezone=auto`);
  if (!r.ok) throw new Error('pogoda'); const j = await r.json(), sn = j.daily?.snowfall_sum ?? [], c = j.current; if (!Number.isFinite(c?.temperature_2m)) return null;
  const w = { top, temp: c.temperature_2m, wind: c.wind_speed_10m / 3.6, kind: KIND(c.weather_code), fresh: (sn[0] ?? 0) + (sn[1] ?? 0), next: sn[2] ?? 0 }; wx.set(e.id, { t: Date.now(), w }); return w;
}

// --- światło ambientowe: brzegi ekranu w kolorze prędkości
const amb = document.getElementById('amb'); let was = '';
export function glow(v) {
  const c = v == null || !S.ambient ? '' : speedColor(v), k = `${c}|${S.ambient}`; if (k === was) return; was = k;
  amb.style.color = c || 'transparent'; amb.dataset.on = c ? S.ambient : 0; document.documentElement.style.setProperty('--spd', c || 'var(--me)');
}

// --- dźwięk i głos
let ac; export const unlock = (voice = S.voice) => { try { ac ??= new AudioContext(); ac.resume(); if (voice && globalThis.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch { /* bez dźwięku */ } };
export function beep() { if (!ac) return; const t = ac.currentTime; for (const k of [0, .2]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 1150; g.gain.setValueAtTime(.0001, t + k); g.gain.exponentialRampToValueAtTime(.5, t + k + .02); g.gain.exponentialRampToValueAtTime(.0001, t + k + .15); o.connect(g).connect(ac.destination); o.start(t + k); o.stop(t + k + .16); } }
export function say(s, lang) { try { const u = new SpeechSynthesisUtterance(s); u.lang = lang; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* brak głosu */ } }
