const F = [0, 1].map(d => new Intl.NumberFormat('pl-PL', { minimumFractionDigits: d, maximumFractionDigits: d }));
export const num = (v, d = 0) => F[d].format(v + 0 || 0);
export const kmh = v => num(v * 3.6);
export const km = m => m < 1000 ? `${num(m)} m` : `${num(m / 1000, 1)} km`;
export const hm = t => new Date(t).toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
export const date = t => new Date(t).toLocaleDateString('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' });
export const dur = ms => { const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const plural = (n, a, b, c) => n === 1 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
