// Karta dnia: obraz do wysłania znajomym albo na relację.
import { t, plu } from './i18n.js';
import { APP } from './nazwa.js';
import { down } from './sports.js';
import { U, num, kmh, alt, km, date, dur } from './fmt.js';
import { LOOK, speedColor } from './map.js';
export async function card(view, place) {
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), { stats: s, pts, segs, day } = view; c.width = W; c.height = H; await Promise.all([500, 600, 700].map(w => document.fonts.load(`${w} 40px Barlow`, 'aąż')));
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1a2c'); g.addColorStop(.62, '#274565'); g.addColorStop(1, '#c9785f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  // sylwetka: prawdziwy profil wysokości dnia
  const hs = pts.map(p => p.hs), lo = Math.min(...sample(hs, 3000)), hi = Math.max(...sample(hs, 3000)), ridge = (y0, h, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 180; i++) { const p = hs[Math.min(hs.length - 1, Math.floor(i / 180 * (hs.length - 1)))]; x.lineTo(i / 180 * W, y0 - (p - lo) / (hi - lo || 1) * h); } x.lineTo(W, H); x.fill(); };
  ridge(1010, 150, '#1b304a'); ridge(1085, 105, '#0f1d2f'); x.fillStyle = '#0f1d2f'; x.fillRect(0, 1084, W, H);
  // ślad kolorami prędkości
  let a = Infinity, b = -Infinity, e = Infinity, f = -Infinity; for (const p of pts) { a = Math.min(a, p.x); b = Math.max(b, p.x); e = Math.min(e, p.y); f = Math.max(f, p.y); }
  const k = Math.min(900 / (b - a || 1), 610 / (f - e || 1)), X = p => W / 2 + (p.x - (a + b) / 2) * k, Y = p => 585 - (p.y - (e + f) / 2) * k; x.lineCap = x.lineJoin = 'round';
  for (const pass of [0, 1]) for (const q of segs) {
    if (q.type === 'lift') { if (pass) continue; x.strokeStyle = '#ffffff55'; x.lineWidth = 3; x.setLineDash([4, 9]); x.beginPath(); x.moveTo(X(pts[q.a]), Y(pts[q.a])); x.lineTo(X(pts[q.b]), Y(pts[q.b])); x.stroke(); x.setLineDash([]); continue; }
    for (let i = q.a + 1; i <= q.b; i++) { if (pts[i].gap) continue; x.strokeStyle = pass ? speedColor(pts[i].v, LOOK.dark.s) : '#0b1626aa'; x.lineWidth = pass ? 7 : 15; x.beginPath(); x.moveTo(X(pts[i - 1]), Y(pts[i - 1])); x.lineTo(X(pts[i]), Y(pts[i])); x.stroke(); }
  }
  const text = (w0, px, py, size, w = 700, col = '#fff', al = 'left', max = 940) => { x.fillStyle = col; x.textAlign = al; do x.font = `${w} ${size}px Barlow`; while (x.measureText(w0).width > max && --size > 20); x.fillText(w0, px, py); };
  text(place, 70, 130, 76); text(day.demo ? t('Przykładowy dzień (symulacja)') : date(day.start), 70, 184, 38, 500, '#c9d8e6');
  const cell = (n, u, l, px) => { text(n, px, 1212, 74, 700, '#fff', 'left', 230); const w = x.measureText(n).width; if (u) text(u, px + w + 8, 1212, 30, 600, '#c9d8e6'); text(l, px, 1256, 30, 500, '#c9d8e6'); };
  if (down(day)) { cell(num(s.runs), '', plu(s.runs, 'zjazd'), 70); cell(alt(s.drop), U.h, t('w dół'), 250); } else { cell(dur(s.ski), '', t('w ruchu'), 70); cell(alt(s.up), U.h, t('w górę'), 320); } const d = km(s.dist).split(' '); cell(d[0], d[1], t('dystans'), 565); cell(kmh(s.max), U.v, t('maks.'), 815);
  text(APP, 70, 1318, 28, 600, '#8fa5b8');
  return new Promise((ok, no) => c.toBlob(b => b ? ok(new File([b], 'dzien-na-nartach.png', { type: 'image/png' })) : no(new Error('obraz')), 'image/png'));
}
const sample = (a, n) => a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.floor(i * a.length / n)]);
