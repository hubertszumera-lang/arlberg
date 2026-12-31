// Ekran powitalny: konto zakładasz albo logujesz się przy pierwszym uruchomieniu. Potem telefon pamięta.
import * as cloud from './cloud.js';
import { t, lang } from './i18n.js';
import { APP } from './nazwa.js';
import { esc } from './fmt.js';
import { icon } from './icons.js';
const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', BACK = '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>', EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s4-6.500 10-6.500S22 12 22 12s-4 6.500-10 6.500S2 12 2 12Z"/><circle cx="12" cy="12" r="2.800"/></svg>'.replace(/(\.\d)00/g, '$1');
const GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3.500 6 3.500 9s-.5 6-3.500 9c-3-3-3.500-6-3.500-9s.5-6 3.500-9Z"/></svg>'.replace(/(\.\d)00/g, '$1'), TONGUES = [['pl', 'Polski'], ['de', 'Deutsch'], ['en', 'English']];
const HILLS = '<svg class="gm" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 190 60 120l40 44 70-96 62 84 44-40 124 110v78H0Z" fill="#ffffff26"/><path d="M0 240 70 168l52 50 86-118 80 104 44-38 68 62v72H0Z" fill="#ffffff4d"/><path d="M0 300v-24l96-66 60 40 74-84 66 74 44-26 60 44v42Z" fill="#fff"/></svg>';
// box: okno, name: { get, set } imię widoczne dla znajomych, done: po zalogowaniu, sos: numer ratunkowy, G: znak Google
export function gate(box, { name, done, sos, G, speak }) { // speak: zmiana języka
  let must = false, free = false, mail = '', step = 'hi', off = false;
  const shut = () => { free = true; box.close(); }, show = () => { free = false; box.showModal(); box.tabIndex = -1; box.focus(); };
  const paint = () => {
    const up = step === 'up', form = step !== 'hi', out = off || !navigator.onLine;
    box.innerHTML = `<div class="gb">${form ? `<button class="gx" data-g="hi" aria-label="${t('Wstecz')}">${BACK}</button>` : must ? '' : `<button class="gx r" data-g="x" aria-label="${t('Zamknij')}">${X}</button>`}<button class="gs" data-g="sos">SOS</button><label class="gl">${GLOBE}<select aria-label="${t('Język aplikacji')}">${TONGUES.map(([k, n]) => `<option value="${k}" ${k === lang() ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${HILLS}</div>
      <div class="gc">${form ? `<h1>${up ? t('Załóż konto') : t('Zaloguj się')}</h1><form id="lForm">${up ? `<input id="lName" autocomplete="given-name" maxlength="24" placeholder="${t('Twoje imię')}" aria-label="${t('Twoje imię')}" value="${esc(name.get())}" required>` : ''}<input id="lMail" type="email" inputmode="email" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="E-mail" aria-label="E-mail" value="${esc(mail)}" required>
        <div class="pw"><input id="lPass" type="password" autocomplete="${up ? 'new-password' : 'current-password'}" minlength="6" placeholder="${up ? t('Hasło, min. 6 znaków') : t('Hasło')}" aria-label="${t('Hasło')}" required><button type="button" data-g="eye" aria-label="${t('Pokaż hasło')}" aria-pressed="false">${EYE}</button></div><p id="lErr" class="bad" role="alert" hidden></p><button class="big">${up ? t('Załóż konto') : t('Zaloguj się')}</button></form>
        <div class="links">${up ? `<button data-g="in">${t('Mam już konto')}</button>` : `<button data-g="lost">${t('Nie pamiętam hasła')}</button><button data-g="up">${t('Załóż konto')}</button>`}</div>`
      : `<img src="data:image/svg+xml,${encodeURIComponent(icon('szczyt', 'zorza'))}" alt=""><h1>${APP}</h1><p>${t('Prędkość, trasy i znajomi na jednej mapie.')}</p><p id="lErr" class="bad" role="alert" hidden></p>${cloud.google() ? `<button class="goog" data-g="google">${G}${t('Zaloguj przez Google')}</button>` : ''}<button class="big" data-g="up">${t('Załóż konto')}</button><button class="big calm" data-g="in">${t('Mam już konto')}</button>`}
      ${out && must ? `<div class="gof"><p>${t('Brak internetu. Zalogujesz się następnym razem.')}</p><button data-g="later">${t('Dalej offline')}</button></div>` : ''}<p class="mut fine">${up || !form ? t('Dni ze śladem, cele i ustawienia zapisują się na koncie. Technicznie może je odczytać też właściciel bazy aplikacji.') : ''}</p></div>`;
  };
  const err = m => { const e = box.querySelector('#lErr'); if (e) { e.hidden = !m; e.textContent = m ? t(m) : ''; } }, wait = on => box.querySelectorAll('.gc button').forEach(b => b.disabled = on);
  const run = async f => { err(''); wait(true); try { if (await f()) { shut(); return done(); } } catch (e) { if (e.message.startsWith('Brak połączenia') && must && !off) { off = true; const v = { m: box.querySelector('#lMail')?.value ?? mail }; mail = v.m; paint(); } err(e.message); } finally { wait(false); } };
  box.onclick = e => {
    const g = e.target.closest('[data-g]')?.dataset.g; if (!g) return; const m = box.querySelector('#lMail'); if (m) mail = m.value.trim();
    if ((g === 'x' && !must) || g === 'later') return shut(); if (g === 'sos') return sos(); if (['hi', 'in', 'up'].includes(g)) { step = g; paint(); if (g !== 'hi') box.querySelector(g === 'up' && !name.get() ? '#lName' : mail ? '#lPass' : '#lMail').focus(); }
    if (g === 'eye') { const p = box.querySelector('#lPass'), b = e.target.closest('button'), on = p.type === 'password'; p.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on); }
    if (g === 'google') run(() => cloud.withGoogle()); if (g === 'lost') { if (!mail) return err('Najpierw wpisz adres e-mail.'); run(async () => { await cloud.reset(mail); err('Wysłałem link do zmiany hasła. Sprawdź pocztę.'); }).then(() => {}); }
  };
  box.onsubmit = e => { e.preventDefault(); mail = box.querySelector('#lMail').value.trim(); const p = box.querySelector('#lPass').value, n = box.querySelector('#lName')?.value.trim(); run(async () => { const u = step === 'up' ? await cloud.signup(mail, p) : await cloud.login(mail, p); if (u && n) name.set(n); return u; }); };
  box.addEventListener('cancel', e => { if (must) e.preventDefault(); }); box.addEventListener('close', () => { if (must && !free) show(); }); // przeglądarka potrafi zamknąć okno mimo cancel
  addEventListener('online', () => { off = false; repaint(); }); addEventListener('offline', () => { repaint(); });
  // Zmiana języka przerysowuje ekran, ale zostawia to, co już wpisane.
  const FIELDS = ['#lName', '#lMail', '#lPass'], repaint = () => { if (!box.open) return; const v = FIELDS.map(q => box.querySelector(q)?.value); paint(); FIELDS.forEach((q, i) => { const e = box.querySelector(q); if (e && v[i] != null) e.value = v[i]; }); };
  box.onchange = e => { if (e.target.closest('.gl')) speak(e.target.value); };
  cloud.ready.then(g => { if (g && box.open && step === 'hi') paint(); });
  return { open(force) { must = !!force; if (box.open) return; step = 'hi'; off = false; mail = ''; paint(); show(); }, say: m => err(m), repaint };
}
