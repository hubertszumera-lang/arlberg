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
test('powtórka: wyjazd zawsze 100×, tempo dotyczy tylko zjazdu', async () => {
  const { advance, slow, resting, LIFT } = await import('../js/replay.js'), segs = [{ type: 'lift', a: 0, b: 10, t0: 0, t1: 420000 }, { type: 'run', a: 12, b: 30, t0: 450000, t1: 600000 }, { type: 'lift', a: 30, b: 40, t0: 600000, t1: 900000 }], R = slow(segs, 0, 40);
  assert.equal(slow(segs, 12, 30), null); assert.deepEqual(R, [[450000, 600000]]); assert.ok(resting(1000, R)); assert.ok(!resting(500000, R)); assert.equal(LIFT, 100);
  assert.equal(advance(0, 16, 5, R), 1600); assert.equal(advance(449900, 16, 5, R), 450000); assert.equal(advance(500000, 16, 5, R), 500080); assert.equal(advance(700000, 16, 5, R), 701600); assert.equal(advance(0, 16, 5, null), 80);
  let T = 0, n = 0; while (T < 450000) { T = advance(T, 16, 1, R); n++; } assert.ok(n * 16 < 4600, 'wyjazd 7,5 minuty trwa poniżej 5 sekund');
});
test('słońce: St. Anton, 31 grudnia', async () => {
  const { sun, nextSun } = await import('../js/scene.js'); const noon = Date.UTC(2026, 11, 31, 11, 22), s = sun(noon, 47.13, 10.27);
  near(s.alt, 19.8, .6); near(s.az, 180, 3); const n = nextSun(noon, 47.13, 10.27); assert.ok(n.set); near(n.t, Date.UTC(2026, 11, 31, 15, 37), 6 * 60000);
});
test('każdy napis ma wersję niemiecką i angielską z tymi samymi polami', async () => {
  const { DICT, t, plu } = await import('../js/i18n.js'), { FORM } = await import('../js/settings.js'), miss = new Set(), need = k => { if (k && !/^(Polski|Deutsch|English)$/.test(k) && !DICT.has(k)) miss.add(k); };
  for (const [k, x] of DICT) for (const l of ['pl', 'de', 'en']) { assert.ok(x[l], k); assert.deepEqual((x[l].match(/\{\d\}/g) ?? []).sort(), (k.match(/\{\d\}/g) ?? []).sort(), k); }
  const src = ['app', 'replay', 'share', 'profile', 'region', 'track', 'scene', 'guide', 'meteo', 'badges', 'goals', 'nav', 'cloud', 'photo', 'resort', 'shade', 'wrapped', 'gate', 'photos', 'chase', 'studio', 'live', 'piste', 'home'].map(f => readFileSync(`js/${f}.js`, 'utf8')).join('\n');
  for (const m of src.matchAll(/\bt\('([^']+)'/g)) need(m[1]); for (const m of src.matchAll(/(?:toast|oops|err)\('([^']+)'/g)) need(m[1]); for (const m of src.matchAll(/[A-Z_]{8,}: '([^']+)'/g)) need(m[1]); for (const m of src.matchAll(/Error\('([A-ZŁŚ][^']+)'/g)) need(m[1]);
  for (const [h, a] of FORM) { need(h); for (const o of a) { need(o.n); need(o.d); for (const [, n] of o.o ?? []) if (/[a-ząćęłńóśźż]{3}/i.test(n) && !/^(Polski|Deutsch|English)$/.test(n)) need(n); } }
  const g = await import('../js/goals.js'); for (const o of [g.METRIC, g.PERIOD, Object.fromEntries(g.ROWS), Object.fromEntries(g.MOVE)]) Object.values(o).forEach(need); const { SPORTS } = await import('../js/sports.js'); Object.values(SPORTS).forEach(x => need(x.n)); ['prosto', 'zawróć', 'w lewo', 'w prawo'].forEach(need);
  for (const m of src.matchAll(/(?:const names|shapes) = \{([^}]+)\}/g)) for (const x of m[1].matchAll(/: '([^']+)'/g)) need(x[1]); for (const m of src.matchAll(/\[\[('[^\]]+'\](?:, \['[^\]]+'\])*)\]/g)) for (const x of m[0].matchAll(/\['\w+', '([^']+)'\]/g)) need(x[1]);
  for (const m of (readFileSync('js/wrapped.js', 'utf8').match(/const TYPE = .*/)[0]).matchAll(/'([A-ZŁ][^']{3,})'/g)) need(m[1]);
  assert.deepEqual([...miss], []);
  set('lang', 'de'); assert.equal(t('Zjazd {0} z {1}', 2, 9), 'Abfahrt 2 von 9'); assert.equal(plu(1, 'zjazd'), 'Abfahrt'); assert.equal(km(1500), '1,5 km');
  set('lang', 'en'); assert.equal(plu(5, 'trasa'), 'pistes'); assert.equal(km(1500), '1.5 km'); set('lang', 'pl'); assert.equal(plu(22, 'zjazd'), 'zjazdy'); assert.equal(plu(12, 'zjazd'), 'zjazdów');
});
test('znajomi: link, wizytówka tylko dla właściciela, uszkodzone dane', async () => {
  const f = await import('../js/friends.js'), a = await f.identity(), b = await f.identity(), x = f.parse(`Dołącz: https://a.b/#${f.code(a, 'Łukasz 🎿')} pa`);
  assert.deepEqual(x, { id: a.id, key: a.key, pub: a.pub, name: 'Łukasz 🎿' }); assert.equal(f.parse('https://a.b/#z=abc.def'), null); assert.equal(f.parse(''), null);
  const s = await f.seal(a.pub, { id: b.id, n: 'B' }); assert.ok(s.length < 1200); assert.deepEqual(await f.unseal(a.prv, s), { id: b.id, n: 'B' }); await assert.rejects(f.unseal(b.prv, s)); await assert.rejects(f.unseal(a.prv, s.slice(0, -4) + 'AAAA'));
});
const arlberg = async () => { const { makeElev } = await import('../js/geo.js'), J = f => JSON.parse(readFileSync(`data/${f}`)), b = readFileSync('data/elev.bin'); return { id: 'arlberg', name: 'Ski Arlberg', cc: 'AT', box: HOME.box, origin: [10.1825, 47.1825], elev: makeElev(J('elev.json'), new Int16Array(b.buffer, b.byteOffset, b.length / 2)), geo: { pistes: J('pistes.geojson'), lifts: J('lifts.geojson'), points: J('points.geojson') } }; };
test('nawigacja: prawdziwe połączenia, kierunki i wskazówki', async () => {
  const nav = await import('../js/nav.js'), e = await arlberg(), g = nav.graph(e), town = n => { const c = e.geo.points.features.find(f => f.properties.name === n && f.properties.k === 'town').geometry.coordinates; return { lon: c[0], lat: c[1] }; }, L = n => e.geo.lifts.features.find(f => f.properties.name === n).geometry.coordinates;
  const r = nav.route(g, town('Lech'), town('St. Anton'), 'red'); assert.ok(!r.error); assert.ok(r.sec > 3000 && r.sec < 9000, `${r.sec}`); assert.ok(!r.legs.some(l => l.c === 'black' || l.c === 'route'), 'bez czarnych');
  for (const l of r.legs) { if (l.kind === 'l' && l.dir > 0) assert.ok(l.h1 > l.h0, `${l.name} jedzie w górę`); if (l.kind === 'p' && l.len > 200) assert.ok(l.h1 < l.h0 + 5, `${l.name} jedzie w dół`); }
  near(r.pts.at(-1)[2], r.len, 1); const c = nav.coords(r, 1000), q = nav.locate(r, c[0][0], c[0][1], 950); near(q.m, 1000, 2); near(q.d, 0, 1); assert.equal(nav.legAt(r, 0), 0); assert.ok(nav.left(r, r.len).sec < 1);
  const cue = nav.cues(r, (n, d) => `${n?.name ?? 'cel'} ${d}`); for (let i = 1; i < cue.length; i++) assert.ok(cue[i].m >= cue[i - 1].m, 'wskazówki po kolei'); assert.match(cue.at(-1).s, /^cel/);
  const top = L('Sonnenkopfbahn').at(-1); assert.equal(nav.route(g, { lon: top[0], lat: top[1] }, town('Lech')).error, 'none'); assert.equal(nav.route(g, { lon: 12, lat: 47 }, town('Lech')).error, 'start');
});
test('cele: okresy i postęp', async () => {
  const g = await import('../js/goals.js'), now = +new Date(2027, 0, 6, 15), D = (y, m, d, o) => ({ start: +new Date(y, m, d, 9), stats: { runs: 10, drop: 5000, dist: 30000, ...o }, spots: [{ name: 'A', cc: 'AT' }] });
  const days = [D(2027, 0, 6), D(2027, 0, 5), D(2026, 11, 28), D(2026, 2, 1)]; assert.equal(new Date(g.from('week', now)).getDay(), 1); assert.equal(new Date(g.from('season', now)).getFullYear(), 2026);
  assert.equal(g.progress({ m: 'dist', p: 'day', v: 40000 }, days, now).part, .75); assert.equal(g.progress({ m: 'runs', p: 'week', v: 20 }, days, now).done, true); assert.equal(g.progress({ m: 'days', p: 'season', v: 9 }, days, now).v, 3); assert.equal(g.progress({ m: 'spots', p: 'year', v: 9 }, days, now).v, 1);
  assert.equal(g.add({ m: 'dist', p: 'day', v: -1 }), false); g.add({ m: 'dist', p: 'day', v: 1 }); g.add({ m: 'dist', p: 'day', v: 2 }); assert.equal(g.list().length, 1); g.wipe();
});
test('odznaka tylko za zjazd w ośrodku', async () => {
  const { spotsOf } = await import('../js/badges.js'), e = await arlberg(), P = [{ lon: 10.2, lat: 47.13 }], run = o => ({ type: 'run', a: 0, b: 0, drop: 300, pistes: [{ ref: '1' }], ...o });
  assert.deepEqual(await spotsOf({ pts: P, segs: [run()] }, e), [{ name: 'Ski Arlberg', cc: 'AT' }]); assert.deepEqual(await spotsOf({ pts: P, segs: [run({ type: 'lift' })] }, e), []); assert.deepEqual(await spotsOf({ pts: P, segs: [run({ drop: 10 })] }, e), []); assert.deepEqual(await spotsOf({ pts: P, segs: [run({ pistes: [{ off: true }] })] }, e), []);
});
test('kolory: napisy czytelne w każdym kolorze i własny kolor powyżej 80 km/h', async () => {
  const { PALETTE, accentVars, contrast } = await import('../js/icons.js'), { speedColor, LOOK, steps } = await import('../js/map.js').catch(() => ({}));
  for (const dark of [false, true]) for (const c of [...PALETTE.map(p => p[0]), '#ffffff', '#000000', '#ffff00', '#00ff00', '#123456']) { const v = accentVars(c, dark); assert.ok(contrast(v['--on'], v['--me']) >= 4.1, `${c} przycisk`); assert.ok(contrast(v['--on'], v['--me2']) >= 4.1, `${c} drugi kolor`); assert.ok(contrast(v['--mt'], dark ? '#141c23' : '#ffffff') >= 4.4, `${c} tekst`); }
  if (speedColor) { assert.deepEqual(steps(), [20, 40, 60, 80]); for (const L of Object.values(LOOK)) { assert.equal(speedColor(95 / 3.6, L.s), L.s[4]); assert.notEqual(speedColor(70 / 3.6, L.s), L.s[4]); } }
});
test('prowadzenie na żywo: wskazówki po kolei, zmiana drogi i dojazd', async () => {
  const el = () => ({ style: {}, hidden: true, innerHTML: '', setAttribute(k, v) { this[k] = String(v); } }), els = {}, $ = id => els[id] ??= el(), said = [], mk = { setLngLat() { return mk; }, addTo() { return mk; }, remove() {} };
  globalThis.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } }; globalThis.speechSynthesis = { cancel() {}, speak: u => u.text.trim() && said.push(u.text) }; document.createElement = el; globalThis.requestAnimationFrame = f => f();
  const nav = await import('../js/nav.js'), { guide } = await import('../js/guide.js'), { toLL } = await import('../js/geo.js'), { makeLine, setOrigin } = await import('../js/geo.js'), e = await arlberg(); setOrigin(e.origin); e.pistes = e.geo.pistes.features.map(makeLine); e.lifts = e.geo.lifts.features.map(makeLine); set('lang', 'pl');
  const end = n => e.geo.lifts.features.find(f => f.properties.name === n).geometry.coordinates, A = end('Galzigbahn').at(-1), B = end('Galzigbahn')[0]; let me = { lon: A[0], lat: A[1], t: Date.now(), acc: 6 }, clock = Date.now(); const real = Date.now; Date.now = () => clock;
  try {
    const G = guide({ $, M: { marker: () => mk, way() {}, fit() {}, focus() {} }, env: () => e, here: () => me, badge: l => l.name, toast() {}, dur: x => `${Math.round(x / 6e4)} min`, sheet() {}, watchOn() {} });
    G.choose(); assert.equal($('bGo')['aria-pressed'], 'true'); G.close(); assert.equal($('bGo')['aria-pressed'], 'false'); G.open({ lon: B[0], lat: B[1] }, 'Galzigbahn'); $('go').onclick({ target: { closest: () => ({ dataset: { g: 'go' } }) } }); assert.ok(G.on); assert.equal($('bGo')['aria-pressed'], 'true');
    const go = (lon, lat) => { clock += 2000; me = { lon, lat, t: clock, acc: 6 }; return G.pos(me); }, ride = (r, a, b) => { for (let m = a; m <= b; m += 28) { const q = nav.at(r.pts, m), [lon, lat] = toLL(...q); const w = go(lon, lat); if (w) return w; } };
    const g = nav.graph(e), r = nav.route(g, me, { lon: B[0], lat: B[1] }, 'red'); ride(r, 0, 1700); const n = said.length; assert.ok(n >= 3, said.join('|'));
    const [x, y] = nav.at(r.pts, 1700); let p = null; for (let i = 0; i < 9; i++) { p = toLL(x + 260, y + 90 - i * 5); go(...p); } assert.ok(said.includes('Zmieniam drogę.'), said.join('|'));
    const r2 = nav.route(g, { lon: p[0], lat: p[1] }, { lon: B[0], lat: B[1] }, 'red'), done = ride(r2, 0, r2.len); assert.equal(done, 'Galzigbahn', said.join('|')); assert.equal(G.on, false); assert.ok(said.slice(n).length >= 3 && said.at(-1) === 'Jesteś na miejscu.', said.join('|')); assert.equal(new Set(said).size > 4, true);
  } finally { Date.now = real; }
});
test('wrapped: czas ze znajomymi, rywal i podsumowanie', async () => {
  const m = new Map(); globalThis.localStorage ??= { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; const g = await import('../js/together.js'), w = await import('../js/wrapped.js'), t0 = +new Date(2027, 0, 5, 10), f = { pub: 'P', name: 'Ola' }; g.wipe();
  for (let i = 0; i <= 30; i++) g.seen(f, { t: t0 + i * 2e4 }, { t: t0 + i * 2e4 }, 40, t0 + i * 2e4); g.seen(f, { t: t0 + 9e5 }, { t: t0 + 9e5 }, 2000, t0 + 9e5); g.seen(f, { t: t0 + 9.2e5 }, { t: t0 + 9.2e5 }, 30, t0 + 9.2e5);
  g.score(f, { u: t0, s: { drop: 4000, dist: 2e4, runs: 9, max: 20 } }); const D = (y, mo, d, o) => ({ start: +new Date(y, mo, d, 9), end: +new Date(y, mo, d, 15), stats: { runs: 10, lifts: 9, drop: 4200, dist: 3e4, max: 22, ski: 3e6, avg: 10, high: 2300, ...o }, got: ['64|St. Christoph'], spots: [{ name: 'A', cc: 'AT' }] }), all = [D(2027, 0, 5), D(2026, 11, 30, { max: 25 }), D(2026, 1, 2)], r = w.range('season', t0), x = w.facts(all, r);
  assert.equal(r.name, '2026/27'); assert.equal(x.n, 2); assert.equal(x.near[0].ms, 6e5); assert.equal(x.rival.name, 'Ola'); assert.equal(x.rival.win, 1); assert.equal(x.piste[1], 2); assert.equal(x.fresh, 0); assert.equal(Math.round(x.max.stats.max), 25); assert.equal(w.range('year', t0).name, '2026'); assert.equal(w.range('year', +new Date(2026, 11, 20)).name, '2026'); assert.equal(w.facts([], r), null);
});
test('cel na jutro: jednorazowy, jutro staje się dzisiejszy, potem znika', async () => {
  const g = await import('../js/goals.js'), now = Date.now(), at = g.tomorrow(now), noon = at + 12 * 36e5, D = (start, dist) => ({ start, stats: { dist, runs: 5 } }); g.wipe();
  g.add({ m: 'dist', p: 'day', v: 20000 }); assert.ok(g.add({ m: 'dist', p: 'once', v: 50000, at })); assert.equal(g.add({ m: 'dist', p: 'once', v: 5 }), false, 'bez daty'); const x = g.list(now).find(q => q.p === 'once');
  assert.equal(g.label(x, now), 'Jutro'); assert.deepEqual(g.today(now).map(q => q.p), ['day']); assert.equal(g.progress(x, [D(now, 50000)], now).v, 0, 'dzisiejsza jazda się nie liczy');
  assert.equal(g.label(x, noon), 'Dziś'); assert.deepEqual(g.today(noon).map(q => q.p), ['once'], 'zastępuje codzienny'); assert.equal(g.progress(x, [D(now - 864e5, 9e4), D(noon - 36e5, 25000)], noon).part, .5);
  assert.deepEqual(g.list(noon + 864e5).map(q => q.p), ['day']); g.wipe();
});
test('zdjęcia: czas i miejsce z EXIF, odrzucanie obcych', async () => {
  const { exif, why, bare } = await import('../js/photos.js'), b = readFileSync('test/zdjecie.jpg'), x = exif(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); assert.equal(x.t, Date.UTC(2027, 0, 5, 10, 30, 15)); near(x.lat, 47.13, 1e-4); near(x.lon, -10.25, 1e-4);
  assert.deepEqual(exif(new Uint8Array([0xFF, 0xD8, 0xFF, 0xDB, 0, 4, 0, 0, 0, 0, 0, 0, 0, 0]).buffer), {}); assert.deepEqual(exif(new Uint8Array(40).buffer), {});
  const t0 = Date.UTC(2027, 0, 5, 8), pts = Array.from({ length: 500 }, (_, i) => ({ t: t0 + i * 6e4 / 2, lat: 47.13, lon: 10.2 + i * 1e-4 })); assert.equal(why(pts, { t: t0 + 9e5, lat: 47.131, lon: 10.21 }), null); assert.equal(why(pts, { t: t0 + 9e5 }), null); assert.equal(why(pts, { t: t0 + 9e5, lat: 52.2, lon: 21 }), 'far'); assert.equal(why(pts, { t: t0 - 864e5, lat: 47.13, lon: 10.21 }), 'time'); assert.equal(why(pts, {}), 'time'); assert.deepEqual(bare({ id: 1, photos: [1], nophoto: [2] }), { id: 1 });
});

test('duch: tor, wyścig, wyzwanie w linku', async () => {
  const gh = await import('../js/ghost.js'), { analyze } = await import('../js/track.js'), e = await arlberg(), demo = JSON.parse(readFileSync(new URL('../data/demo.json', import.meta.url))), T0 = 1e12;
  const raw = demo.map(p => ({ t: T0 + p[0] * 1000, lat: p[1], lon: p[2], acc: p[3], spd: p[4], alt: p[5] })), v = analyze(raw, e), runs = v.segs.filter(g => g.type === 'run' && g.dist > 1500), g = runs[0];
  const pts = gh.cut(v.pts, g.a, g.b); assert.ok(pts.length > 50 && pts.length <= 160); const c = gh.course(pts); assert.ok(Math.abs(c.len - g.dist) < g.dist * .03, `${c.len} ${g.dist}`); assert.equal(c.dur, Math.round((g.t1 - g.t0) / 100) * 100);
  const part = v.pts.slice(g.a, g.b + 1), ride = (k, noise = 0, list = part) => { const r = gh.race(pts), ev = []; let i = 0; for (const p of list) { const n = noise ? Math.sin(i++ * 2.3) * noise / 111195 : 0, x = r.step({ t: T0 + (p.t - list[0].t) * k, lat: p.lat + n, lon: p.lon, acc: 6, spd: p.v / k }); if (x) ev.push(x); } return { ev, r }; };
  for (const [k, sign] of [[.93, -1], [1, 0], [1.08, 1]]) { const { ev } = ride(k), z = ev.at(-1), want = (k - 1) * c.dur; assert.equal(ev[0].what, 'go'); assert.equal(z.what, 'end'); assert.ok(Math.abs(z.d - want) < 1500, `${k}: ${z.d} zamiast ${want}`); assert.ok(ev.filter(x => x.what === 'mark').length === 3); if (sign) assert.equal(Math.sign(z.d), sign); }
  assert.ok(Math.abs(ride(.93, 12).ev.at(-1).d + .07 * c.dur) < 2500); // szum GPS ±12 m
  const other = runs.find(x => gh.course(gh.cut(v.pts, x.a, x.b)).find(pts[0][0], pts[0][1], 0, 1e9).d > 300); assert.ok(other); assert.deepEqual(ride(1, 0, v.pts.slice(other.a, other.b + 1)).ev, []); // inna trasa nie startuje wyścigu
  const half = ride(1, 0, [...part.slice(0, 60), ...part.slice(60, 160).map(p => ({ ...p, lat: p.lat + .004 }))]); assert.equal(half.ev.at(-1).what, 'lost'); assert.equal(half.r.on, false);
  const link = gh.encode({ pts, name: 'Kandahar', who: 'Zoë 🎿' }), back = gh.decode(`https://x/#${link}`); assert.ok(link.length < 1600, link.length); assert.deepEqual(back.pts, pts); assert.equal(back.name, 'Kandahar'); assert.equal(back.who, 'Zoë 🎿');
  for (const bad of ['', '#d=AAAA', `#${link.slice(0, 300)}`, '#d=AQL_____________________.YQ.YQ', `#d=${'A'.repeat(500)}.YQ.YQ`]) assert.equal(gh.decode(bad), null);
  for (const n of [3, 8, 13, 40]) for (const spd of [null, 0]) { // postój na starcie nie zmienia wyniku, także gdy telefon nie zna prędkości
    const wait = Array.from({ length: n }, (_, i) => ({ ...part[0], t: part[0].t - (n - i) * 1000, v: 0 })), r = gh.race(pts), seen = []; for (const p of [...wait, ...part]) { const x = r.step({ t: p.t, lat: p.lat, lon: p.lon, acc: 6, spd: spd === null ? null : p.v }); if (x) seen.push(x); }
    assert.equal(seen.at(-1)?.what, 'end'); assert.ok(Math.abs(seen.at(-1).d) < 600, `postój ${n} s: ${Math.round(seen.at(-1).d)} ms`);
  }
  const mine = part.map(p => ({ ...p, t: T0 + (p.t - part[0].t) * .93 })), hit = gh.match(pts, mine, 0, mine.length - 1); assert.ok(Math.abs(hit.d + .07 * c.dur) < 1500); assert.equal(gh.match(pts, v.pts, other.a, other.b), null); // powtórka: ta sama trasa albo nic
  const f = gh.follow(pts, mine, 0, mine.length - 1, hit.from); near(f.delta(hit.t), hit.d, 700); near(f.delta(T0 + .93 * c.dur / 2), -.07 * c.dur / 2, 900); assert.equal(f.delta(T0 - 5000), f.delta(T0)); assert.ok(f.delta(hit.t + 60000) < 0);
  gh.arm({ pts, name: 'Kandahar', who: '' }); const { ev } = ride(.93), z = ev.at(-1), fast = part.map((p, i) => ({ ...p, t: T0 + (p.t - part[0].t) * .93 })), nowy = gh.redo(z, fast), r = gh.result(z, nowy); assert.deepEqual(r, { win: true, next: true }); assert.ok(Math.abs(gh.state().g.dur - .93 * c.dur) < 1500); assert.ok(Math.abs(gh.state().g.len - c.len) < 60); assert.equal(gh.result(z, nowy), null);
  gh.arm({ pts, name: 'Kandahar', who: 'Ania' }); assert.deepEqual(gh.result(z, nowy), { win: true, next: false }); assert.equal(gh.state().g.who, 'Ania'); assert.ok(gh.state().mine); gh.clear();
});

test('wszystkie pliki strony są poprawnym kodem', async () => {
  const { execFileSync } = await import('node:child_process'), { readdirSync } = await import('node:fs'), dir = new URL('../js/', import.meta.url);
  for (const f of readdirSync(dir)) execFileSync(process.execPath, ['--check', new URL(f, dir).pathname], { stdio: 'pipe' });
});

const pelny = async () => { const { makeLine, setOrigin } = await import('../js/geo.js'), e = await arlberg(), b = readFileSync('data/elev.bin'); setOrigin(e.origin); return { ...e, grid: { m: JSON.parse(readFileSync('data/elev.json')), data: new Int16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }, lifts: e.geo.lifts.features.map(makeLine), pistes: e.geo.pistes.features.map(makeLine) }; };
test('karta trasy: kawałki w jednej całości, nachylenie zgodne z terenem i z kolorem trasy', async () => {
  const P = await import('../js/piste.js'), e = await pelny(), B = P.book(e), one = (ref, n) => { const a = B.runs.filter(r => r.ref === ref && r.name === n); assert.equal(a.length, 1, `${n}: ${a.length}`); return a[0]; }, d = x => P.deg(P.facts(e, x).max);
  assert.equal(B.of.p.size, e.pistes.length); assert.equal(B.of.l.size, e.lifts.length);
  const z = P.facts(e, one('170', 'Madloch - Zug')); near(z.len, 3766, 60); near(z.hi, 2440, 15); near(z.lo, 1486, 10); near(P.deg(z.max), 32, 2.5); assert.equal(z.face, 'północny zachód'); near(z.share.reduce((a, b) => a + b, 0), 1, 1e-9);
  for (const r of B.runs) { const f = P.facts(e, r); assert.ok(f.len > 0 && Number.isFinite(f.avg) && Number.isFinite(f.max), r.name); assert.ok(f.max >= f.avg - .12 || r.c === 'link', `${r.name} ${f.max} ${f.avg}`); assert.ok(f.len <= r.segs.reduce((s, x) => s + x.len, 0) + 45 * r.segs.length, r.name); }
  const med = c => { const a = B.runs.filter(r => r.c === c && r.name && P.facts(e, r).len > 250).map(d).sort((x, y) => x - y); return a[a.length >> 1]; }; assert.ok(med('blue') < med('red') && med('red') < med('black') && med('black') < med('route'), 'im trudniejsza, tym bardziej stroma');
  assert.ok(P.rank(e, one('215', 'Langer Zug')).pct > 85); assert.equal(P.rank(e, B.runs.find(r => r.c === 'link')), null);
});
test('karta trasy: dotknięcie, wyciągi obok i słońce', async () => {
  const P = await import('../js/piste.js'), e = await pelny(), B = P.book(e), zug = B.runs.find(r => r.name === 'Madloch - Zug'), m = P.facts(e, zug).pts[120], hits = e.pistes.map(l => ({ k: 'p', id: l.id }));
  assert.equal(P.pick(e, m, hits), zug); assert.equal(P.pick(e, m, []), null); assert.deepEqual(P.links(e, zug).up.map(P.title), ['Madlochbahn']); assert.ok(P.links(e, B.lifts.find(l => l.name === 'Galzigbahn')).runs.length >= 3);
  const day = h => Date.UTC(2027, 0, 16, h), s = r => P.sunny(e, B.runs.find(x => x.name === r), day(11)); assert.ok(s('Kapall').now > .9, 'południowy stok w południe'); assert.ok(s('Langer Zug').now < .6, 'północny stok w styczniu'); assert.equal(P.sunny(e, zug, day(1)).now, 0);
});
test('każda nazwa z karty trasy i kafelków ma tłumaczenie', async () => {
  const { DICT } = await import('../js/i18n.js'), P = await import('../js/piste.js'), src = readFileSync('js/piste.js', 'utf8'), a = [...P.SIDE, ...[...src.matchAll(/const (?:HARD|KIND) = (.*?);/g)].flatMap(m => [...m[1].matchAll(/: '([^']+)'/g)].map(x => x[1])), ...[...src.matchAll(/kind = \{(.*?)\}/g)].flatMap(m => [...m[1].matchAll(/: '([^']+)'/g)].map(x => x[1])), ...[...readFileSync('js/home.js', 'utf8').matchAll(/'\w\w', '([A-Z][^']+)'/g)].map(x => x[1])];
  assert.ok(a.length > 30); assert.deepEqual(a.filter(k => !DICT.has(k)), []);
});
