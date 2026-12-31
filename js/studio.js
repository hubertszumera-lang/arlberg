// Wybór motywu karty dnia: miniatury, obrót kartki, ślad rysujący się od nowa i własne zdjęcie w tle.
import { t } from './i18n.js';
import { S, set } from './settings.js';
import { calm } from './anim.js';
import * as k from './share.js';
import * as photos from './photos.js';
const VW = 648, VH = VW * k.H / k.W;
export const html = () => `<div class="kp"><div class="kk"><img draggable="false" alt="${t('Karta dnia ze śladem i statystykami')}" hidden><canvas width="${VW}" height="${VH}"></canvas></div></div>
  <fieldset class="kt" aria-label="${t('Motyw kartki')}">${k.THEMES.map(([id, n]) => `<label><input type="radio" name="kth" value="${id}"><canvas></canvas><span>${t(n)}</span></label>`).join('')}</fieldset>
  <button class="big" data-k="go" disabled>${t('Udostępnij')}</button><div class="row"><button data-k="pic" hidden>${t('Zmień zdjęcie')}</button><button data-a="x">${t('Zamknij')}</button></div><input class="kf" type="file" accept="image/*" hidden>`;

export async function start(box, { view, place, env, send, fail }) {
  await k.fonts(); const F = k.facts(view, place, env), q = s => box.querySelector(s), card = q('.kk'), img = q('img'), cv = q('.kp canvas'), g = cv.getContext('2d'), go = q('[data-k=go]'), pic = q('[data-k=pic]'), input = q('.kf'), list = k.THEMES.map(x => x[0]);
  let id = null, turn = 0, out = null, url = null, raf = 0; const alive = () => card.isConnected && box.closest('dialog')?.open;
  const mini = n => { const c = box.querySelector(`[value=${n}]~canvas`); if (c) k.draw(c, F, n, 192); };
  const layer = () => { const c = document.createElement('canvas'); c.width = VW; c.height = VH; const x = c.getContext('2d'); x.scale(VW / k.W, VW / k.W); return x; };
  const wait = ms => new Promise(r => setTimeout(r, ms)), ready = () => id !== 'foto' || !!F.photo;
  // Podgląd: gotowe tło i napisy, a ślad dorysowywany od pierwszego do ostatniego zjazdu.
  function film(me) {
    const a = layer(), h = layer(), c = layer(), f = layer(), n = F.runs.length, T = 1300, s = VW / k.W; k.back(a, F, id); k.front(f, F, id); k.halo(h, F, id, 0, 0, false); let done = 0; const t0 = performance.now(); cv.hidden = false; img.hidden = true;
    return new Promise(ok => { const step = now => { if (me !== turn || !alive()) return ok(false); const p = Math.min(1, (now - t0) / T), to = Math.max(done, Math.round(n * (1 - (1 - p) ** 1.8))); if (to > done) { k.halo(h, F, id, Math.max(done, 1e-9), to, false); }
      const tip = to > done ? k.trace(c, F, id, done, to) : null; if (tip) film.tip = tip; done = to; for (const l of [a, h, c]) g.drawImage(l.canvas, 0, 0); if (p < 1 && film.tip) { const [[x, y], col] = film.tip; g.beginPath(); g.arc(x * s, y * s, 15, 0, 7); g.fillStyle = `${col}55`; g.fill(); g.beginPath(); g.arc(x * s, y * s, 7, 0, 7); g.fillStyle = '#fff'; g.fill(); } g.drawImage(f.canvas, 0, 0); if (p < 1) raf = requestAnimationFrame(step); else ok(true); }; raf = requestAnimationFrame(step); });
  }
  async function pick(n, dir = 1) {
    const me = ++turn, first = id === null, on = box.querySelector(`[value=${n}]`); cancelAnimationFrame(raf); id = n; set('card', n); on.checked = true; on.parentElement.scrollIntoView({ behavior: first || calm() ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); out = null; go.disabled = true; pic.hidden = n !== 'foto';
    if (n === 'foto' && !F.photo && view.day.photos?.length) { const u = await photos.full(view.day, view.day.photos[0]).catch(() => null); if (u) { F.photo = await fetch(u).then(r => r.blob()).then(b => createImageBitmap(b)).catch(() => null); URL.revokeObjectURL(u); mini('foto'); } if (me !== turn) return; }
    go.textContent = ready() ? t('Udostępnij') : t('Dodaj zdjęcie'); pic.hidden = n !== 'foto' || !F.photo;
    const paint = () => { cv.hidden = false; img.hidden = true; k.draw(cv, F, n, VW); };
    if (calm()) paint(); else {
      if (!first) { await card.animate([{ transform: card.style.transform || 'none' }, { transform: `rotateY(${dir * 90}deg) scale(.94)` }], { duration: 150, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); if (me !== turn) return; }
      card.style.transform = ''; const a = layer(); k.back(a, F, n); k.front(a, F, n); cv.width = VW; cv.hidden = false; img.hidden = true; g.drawImage(a.canvas, 0, 0); card.getAnimations().forEach(x => x.cancel());
      card.animate([{ transform: first ? 'translateY(30px) rotateX(24deg) scale(.9)' : `rotateY(${dir * -90}deg) scale(.94)`, opacity: first ? 0 : 1 }, { transform: 'none', opacity: 1 }], { duration: 430, easing: 'cubic-bezier(.2,.9,.3,1.15)' });
    }
    if (!ready()) { go.disabled = false; if (!calm()) paint(); return; }
    // Plik powstaje od razu, bo telefon pozwala udostępniać tylko zaraz po dotknięciu.
    const made = k.file(F, n).then(f => { if (me !== turn) return; out = f; go.disabled = false; return f; }).catch(() => { if (me === turn) fail(); }), full = calm() || await film(me); if (!full || me !== turn) return;
    const f = await made; if (!f || me !== turn || !alive()) return; const u = URL.createObjectURL(f); img.src = u; await img.decode().catch(() => {}); if (me !== turn) return URL.revokeObjectURL(u); img.hidden = false; cv.hidden = true; if (url) URL.revokeObjectURL(url); url = u;
  }
  const by = d => pick(list[(list.indexOf(id) + d + list.length) % list.length], -d);
  box.onchange = e => { if (e.target.name === 'kth') pick(e.target.value, list.indexOf(e.target.value) < list.indexOf(id) ? 1 : -1); };
  input.onchange = async () => { const f = input.files[0]; input.value = ''; if (!f) return; try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }), z = Math.min(1, 2200 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * z); c.height = Math.round(b.height * z); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close?.(); F.photo = c; mini('foto'); pick('foto'); } catch { fail(); } };
  go.onclick = () => { if (!ready()) return input.click(); if (out) send(out); }; pic.onclick = () => input.click();
  // Kartkę można też przesunąć palcem: przechyla się za nim, a po puszczeniu obraca na następny motyw.
  let x0 = null; const st = q('.kp'); st.onpointerdown = e => { x0 = e.clientX; try { st.setPointerCapture(e.pointerId); } catch { /* palec już puszczony */ } }; st.onpointermove = e => { if (x0 != null && !calm() && Math.abs(e.clientX - x0) > 6) card.style.transform = `rotateY(${Math.max(-40, Math.min(40, (e.clientX - x0) / 4))}deg)`; };
  st.onpointerup = st.onpointercancel = e => { const d = x0 == null ? 0 : e.clientX - x0; x0 = null; if (e.type === 'pointerup' && Math.abs(d) > 46) return by(d < 0 ? 1 : -1); if (card.style.transform) { card.animate([{ transform: card.style.transform }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.3)' }); card.style.transform = ''; } else if (e.type === 'pointerup' && !ready()) input.click(); };
  pick(list.includes(S.card) && (S.card !== 'foto' || view.day.photos?.length) ? S.card : 'noc'); for (const n of list) { await wait(24); if (!card.isConnected) return; mini(n); }
}
