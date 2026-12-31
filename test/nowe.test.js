import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
globalThis.document = { getElementById: () => ({ style: {}, dataset: {} }), documentElement: { dataset: {}, style: { setProperty() {} } }, baseURI: 'http://x/' };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.location ??= { href: 'http://x/' };
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} zamiast ${b}`);
const { decode, tilesOf, HOME } = await import('../js/region.js');
const { S, set, DEF, reset } = await import('../js/settings.js');
const { kmh, alt, km } = await import('../js/fmt.js');

test('łamane z paczki świata mają właściwe współrzędne', () => {
  assert.deepEqual(decode('_p~iF~ps|U_ulLnnqC_mqNvxq`@'), [[-120.2, 38.5], [-120.95, 40.7], [-126.453, 43.252]]);
  const c = JSON.parse(readFileSync('world/39_98.json')), l = c.l.find(x => x[1] === 'Kolej linowa Kasprowy Wierch - odcinek II'); assert.ok(l, 'brak Kasprowego');
  for (const [x, y] of decode(l[2])) { near(x, 19.98, .03); near(y, 49.24, .03); }
});
test('każdy ośrodek ze spisu mieści się w limicie kafli i ma swoje pliki', () => {
  const a = JSON.parse(readFileSync('world/index.json')); assert.ok(a.length > 4000);
  for (const x of a) { assert.ok(x[2] <= x[4] && x[3] <= x[5]); assert.ok(tilesOf([x[2] - .02, x[3] - .012, x[4] + .02, x[5] + .012]).length <= 420, x[0]); }
});
test('spis kafli Arlbergu zgadza się z plikami w aplikacji', () => { for (const k of tilesOf(HOME.box)) assert.ok(readFileSync(`data/dem/${k}.png`).length > 100); });
test('jednostki', () => { set('lang', 'pl'); set('unit', 'mi'); assert.equal(kmh(10), '22'); assert.equal(alt(1000), '3281'); assert.equal(km(1609.344), '1,0 mi'); reset(); assert.equal(kmh(10), '36'); assert.equal(S.unit, DEF.unit); });
test('odtwarzacz: prędkość i miejsce między pomiarami, pomijanie postojów', async () => {
  const { at, idle } = await import('../js/replay.js').catch(e => { throw e; });
  const p = (t, x, v, o = {}) => ({ t, lon: x / 1000, lat: 47, x, y: 0, s: x, hs: 2000 - x / 5, v, d: 10, ...o }), pts = [p(0, 0, 10), p(1000, 10, 12), p(2000, 22, 8)];
  const m = at(pts, 0, 2, 500); near(m.v, 11, 1e-9); near(m.lon, .005, 1e-9); near(at(pts, 0, 2, 2000).v, 8, 1e-9); near(at(pts, 0, 2, 0).v, 10, 1e-9);
  const s = Array.from({ length: 100 }, (_, i) => p(i * 1000, i, i > 20 && i < 70 ? 0 : 5)); const g = idle(s, 0, 99); assert.equal(g.length, 1); near(g[0][0], 24000, 1500); near(g[0][1], 66000, 1500);
});
test('słońce: St. Anton, 31 grudnia', async () => {
  const { sun, nextSun } = await import('../js/scene.js'); const noon = Date.UTC(2026, 11, 31, 11, 22), s = sun(noon, 47.13, 10.27);
  near(s.alt, 19.8, .6); near(s.az, 180, 3); const n = nextSun(noon, 47.13, 10.27); assert.ok(n.set); near(n.t, Date.UTC(2026, 11, 31, 15, 37), 6 * 60000);
});
test('każdy napis ma wersję niemiecką i angielską z tymi samymi polami', async () => {
  const { DICT, t, plu } = await import('../js/i18n.js'), { FORM } = await import('../js/settings.js'), miss = new Set(), need = k => { if (k && !DICT.has(k)) miss.add(k); };
  for (const [k, x] of DICT) for (const l of ['de', 'en']) { assert.ok(x[l], k); assert.deepEqual((x[l].match(/\{\d\}/g) ?? []).sort(), (k.match(/\{\d\}/g) ?? []).sort(), k); }
  const src = ['app', 'replay', 'share', 'profile', 'region', 'track', 'scene'].map(f => readFileSync(`js/${f}.js`, 'utf8')).join('\n');
  for (const m of src.matchAll(/\bt\('([^']+)'/g)) need(m[1]); for (const m of src.matchAll(/(?:toast|oops)\('([^']+)'/g)) need(m[1]); for (const m of src.matchAll(/Error\('([A-ZŁŚ][^']+)'/g)) need(m[1]);
  for (const [h, a] of FORM) { need(h); for (const o of a) { need(o.n); need(o.d); for (const [, n] of o.o ?? []) if (/[a-ząćęłńóśźż]{3}/i.test(n) && !/^(Polski|Deutsch|English)$/.test(n)) need(n); } }
  assert.deepEqual([...miss], []);
  set('lang', 'de'); assert.equal(t('Zjazd {0} z {1}', 2, 9), 'Abfahrt 2 von 9'); assert.equal(plu(1, 'zjazd'), 'Abfahrt'); assert.equal(km(1500), '1,5 km');
  set('lang', 'en'); assert.equal(plu(5, 'trasa'), 'pistes'); assert.equal(km(1500), '1.5 km'); set('lang', 'pl'); assert.equal(plu(22, 'zjazd'), 'zjazdy'); assert.equal(plu(12, 'zjazd'), 'zjazdów');
});
test('znajomi: link, wizytówka tylko dla właściciela, uszkodzone dane', async () => {
  const f = await import('../js/friends.js'), a = await f.identity(), b = await f.identity(), x = f.parse(`Dołącz: https://a.b/#${f.code(a, 'Łukasz 🎿')} pa`);
  assert.deepEqual(x, { id: a.id, key: a.key, pub: a.pub, name: 'Łukasz 🎿' }); assert.equal(f.parse('https://a.b/#z=abc.def'), null); assert.equal(f.parse(''), null);
  const s = await f.seal(a.pub, { id: b.id, n: 'B' }); assert.ok(s.length < 1200); assert.deepEqual(await f.unseal(a.prv, s), { id: b.id, n: 'B' }); await assert.rejects(f.unseal(b.prv, s)); await assert.rejects(f.unseal(a.prv, s.slice(0, -4) + 'AAAA'));
});
