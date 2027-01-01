// Dolny panel w trzech położeniach: min (sam pasek zakładek, mapa na całym ekranie), half, full (zakładka na cały ekran).
const root = document.documentElement, SKIP = '.scrub,.prof,.steps,.chips,.bars,input,textarea,select';
export function panel(el, { change, wide }) {
  const grip = el.querySelector('#grip'), nav = el.querySelector('nav'), play = () => el.classList.contains('play'); let st = 'half', d = null, muted = false;
  const low = () => grip.offsetHeight + nav.offsetHeight, half = () => Math.min(innerHeight - 60, Math.max(innerHeight * .46, 380)), size = s => s === 'min' ? low() : s === 'full' ? innerHeight : half();
  const set = s => { const was = st; st = wide.matches ? 'half' : s; root.dataset.sheet = st; el.style.height = el.style.transition = ''; grip.setAttribute('aria-expanded', st === 'full'); if (was !== st) change(st); };
  const mini = on => { el.classList.toggle('mini', on); change(st); };
  const down = (x, y, target) => { if (wide.matches) return; const sec = target.closest('section'), bar = !!target.closest('#grip,nav') || (play() && !!target.closest('header')); d = { x, y, at: performance.now(), bar, sec, skip: !bar && !!target.closest(SKIP), h: el.offsetHeight, on: false }; };
  const move = (x, y, e) => {
    if (!d) return; const dy = y - d.y, dx = x - d.x;
    if (!d.on) { if (Math.hypot(dx, dy) < 8) return; const top = !d.sec || d.sec.scrollTop <= 0; if (d.skip || Math.abs(dx) > Math.abs(dy) || !(d.bar || (dy > 0 && top && st !== 'min') || st === 'min')) { d = null; return; } d.on = true; d.y = y; el.style.transition = 'none'; return e?.cancelable && e.preventDefault(); }
    if (e?.cancelable) e.preventDefault(); if (play()) { el.style.transform = `translateY(${Math.max(-12, Math.min(90, dy * .5))}px)`; return; } el.style.height = `${Math.max(low(), Math.min(innerHeight, d.h - dy))}px`;
  };
  const up = y => {
    if (!d) return; const q = d; d = null; if (!q.on) return; muted = true; setTimeout(() => muted = false, 60); const dy = y - q.y, v = dy / Math.max(1, performance.now() - q.at); el.style.transition = '';
    if (play()) { el.style.transform = ''; if (dy > 45 || v > .5) mini(true); else if (dy < -25) mini(false); return; }
    const o = ['min', 'half', 'full'], h = q.h - dy, i = o.indexOf(st); if (Math.abs(v) > .45 && Math.abs(dy) > 24) { const n = v > 0 ? o.findLast((s, k) => k < i || (k === i && size(s) < h)) : o.find((s, k) => k > i && size(s) > h - 1); return set(n ?? (v > 0 ? 'min' : 'full')); } set(o.reduce((a, b) => Math.abs(size(a) - h) < Math.abs(size(b) - h) ? a : b));
  };
  el.addEventListener('touchstart', e => { if (e.touches.length === 1) down(e.touches[0].clientX, e.touches[0].clientY, e.target); else d = null; }, { passive: true });
  el.addEventListener('touchmove', e => move(e.touches[0].clientX, e.touches[0].clientY, e), { passive: false }); el.addEventListener('touchend', e => up(e.changedTouches[0].clientY)); el.addEventListener('touchcancel', () => { if (d?.on) set(st); d = null; });
  el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.target.closest('#grip,nav,#go header,#play header,#trk header')) { down(e.clientX, e.clientY, e.target); const m = x => move(x.clientX, x.clientY), u = x => { removeEventListener('pointermove', m); up(x.clientY); }; addEventListener('pointermove', m); addEventListener('pointerup', u, { once: true }); } });
  el.addEventListener('click', e => { if (muted) { e.stopPropagation(); e.preventDefault(); } }, true);
  grip.onclick = () => play() ? mini(!el.classList.contains('mini')) : set(st === 'half' ? 'full' : 'half'); wide.addEventListener('change', () => set('half')); root.dataset.sheet = st;
  return { set, get state() { return st; }, open: () => { if (st === 'min') set('half'); }, unmini: () => el.classList.remove('mini') };
}
