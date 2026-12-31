// Karta dnia: obraz do wysłania znajomym albo na relację. Każdy motyw ma własne tło i układ, dane są te same.
// draw() rysuje w dowolnym rozmiarze, więc miniatury w wyborze motywu to prawdziwe karty, a nie obrazki.
import { t, plu } from './i18n.js';
import { APP } from './nazwa.js';
import { S } from './settings.js';
import { down } from './sports.js';
import { toLL } from './geo.js';
import { U, num, kmh, alt, km, date, dur } from './fmt.js';
import { LOOK, speedColor } from './map.js';
import { hexOf, tone } from './icons.js';
export const W = 1080, H = 1350;
export const THEMES = [['noc', 'Noc'], ['zorza', 'Zorza'], ['zachod', 'Zachód słońca'], ['puch', 'Świeży puch'], ['neon', 'Neon'], ['retro', 'Retro'], ['mapa', 'Warstwice'], ['wynik', 'Wynik'], ['foto', 'Zdjęcie']];
export const fonts = () => Promise.all([500, 600, 700].map(w => document.fonts.load(`${w} 40px Barlow`, 'aąż')));
const rnd = s => () => { s = Math.imul(s ^ s >>> 15, 2246822507); s = Math.imul(s ^ s >>> 13, 3266489909); return ((s ^= s >>> 16) >>> 0) / 4294967296; };

// Dane karty policzone raz: ślad w kawałkach o jednym kolorze, sylwetka dnia i napisy.
export function facts(view, place, env) {
  const { stats: s, pts, segs, day } = view, d = km(s.dist).split(' '), go = down(day), n = pts.length;
  let a = Infinity, b = -Infinity, e = Infinity, f = -Infinity; for (const p of pts) { a = Math.min(a, p.x); b = Math.max(b, p.x); e = Math.min(e, p.y); f = Math.max(f, p.y); }
  const box = { x: (a + b) / 2, y: (e + f) / 2, w: Math.max(400, b - a), h: Math.max(400, f - e) }, near = Math.max(box.w, box.h) / 900, lifts = [], runs = [];
  for (const q of segs) {
    if (q.type === 'lift') { lifts.push([pts[q.a].x, pts[q.a].y, pts[q.b].x, pts[q.b].y]); continue; }
    let c = null, last = pts[q.a]; for (let i = q.a + 1; i <= q.b; i++) { const p = pts[i]; if (p.gap) { c = null; last = p; continue; } if (i < q.b && Math.hypot(p.x - last.x, p.y - last.y) < near) continue; const v = Math.round(p.v * 1.5) / 1.5; if (!c || c.v !== v) runs.push(c = { v, xy: [last.x, last.y] }); c.xy.push(p.x, p.y); last = p; }
  }
  const N = 180, hs = Array.from({ length: N + 1 }, (_, i) => pts[Math.min(n - 1, Math.floor(i / N * (n - 1)))].hs), lo = Math.min(...hs), hi = Math.max(...hs);
  const cells = go ? [[num(s.runs), '', plu(s.runs, 'zjazd')], [alt(s.drop), U.h, t('w dół')]] : [[dur(s.ski), '', t('w ruchu')], [alt(s.up), U.h, t('w górę')]]; cells.push([d[0], d[1], t('dystans')], [kmh(s.max), U.v, t('maks.')]);
  return { box, lifts, runs, hs: hs.map(h => (h - lo) / (hi - lo || 1)), cells, wide: !go, place, env, seed: Math.floor((day.start ?? 1) / 1000) | 1, when: day.demo ? t('Przykładowy dzień (symulacja)') : date(day.start) };
}

const grad = (x, y0, y1, ...c) => { const g = x.createLinearGradient(0, y0, 0, y1); c.forEach((q, i) => Array.isArray(q) ? g.addColorStop(...q) : g.addColorStop(i / (c.length - 1), q)); return g; }, fill = (x, f, y = 0, h = H) => { x.fillStyle = f; x.fillRect(0, y, W, h); };
const ridge = (x, F, y0, h, col, edge) => { x.beginPath(); F.hs.forEach((v, i) => x.lineTo(i / 180 * W, y0 - v * h)); if (edge) { x.strokeStyle = edge; x.lineWidth = 5; x.lineJoin = 'round'; x.stroke(); } x.lineTo(W, H + 9); x.lineTo(0, H + 9); x.fillStyle = col; x.fill(); };
// Napis zmniejsza się, aż zmieści się w podanej szerokości.
const put = (x, s, px, py, size, col, { w = 700, al = 'left', max = 940, sp = 0 } = {}) => { x.fillStyle = col; x.textAlign = al; if ('letterSpacing' in x) x.letterSpacing = `${sp}px`; do x.font = `${w} ${size}px Barlow`; while (x.measureText(s).width > max && --size > 20); x.fillText(s, px, py); const k = x.measureText(s).width; if (sp) x.letterSpacing = '0px'; return k; };
const row = (x, F, y, col, soft, at = F.wide ? [70, 320, 565, 815] : [70, 250, 565, 815]) => F.cells.forEach(([n, u, l], i) => { const w = put(x, n, at[i], y, 74, col, { max: 230 }); if (u) put(x, u, at[i] + w + 8, y, 30, soft, { w: 600 }); put(x, l, at[i], y + 44, 30, soft, { w: 500 }); });
const head = (x, F, col, soft) => { put(x, F.place, 70, 130, 76, col); put(x, F.when, 70, 184, 38, soft, { w: 500 }); };
const flake = (x, px, py, r, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); for (let k = 0; k < 6; k++) { const c = Math.cos(k * Math.PI / 3 + .3), s = Math.sin(k * Math.PI / 3 + .3), at = (u, v) => [px + (c * u - s * v) * r, py + (s * u + c * v) * r]; x.moveTo(px, py); x.lineTo(...at(1, 0)); for (const u of [.45, .7]) { x.moveTo(...at(u + .2, .2)); x.lineTo(...at(u, 0)); x.lineTo(...at(u + .2, -.2)); } } x.stroke(); };
const AREA = { cx: W / 2, cy: 585, w: 900, h: 610 };

// Prawdziwy teren pod śladem: cieniowanie zbocza i warstwice co 100 m z siatki wysokości rejonu.
function terrain(x, F, place, col) {
  const { env, box } = F, k = place(1, 0)[0] - place(0, 0)[0], w = 180, h = 225, z = new Float32Array(w * h).fill(NaN), [ox, oy] = place(0, 0); let any = false;
  if (env?.elev) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const v = env.elev(...toLL((i / (w - 1) * W - ox) / k, -(j / (h - 1) * H - oy) / k)); if (Number.isFinite(v)) { z[j * w + i] = v; any = true; } }
  if (!any) { const R = rnd(F.seed), p = Array.from({ length: 5 }, () => [R() * w, R() * h, 24 + R() * 50, 500 + R() * 700]); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) z[j * w + i] = 1200 + p.reduce((s, q) => s + q[3] * Math.exp(-((i - q[0]) ** 2 + (j - q[1]) ** 2) / (2 * q[2] ** 2)), 0); }
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h), rgb = q => [1, 3, 5].map(i => parseInt(q.slice(i, i + 2), 16)), A = rgb(col[0]), B = rgb(col[1]), cell = W / w / (k || 1);
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 4) { const at = (a, b) => z[Math.max(0, Math.min(h - 1, b)) * w + Math.max(0, Math.min(w - 1, a))], dx = (at(i + 1, j) - at(i - 1, j)) / (2 * cell), dy = (at(i, j + 1) - at(i, j - 1)) / (2 * cell), f = Math.max(0, Math.min(1, .42 + (dx + dy) * .62)) || 0; for (let q = 0; q < 3; q++) d.data[o + q] = A[q] + (B[q] - A[q]) * f; d.data[o + 3] = 255; }
  g.putImageData(d, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, W, H);
  const sx = W / (w - 1), sy = H / (h - 1), lines = { 0: new Path2D(), 1: new Path2D() };
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) {
    const q = [z[j * w + i], z[j * w + i + 1], z[(j + 1) * w + i + 1], z[(j + 1) * w + i]], lo = Math.min(...q), hi = Math.max(...q); if (!(hi > lo)) continue;
    for (let l = Math.ceil(lo / 100) * 100; l < hi; l += 100) { const e = [], C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]; for (let s = 0; s < 4; s++) { const a = q[s], b = q[(s + 1) % 4]; if (a < l === b < l) continue; const f = (l - a) / (b - a), p = C[s], r = C[(s + 1) % 4]; e.push([(p[0] + (r[0] - p[0]) * f) * sx, (p[1] + (r[1] - p[1]) * f) * sy]); } for (let s = 0; s + 1 < e.length; s += 2) { const P = lines[l % 500 ? 0 : 1]; P.moveTo(...e[s]); P.lineTo(...e[s + 1]); } }
  }
  x.lineCap = 'round'; x.strokeStyle = `${col[2]}66`; x.lineWidth = 1.6; x.stroke(lines[0]); x.strokeStyle = `${col[2]}b0`; x.lineWidth = 3.4; x.stroke(lines[1]);
}

// Motyw: back (tło), front (napisy), s (kolory prędkości), halo (obwódka śladu), lift (wyciągi), area (miejsce na ślad).
const LOOKS = {
  noc: { s: LOOK.dark.s, halo: '#0b1626aa', lift: '#ffffff55',
    back(x, F) { fill(x, grad(x, 0, H, [0, '#0d1a2c'], [.62, '#274565'], [1, '#c9785f'])); ridge(x, F, 1010, 150, '#1b304a'); ridge(x, F, 1085, 105, '#0f1d2f'); fill(x, '#0f1d2f', 1084); },
    front(x, F) { head(x, F, '#fff', '#c9d8e6'); row(x, F, 1212, '#fff', '#c9d8e6'); put(x, APP, 70, 1318, 28, '#8fa5b8', { w: 600 }); } },
  zorza: { s: ['#8ff7ff', '#a5ff8f', '#fff383', '#ff93d6', '#ffffff'], halo: '#04101eb8', lift: '#c9ffe85c',
    back(x, F) {
      const R = rnd(F.seed); fill(x, grad(x, 0, 1050, '#050a24', '#0a2747', '#0f5a66')); x.fillStyle = '#fff'; for (let i = 0; i < 150; i++) { x.globalAlpha = .25 + R() * .7; x.beginPath(); x.arc(R() * W, R() * 760, 1 + R() * 2.4, 0, 7); x.fill(); } x.globalAlpha = 1; x.globalCompositeOperation = 'screen';
      for (const [y, h, lo, hi, al] of [[330, 330, '#19f59a', '#5a3bff', .5], [540, 390, '#2bffb5', '#b53bff', .62], [760, 300, '#12d6c0', '#2f7bff', .42]]) { const a = R() * 6, b = R() * 6, c = R() * 6; for (let px = 0; px < W; px += 5) { const y0 = y + Math.sin(px * .0043 + a) * 95 + Math.sin(px * .0125 + b) * 26, q = h * (.62 + .38 * Math.sin(px * .0085 + c)) * (.86 + .14 * Math.sin(px * .061 + a)), g = x.createLinearGradient(0, y0 - q, 0, y0 + 46); g.addColorStop(0, `${hi}00`); g.addColorStop(.45, `${hi}70`); g.addColorStop(.86, lo); g.addColorStop(1, `${lo}00`); x.globalAlpha = al * (.72 + .28 * Math.sin(px * .021 + c)); x.fillStyle = g; x.fillRect(px, y0 - q, 5.6, q + 46); } }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; ridge(x, F, 1015, 150, '#0a2a3b', '#49f5b85c'); ridge(x, F, 1090, 105, '#061722'); fill(x, '#061722', 1088);
    },
    front(x, F) { head(x, F, '#fff', '#c3f3e2'); row(x, F, 1212, '#fff', '#8fe9c9'); put(x, APP, 70, 1318, 28, '#63c9a8', { w: 600 }); } },
  zachod: { s: ['#ffffff', '#fff1a6', '#ffd61f', '#7df3ff', '#22d3ff'], halo: '#4a1650b0', lift: '#ffffff80',
    back(x, F) {
      fill(x, grad(x, 0, 1080, '#35185f', '#8d2a7c', '#e8466a', '#ff8a4c', '#ffd077')); const g = x.createRadialGradient(770, 860, 60, 770, 860, 520); g.addColorStop(0, '#fff2b8'); g.addColorStop(.28, '#ffd27aa0'); g.addColorStop(1, '#ffb36b00'); fill(x, g); x.fillStyle = '#fff6d4'; x.beginPath(); x.arc(770, 860, 122, 0, 7); x.fill();
      x.fillStyle = '#ffffff26'; for (const [px, py, w] of [[180, 705, 420], [860, 640, 340], [420, 800, 300], [980, 770, 260]]) { x.beginPath(); x.ellipse(px, py, w / 2, 9, 0, 0, 7); x.fill(); } ridge(x, F, 1000, 170, '#a8386f'); ridge(x, F, 1055, 135, '#6a2468'); ridge(x, F, 1100, 90, '#35154d'); fill(x, '#35154d', 1098);
    },
    front(x, F) { head(x, F, '#fff', '#ffd9e4'); row(x, F, 1212, '#fff', '#ffc08f'); put(x, APP, 70, 1318, 28, '#ff9d7a', { w: 600 }); } },
  puch: { s: LOOK.light.s, halo: '#ffffffe6', lift: '#4b7aa57a',
    back(x, F) {
      const R = rnd(F.seed); fill(x, grad(x, 0, 1100, '#a9d6f7', '#d8edfc', '#f7fbff')); for (const [px, py, r, w] of [[960, 190, 130, 10], [120, 560, 78, 7], [930, 760, 94, 8], [560, 300, 46, 5]]) flake(x, px, py, r, '#ffffffc4', w); x.fillStyle = '#fff'; for (let i = 0; i < 130; i++) { x.globalAlpha = .45 + R() * .55; x.beginPath(); x.arc(R() * W, R() * 1000, 2 + R() * 6, 0, 7); x.fill(); } x.globalAlpha = 1;
      ridge(x, F, 1010, 160, '#bcdcf3', '#ffffff'); ridge(x, F, 1095, 110, '#ffffff'); fill(x, grad(x, 1090, H, '#ffffff', '#e6f2fb'), 1093);
    },
    front(x, F) { head(x, F, '#0f2c4a', '#2d587f'); row(x, F, 1212, '#0b5fae', '#4c6f90'); put(x, APP, 70, 1318, 28, '#6a8caa', { w: 600 }); } },
  neon: { s: ['#19f0ff', '#3f9bff', '#a45bff', '#ff3df2', '#fff36b'], halo: '#0a0618c0', lift: '#8f7bff80', glow: true, area: { cx: W / 2, cy: 560, w: 880, h: 560 },
    back(x, F) {
      fill(x, grad(x, 0, 930, '#080414', '#1a0a3c', '#5a1072')); const y = 930; x.save(); x.beginPath(); x.arc(W / 2, y - 20, 300, 0, 7); x.clip(); fill(x, grad(x, y - 320, y, '#ffe45c55', '#ff3d9a66', '#ff2fd188')); x.fillStyle = '#2a0b50'; for (let i = 0; i < 8; i++) x.fillRect(0, y - 30 - i * 34, W, 5 + (8 - i) * 1.9); x.restore();
      ridge(x, F, y + 2, 120, '#12062a', '#ff4fd8'); fill(x, grad(x, y, H, '#2b0a4e', '#0a0416'), y); x.strokeStyle = '#ff4fd8'; for (let i = -14; i <= 14; i++) { x.globalAlpha = .34; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 + i * 46, y); x.lineTo(W / 2 + i * 210, H); x.stroke(); } for (let i = 0; i < 9; i++) { x.globalAlpha = .16 + i * .045; const q = y + (i / 8) ** 2.1 * (H - y); x.beginPath(); x.moveTo(0, q); x.lineTo(W, q); x.stroke(); } x.globalAlpha = 1; fill(x, grad(x, 1090, 1170, '#0a041600', '#0a0416d9'), 1090);
    },
    front(x, F) { x.shadowColor = '#19f0ff'; x.shadowBlur = 34; put(x, F.place.toUpperCase(), W / 2, 138, 78, '#eaffff', { al: 'center', sp: 6 }); x.shadowBlur = 0; put(x, F.when, W / 2, 192, 38, '#ff9df0', { w: 500, al: 'center' }); row(x, F, 1218, '#fff', '#6ff3ff'); put(x, APP, 70, 1322, 28, '#ff7be6', { w: 600 }); } },
  retro: { s: ['#f0a92e', '#e2711d', '#c2352b', '#7a2136', '#1f3a4d'], halo: '#fbf0d9f2', lift: '#1f3a4d80', area: { cx: W / 2, cy: 500, w: 780, h: 520 },
    back(x, F) {
      fill(x, '#f6e7c6'); x.save(); x.beginPath(); x.rect(52, 52, W - 104, H - 104); x.clip(); fill(x, '#f9edd2'); for (const [r, c] of [[470, '#f3c15a'], [392, '#ec9a3c'], [314, '#df6b2f'], [236, '#c2402f']]) { x.fillStyle = c; x.beginPath(); x.arc(W / 2, 830, r, Math.PI, 0); x.fill(); } x.fillStyle = '#f9edd2'; x.beginPath(); x.arc(W / 2, 830, 158, Math.PI, 0); x.fill();
      ridge(x, F, 870, 150, '#4f8f8b'); ridge(x, F, 936, 120, '#2c6468'); ridge(x, F, 984, 66, '#1f3a4d'); fill(x, '#1f3a4d', 980); x.restore(); x.strokeStyle = '#1f3a4d'; x.lineWidth = 6; x.strokeRect(52, 52, W - 104, H - 104);
    },
    front(x, F) { put(x, F.place.toUpperCase(), W / 2, 1086, 92, '#f9edd2', { al: 'center', max: 880, sp: 2 }); put(x, `${F.when}  ·  ${APP}`, W / 2, 1132, 32, '#f3c15a', { w: 600, al: 'center', max: 860 }); row(x, F, 1236, '#fff', '#a9cdc9', F.wide ? [92, 330, 575, 805] : [92, 262, 575, 805]); } },
  mapa: { s: LOOK.dark.s, halo: '#0a121ab8', lift: '#ffffffa0',
    back(x, F, place) { const c = hexOf(S.accent); terrain(x, F, place, [tone(c, .2, .8), tone(c, .62, .9), tone(c, .93, .3)]); const d = tone(c, .15, .6); fill(x, grad(x, 0, 300, `${d}ee`, `${d}00`), 0, 300); fill(x, grad(x, 960, 1150, `${d}00`, `${d}f2`), 960); },
    front(x, F) { const c = hexOf(S.accent), p = tone(c, .88, .45); head(x, F, '#fff', p); row(x, F, 1212, '#fff', p); put(x, APP, 70, 1318, 28, p, { w: 600 }); } },
  wynik: { s: ['#1b1464', '#3a1fa0', '#7a1fb0', '#c01c7c', '#e8132f'], halo: '#ffd23f', lift: '#1b146466', area: { cx: W / 2, cy: 895, w: 900, h: 350 },
    back(x, F) {
      fill(x, '#ffd23f'); x.fillStyle = '#ffbf1f'; for (let i = -2; i < 9; i++) { x.beginPath(); x.moveTo(i * 190, H); x.lineTo(i * 190 + 700, 0); x.lineTo(i * 190 + 790, 0); x.lineTo(i * 190 + 90, H); x.fill(); } const n = F.wide ? F.cells[2] : F.cells[3]; x.textAlign = 'left'; let z = 620; do x.font = `700 ${z}px Barlow`; while (x.measureText(n[0]).width > 700 && --z > 120); x.fillStyle = '#ff5a2b'; x.fillText(n[0], 52, 660); const w = x.measureText(n[0]).width; put(x, n[1], 52 + w + 24, 660, 76, '#1b1464', { max: 200 }); put(x, n[2], 52 + w + 24, 572, 40, '#1b1464', { w: 600, max: 200 });
      fill(x, '#1b1464', 1112);
    },
    front(x, F) { put(x, F.place, 60, 122, 72, '#1b1464'); put(x, F.when, 60, 174, 36, '#7a4a00', { w: 600 }); row(x, F, 1214, '#fff', '#ffd23f'); put(x, APP, 70, 1318, 28, '#ff8a63', { w: 600 }); } },
  foto: { s: LOOK.dark.s, halo: '#0a1220a0', lift: '#ffffff90', area: { cx: W / 2, cy: 660, w: 860, h: 560 },
    back(x, F) { const b = F.photo; if (b) { const k = Math.max(W / b.width, H / b.height); x.imageSmoothingQuality = 'high'; x.drawImage(b, (W - b.width * k) / 2, (H - b.height * k) / 2, b.width * k, b.height * k); } else { fill(x, grad(x, 0, H, '#3b5872', '#16283b')); x.strokeStyle = '#ffffff80'; x.lineWidth = 26; x.lineJoin = 'round'; x.beginPath(); x.roundRect(300, 470, 480, 360, 60); x.moveTo(420, 470); x.lineTo(470, 390); x.lineTo(610, 390); x.lineTo(660, 470); x.moveTo(640, 650); x.arc(540, 650, 100, 0, 7); x.stroke(); } fill(x, grad(x, 0, 330, '#07101ccc', '#07101c00'), 0, 330); fill(x, grad(x, 900, 1180, '#07101c00', '#07101ce6'), 900); },
    front(x, F) { x.shadowColor = '#0008'; x.shadowBlur = 16; head(x, F, '#fff', '#e8f0f7'); x.shadowBlur = 0; row(x, F, 1212, '#fff', '#d5e2ee'); put(x, APP, 70, 1318, 28, '#b9cad9', { w: 600 }); } },
};

const placer = (F, id) => { const A = LOOKS[id].area ?? AREA, k = Math.min(A.w / F.box.w, A.h / F.box.h); return (px, py) => [A.cx + (px - F.box.x) * k, A.cy - (py - F.box.y) * k]; };
const path = (x, xy, at) => { x.beginPath(); x.moveTo(...at(xy[0], xy[1])); for (let i = 2; i < xy.length; i += 2) x.lineTo(...at(xy[i], xy[i + 1])); x.stroke(); };
// Warstwy osobno, żeby podgląd mógł dorysowywać ślad klatka po klatce.
export const back = (x, F, id) => { x.save(); LOOKS[id].back(x, F, placer(F, id)); x.restore(); }, front = (x, F, id) => { x.save(); LOOKS[id].front(x, F); x.restore(); };
// Poświata z osobnej warstwy: nakładające się kawałki śladu nie robią plam.
function shine(x, F, L, at) { const c = document.createElement('canvas'); c.width = x.canvas.width; c.height = x.canvas.height; const g = c.getContext('2d'); g.lineCap = g.lineJoin = 'round'; for (const [w, o] of [[46, .14], [30, .2], [18, .34]]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.scale(c.width / W, c.width / W); g.lineWidth = w; for (const r of F.runs) { g.strokeStyle = speedColor(r.v, L.s); path(g, r.xy, at); } x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = o; x.globalCompositeOperation = 'screen'; x.drawImage(c, 0, 0); x.restore(); } }
export function halo(x, F, id, a = 0, b = F.runs.length, glow = true) {
  const L = LOOKS[id], at = placer(F, id); x.save(); x.lineCap = x.lineJoin = 'round'; if (!a) { x.strokeStyle = L.lift; x.lineWidth = 3; x.setLineDash([4, 9]); for (const q of F.lifts) path(x, q, at); x.setLineDash([]); }
  x.strokeStyle = L.halo; x.lineWidth = 16; for (const r of F.runs.slice(a, b)) path(x, r.xy, at); x.restore(); if (glow && L.glow) shine(x, F, L, at);
}
export function trace(x, F, id, a = 0, b = F.runs.length) { const L = LOOKS[id], at = placer(F, id); x.save(); x.lineCap = x.lineJoin = 'round'; x.lineWidth = 7.5; for (const r of F.runs.slice(a, b)) { x.strokeStyle = speedColor(r.v, L.s); path(x, r.xy, at); } x.restore(); const r = F.runs[b - 1]; return r && [at(...r.xy.slice(-2)), speedColor(r.v, L.s)]; }
export function draw(c, F, id, width = W) { const k = width / W; c.width = width; c.height = Math.round(H * k); const x = c.getContext('2d'); x.scale(k, k); back(x, F, id); halo(x, F, id); trace(x, F, id); front(x, F, id); return c; }
export async function file(F, id) { const c = draw(document.createElement('canvas'), F, id), jpg = id === 'foto' && !!F.photo, type = jpg ? 'image/jpeg' : 'image/png'; return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], `dzien-na-nartach.${jpg ? 'jpg' : 'png'}`, { type })) : no(new Error('obraz')), type, .92)); }
