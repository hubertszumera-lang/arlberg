import test from 'node:test'; import assert from 'node:assert/strict';
import { analyze, clean, parseGPX, toGPX } from '../js/track.js';
import { load, simulate, PLAN } from '../tools/make_demo.mjs';
const env = load();
const seq = r => r.segs.map(s => s.type === 'lift' ? s.name : 'run');
for (const seed of [7, 21, 99, 1234]) test(`cały dzień odtworzony co do wyciągu, seed ${seed}`, () => {
  const { pts, truth } = simulate(env, PLAN, { seed, noise: seed === 99 ? 7 : 4 }), r = analyze(pts, env);
  assert.deepEqual(seq(r), truth);
  assert.ok(Math.abs(r.stats.max - Math.max(...pts.map(p => p.spd))) < 2, 'maks. prędkość');
});
test('rzadki ślad (co 6 s) też działa', () => { const s = simulate(env, PLAN.slice(0, 7), { step: 6 }); assert.deepEqual(seq(analyze(s.pts, env)), s.truth); });
test('ślad bez prędkości i wysokości (sam GPX)', () => {
  const s = simulate(env, PLAN.slice(0, 5)), r = analyze(s.pts.map(p => ({ ...p, spd: null, alt: null })), env);
  assert.deepEqual(seq(r), s.truth); assert.ok(r.stats.max < Math.max(...s.pts.map(p => p.spd)) * 1.2, `max ${r.stats.max}`);
});
test('skok GPS nie zawyża rekordu', () => {
  const { pts } = simulate(env, PLAN.slice(0, 3)), a = analyze(pts, env), bad = pts.map(p => ({ ...p }));
  for (const i of [300, 450, 600]) { bad[i].lat += .004; bad[i].spd = 60; }
  bad[500].spd = 70;
  const b = analyze(bad, env); assert.ok(Math.abs(a.stats.max - b.stats.max) < 1); assert.deepEqual(seq(a), seq(b));
});
test('przerwa w nagraniu nie tworzy prędkości', () => {
  const { pts } = simulate(env, PLAN.slice(0, 4)), cut = [...pts.slice(0, 600), ...pts.slice(760)], r = analyze(cut, env);
  assert.equal(r.stats.gaps, 1); assert.ok(r.stats.max < 23);
});
test('postój w miejscu to nie zjazd', () => {
  const p = simulate(env, ['Galzigbahn'], {}).pts[0], pts = Array.from({ length: 900 }, (_, i) => ({ ...p, t: p.t + i * 2000, lat: p.lat + Math.sin(i / 9) * 8e-5, lon: p.lon + Math.cos(i / 7) * 8e-5, spd: .2 }));
  assert.equal(analyze(pts, env).segs.length, 0);
});
test('czysty ślad po błędnym pierwszym punkcie się podnosi', () => {
  const { pts } = simulate(env, ['Galzigbahn']); const bad = [{ ...pts[0], t: pts[0].t - 2000, lat: pts[0].lat + .2 }, ...pts];
  assert.ok(clean(bad).length > pts.length - 40);
});
test('GPX w obie strony', () => {
  const { pts } = simulate(env, ['Galzigbahn']); const q = parseGPX(toGPX(pts, 'A & <B>'));
  assert.equal(q.length, pts.length); assert.equal(q[5].lat, pts[5].lat); assert.equal(q[5].t, pts[5].t);
  assert.throws(() => parseGPX('<gpx/>'), /nie ma śladu/); assert.throws(() => parseGPX('<trkpt lat="47" lon="10"></trkpt>'), /godzin/);
});
test('nieznany wyciąg rozpoznany po wznoszeniu', () => {
  const s = simulate(env, PLAN.slice(0, 3)), r = analyze(s.pts, { ...env, lifts: env.lifts.filter(l => l.name !== 'Zammermoosbahn') });
  assert.deepEqual(r.segs.map(x => x.type), s.truth.map(x => x === 'run' ? 'run' : 'lift')); assert.equal(r.segs.filter(x => x.type === 'lift' && !x.name).length, 1);
});
test('puste dane', () => { assert.equal(analyze([], env).stats.runs, 0); });
