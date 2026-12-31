// Ruch: wejście zakładek, nabijanie liczb, śnieg przy nowej odznace. Oszczędzanie baterii i systemowe
// „Ogranicz ruch” wyłączają animacje (atrybut data-calm), a w trakcie jazdy ekran się nie rusza.
import { S } from './settings.js';
import { num } from './fmt.js';
const root = document.documentElement, less = matchMedia('(prefers-reduced-motion:reduce)');
export const calm = () => less.matches || S.saver;
export const mood = () => root.toggleAttribute('data-calm', calm()); less.addEventListener('change', mood);
const seen = new WeakSet(), clean = s => s.replace(/[\s\u00a0\u202f]/g, '');
// Liczba od zera do wartości. Ostatnia klatka oddaje dokładnie ten sam napis, który był.
export function count(box) {
  const dec = num(1.5, 1).replace(/\d/g, '') || ',';
  for (const el of box.querySelectorAll('dl dd')) {
    const n = el.firstChild; if (seen.has(el) || n?.nodeType !== 3) continue; seen.add(el); const s = n.data, c = clean(s); if (!/^\d[\d.,’']*$/.test(c)) continue;
    const at = c.lastIndexOf(dec), d = at < 0 ? 0 : c.length - at - 1, v = parseFloat(c.replace(new RegExp(`[^\\d\\${dec}]`, 'g'), '').replace(dec, '.')); if (!(v > 0) || clean(num(v, d)) !== c) continue;
    const t0 = performance.now(), tail = /\s$/.test(s) ? ' ' : '', step = now => { const k = Math.min(1, (now - t0) / 750); if (!n.isConnected) return; n.data = k < 1 ? num(v * (1 - (1 - k) ** 3), d) + tail : s; if (k < 1) requestAnimationFrame(step); };
    n.data = num(0, d) + tail; requestAnimationFrame(step);
  }
}
// Klasa zostaje na chwilę, bo część zakładek dorysowuje się po odczycie z pamięci telefonu.
const work = new WeakMap();
export function enter(el, dx = 0, cls = 'mv') {
  if (calm()) return; const old = work.get(el); if (old) { clearTimeout(old.t); old.o.disconnect(); el.classList.remove('mv', 'mv2'); void el.offsetWidth; }
  el.style.setProperty('--dx', `${dx}px`); el.classList.add(cls); const o = new MutationObserver(() => count(el)); o.observe(el, { childList: true, subtree: true }); count(el);
  work.set(el, { o, t: setTimeout(() => { o.disconnect(); el.classList.remove(cls); work.delete(el); }, 1300) });
}
export function snow(box) {
  if (calm()) return; const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio), W = innerWidth, H = innerHeight; c.className = 'flakes'; c.width = W * k; c.height = H * k; box.append(c); const g = c.getContext('2d'); g.scale(k, k);
  const a = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: -20 - Math.random() * H * .6, r: 1.5 + Math.random() * 4, v: 150 + Math.random() * 190, p: Math.random() * 6.3 })), t0 = performance.now(); let was = t0;
  const step = now => { const dt = Math.min(.05, (now - was) / 1000), age = (now - t0) / 1000; was = now; if (age > 4 || !c.isConnected) return c.remove(); g.clearRect(0, 0, W, H); g.globalAlpha = Math.min(1, (4 - age) / .8); for (const f of a) { f.y += f.v * dt; f.x += Math.sin(age * 2 + f.p) * 28 * dt; g.fillStyle = '#fff'; g.strokeStyle = '#7fb4dc'; g.lineWidth = .8; g.beginPath(); g.arc(f.x, f.y, f.r, 0, 6.3); g.fill(); g.stroke(); } requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
export const spin = el => { if (!calm()) el?.animate([{ transform: 'perspective(420px) rotateY(0)' }, { transform: 'perspective(420px) rotateY(360deg)' }], { duration: 750, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
