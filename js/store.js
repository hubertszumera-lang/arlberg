// Zapis dni w IndexedDB. Punkty trafiają w porcjach, więc awaria nie kasuje nagrania.
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let db;
const open = () => db ??= new Promise((ok, no) => {
  const r = indexedDB.open('arlberg', 2);
  r.onupgradeneeded = e => {
    const d = r.result;
    if (e.oldVersion < 1) { d.createObjectStore('days', { keyPath: 'id' }); d.createObjectStore('chunks', { autoIncrement: true }).createIndex('day', 'day'); }
    if (e.oldVersion < 2) { d.createObjectStore('regions', { keyPath: 'id' }); d.createObjectStore('tiles'); } // mapy innych rejonów
  };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = async (stores, mode, fn) => {
  const t = (await open()).transaction(stores, mode), done = new Promise((ok, no) => { t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
  const out = await fn(t); await done; return out;
};
export const days = () => tx('days', 'readonly', t => req(t.objectStore('days').getAll())).then(a => a.sort((x, y) => y.start - x.start));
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
