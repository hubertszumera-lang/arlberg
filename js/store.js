// Zapis dni w IndexedDB. Punkty trafiają w porcjach, więc awaria nie kasuje nagrania.
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let db = null;
// iPhone potrafi zamknąć połączenie z bazą, gdy aplikacja jest w tle. Zapamiętane połączenie jest wtedy martwe,
// więc otwieramy nowe i powtarzamy zapis. Nieudane albo zawieszone otwarcie też nie może zostać na zawsze.
const WAIT = 8000, SLOW = 15000, open = () => {
  if (db) return db; const p = new Promise((ok, no) => {
    const r = indexedDB.open('arlberg', 2), late = setTimeout(() => no(new DOMException('otwieranie bazy trwa za długo', 'TimeoutError')), WAIT);
    r.onupgradeneeded = e => {
      const d = r.result;
      if (e.oldVersion < 1) { d.createObjectStore('days', { keyPath: 'id' }); d.createObjectStore('chunks', { autoIncrement: true }).createIndex('day', 'day'); }
      if (e.oldVersion < 2) { d.createObjectStore('regions', { keyPath: 'id' }); d.createObjectStore('tiles'); } // mapy innych rejonów
    };
    r.onsuccess = () => { clearTimeout(late); const d = r.result; d.onclose = () => { if (db === p) db = null; }; d.onversionchange = () => { d.close(); if (db === p) db = null; }; ok(d); }; r.onerror = () => { clearTimeout(late); no(r.error); };
  });
  db = p; p.catch(() => { if (db === p) db = null; }); return p;
};
const run = async (d, stores, mode, fn) => {
  const t = d.transaction(stores, mode), done = new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error ?? new DOMException('zapis przerwany', 'AbortError')); }); done.catch(() => {});
  // Martwe połączenie potrafi też milczeć: po czasie przerywamy i próbujemy na nowym.
  let late; const stuck = new Promise((_, no) => { late = setTimeout(() => { try { t.abort(); } catch { /* już zamknięta */ } no(new DOMException('baza nie odpowiada', 'TimeoutError')); }, SLOW); });
  try { return await Promise.race([(async () => { const out = await fn(t); await done; return out; })(), stuck]); } finally { clearTimeout(late); }
};
// Przerwana transakcja niczego nie zapisuje, dlatego można ją bezpiecznie powtórzyć. Brak miejsca powtarzać nie ma po co.
const tx = async (stores, mode, fn) => {
  for (let n = 1; ; n++) {
    const p = open(); try { return await run(await p, stores, mode, fn); } catch (e) {
      if (db === p) { db = null; p.then(d => d.close()).catch(() => {}); } if (n > 2 || ['QuotaExceededError', 'ConstraintError', 'DataError'].includes(e?.name)) throw e;
    }
  }
};
const everyDay = () => tx('days', 'readonly', t => req(t.objectStore('days').getAll())).then(a => a.sort((x, y) => y.start - x.start));
export const days = () => everyDay().then(a => a.filter(d => !d.trash));
// Kosz: dzień zostaje w bazie ze śladem i zdjęciami, ma tylko datę usunięcia.
export const trash = () => everyDay().then(a => a.filter(d => d.trash).sort((x, y) => y.trash - x.trash));
const patch = (id, f) => tx('days', 'readwrite', async t => { const s = t.objectStore('days'), d = await req(s.get(id)); if (d) { f(d); s.put(d); } });
export const toTrash = id => patch(id, d => { d.trash = Date.now(); });
export const restore = id => patch(id, d => { delete d.trash; d.mod = Date.now(); });
export const saveDay = d => tx('days', 'readwrite', t => req(t.objectStore('days').put(d)));
export const addPoints = (day, pts) => tx('chunks', 'readwrite', t => req(t.objectStore('chunks').add({ day, pts })));
export const points = id => tx('chunks', 'readonly', t => req(t.objectStore('chunks').index('day').getAll(id))).then(a => a.flatMap(c => c.pts).sort((x, y) => x.t - y.t));
export const removeDay = id => tx(['days', 'chunks'], 'readwrite', async t => {
  t.objectStore('days').delete(id); const s = t.objectStore('chunks');
  for (const k of await req(s.index('day').getAllKeys(id))) s.delete(k);
});
// --- rejony: opis z trasami oraz kafle terenu 'z/x/y'
export const regions = () => tx('regions', 'readonly', t => req(t.objectStore('regions').getAll()));
export const region = id => tx('regions', 'readonly', t => req(t.objectStore('regions').get(id)));
export const saveRegion = r => tx('regions', 'readwrite', t => req(t.objectStore('regions').put(r)));
export const tile = k => tx('tiles', 'readonly', t => req(t.objectStore('tiles').get(k)));
export const saveTile = (k, b) => tx('tiles', 'readwrite', t => req(t.objectStore('tiles').put(b, k)));
export const removeTiles = keys => tx('tiles', 'readwrite', async t => { for (const k of keys) t.objectStore('tiles').delete(k); });
export const removeRegion = (id, tiles) => tx(['regions', 'tiles'], 'readwrite', async t => { t.objectStore('regions').delete(id); for (const k of tiles) t.objectStore('tiles').delete(k); });
export const wipe = () => tx(['days', 'chunks', 'regions', 'tiles'], 'readwrite', async t => { for (const s of ['days', 'chunks', 'regions', 'tiles']) t.objectStore(s).clear(); });
