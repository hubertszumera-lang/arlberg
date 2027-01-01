import * as ml from '../vendor/maplibre-gl.mjs';
import { S } from './settings.js';
import { tile } from './region.js';
import { toV } from './fmt.js';
const at = p => new URL(p, document.baseURI).href;
ml.setWorkerUrl(at('vendor/maplibre-gl-worker.mjs'));
ml.addProtocol('teren', async r => ({ data: await tile(r.url.slice(8)) }));

// Kolory mapy: dzień i noc. s: prędkość od wolnej do szybkiej, zawsze ku większemu kontrastowi z tłem.
export const LOOK = {
  light: { bg: '#eef4f8', forest: '#c3d5d2', rock: '#dcdee5', water: '#9cc6e6', town: '#e8dfd7', shadow: '#466284', high: '#ffffff', acc: '#7d93ab', cont: '#6e88a3', road: '#ffffff', rail: '#8c97a2', lift: '#33414e', ltext: '#2a3540', peak: '#4c5f73', text: '#10202e', halo: '#f8fbfd', edge: '#ffffff', bedge: '#ffffff', sky: '#8fbde6', hor: '#eef4f8',
    p: { green: '#23924a', blue: '#1668c7', red: '#d22f27', black: '#1c1f24', route: '#c98a00', link: '#7b8794' }, s: ['#e39a00', '#ea5f24', '#cf2560', '#74207c', '#17106b'], g: ['#f0a25e', '#dd6a2c', '#b3311c', '#5c0f1c'] },
  dark: { bg: '#10181f', forest: '#15292a', rock: '#1c252e', water: '#143a54', town: '#2a2c30', shadow: '#04080c', high: '#6d8ba6', acc: '#1d2b37', cont: '#5b7389', road: '#33414d', rail: '#4a5661', lift: '#b3c2ce', ltext: '#d5e0e8', peak: '#93a9bb', text: '#eef5f9', halo: '#10181f', edge: '#0b1116', bedge: '#dfe8ee', sky: '#14263a', hor: '#1b2a38',
    p: { green: '#3fc173', blue: '#4b9dff', red: '#ff5d52', black: '#0a0d10', route: '#ffbf3d', link: '#8a98a5' }, s: ['#8f63e0', '#e8488f', '#ff8f45', '#ffdf70', '#c9fff4'], g: ['#a8502f', '#e4713a', '#ffa763', '#ffe9cf'] },
};
export const look = () => LOOK[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
const STEP = { km: [20, 40, 60, 80], mi: [15, 25, 40, 50] }; export const steps = () => STEP[S.unit];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), hex = a => '#' + a.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * t)); };
// Płynny kolor dla prędkości (m/s)
export function speedColor(v, s = look().s) { const st = steps(), k = toV(v), n = st.length, c = [st[0] / 2, ...st.slice(1).map((x, i) => (st[i] + x) / 2), st[n - 1] * 1.03]; if (k <= c[0]) return s[0]; for (let i = 1; i <= n; i++) if (k < c[i]) return mix(s[i - 1], s[i], (k - c[i - 1]) / (c[i] - c[i - 1])); return s[n]; }

const FONT = ['Barlow'], MED = ['Barlow Medium'], empty = { type: 'FeatureCollection', features: [] };
const zoom = (...s) => ['interpolate', ['exponential', 1.5], ['zoom'], ...s], by = (o, d) => ['match', ['get', 'c'], ...Object.entries(o).flat(), d], round = { 'line-cap': 'round', 'line-join': 'round' };
const label = ['case', ['all', ['has', 'ref'], ['has', 'name']], ['concat', ['get', 'ref'], ' ', ['get', 'name']], ['has', 'ref'], ['get', 'ref'], ['get', 'name']];
const layers = L => {
  const c = by(L.p, L.p.link), pt = by({ ...L.p, black: L.text, route: L === LOOK.light ? '#8a5f00' : L.p.route }, L.p.link), halo = { 'text-halo-color': L.halo, 'text-halo-width': 1.8 };
  return [
    { id: 'bg', type: 'background', paint: { 'background-color': L.bg } },
    { id: 'ground', type: 'fill', source: 'ground', paint: { 'fill-color': ['match', ['get', 'k'], 'forest', L.forest, 'rock', L.rock, 'water', L.water, L.town], 'fill-opacity': ['match', ['get', 'k'], 'rock', .5, .85] } },
    { id: 'shade', type: 'hillshade', source: 'shade', paint: { 'hillshade-shadow-color': L.shadow, 'hillshade-highlight-color': L.high, 'hillshade-accent-color': L.acc, 'hillshade-exaggeration': .45, 'hillshade-illumination-direction': 315, 'hillshade-illumination-anchor': 'viewport' } },
    { id: 'contours', type: 'line', source: 'contours', minzoom: 12.2, paint: { 'line-color': L.cont, 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12.2, 0, 13.5, .4], 'line-width': ['case', ['has', 'm'], 1.1, .5] } },
    { id: 'roads', type: 'line', source: 'roads', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['match', ['get', 'k'], 'rail', L.rail, L.road], 'line-width': zoom(10, ['match', ['get', 'k'], 'main', 1.4, .4], 16, ['match', ['get', 'k'], 'main', 9, 'rail', 2, 5]) } },
    { id: 'sunny', type: 'raster', source: 'sunny', layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 0, 'raster-resampling': 'linear' } },
    { id: 'areas', type: 'fill', source: 'areas', minzoom: 12, paint: { 'fill-color': c, 'fill-opacity': .13 } },
    { id: 'got', type: 'line', source: 'pistes', filter: ['==', ['get', 'id'], -1], layout: round, paint: { 'line-color': '#ffc933', 'line-width': zoom(10, 5, 13, 11, 16, 20), 'line-opacity': .8 } },
    { id: 'piste-edge', type: 'line', source: 'pistes', layout: round, paint: { 'line-color': ['match', ['get', 'c'], 'black', L.bedge, L.edge], 'line-width': zoom(10, 1.6, 13, 5, 16, 11), 'line-opacity': .85 } },
    { id: 'pistes', type: 'line', source: 'pistes', filter: ['!=', ['get', 'c'], 'route'], layout: round, paint: { 'line-color': c, 'line-width': zoom(10, .9, 13, 2.6, 16, 6) } },
    { id: 'routes', type: 'line', source: 'pistes', filter: ['==', ['get', 'c'], 'route'], layout: { 'line-join': 'round' }, paint: { 'line-color': L.p.route, 'line-width': zoom(10, .8, 13, 2.2, 16, 5), 'line-dasharray': [2.4, 1.3] } },
    { id: 'lifts', type: 'line', source: 'lifts', paint: { 'line-color': L.lift, 'line-width': zoom(10, .8, 13, 1.8, 16, 3) } },
    { id: 'focus', type: 'line', source: 'focus', layout: round, paint: { 'line-color': '#ffc933', 'line-width': zoom(10, 7, 13, 14, 16, 24), 'line-opacity': .75 } },
    { id: 'track-edge', type: 'line', source: 'track', filter: ['has', 'b'], layout: round, paint: { 'line-color': L.edge, 'line-width': zoom(10, 3.4, 13, 7, 16, 11) } },
    { id: 'track-lift', type: 'line', source: 'track', filter: ['!', ['has', 'b']], paint: { 'line-color': L.lift, 'line-width': zoom(10, 1.6, 16, 5), 'line-dasharray': [1, 1.2], 'line-opacity': .7 } },
    { id: 'track', type: 'line', source: 'track', filter: ['has', 'b'], layout: round, paint: { 'line-color': ['match', ['get', 'b'], 0, L.s[0], 1, L.s[1], 2, L.s[2], 3, L.s[3], L.s[4]], 'line-width': zoom(10, 2.2, 13, 4.6, 16, 8) } },
    { id: 'way-edge', type: 'line', source: 'way', layout: round, paint: { 'line-color': L.text, 'line-width': zoom(10, 6, 13, 11, 16, 18) } },
    { id: 'way', type: 'line', source: 'way', layout: round, paint: { 'line-color': '#ffc933', 'line-width': zoom(10, 3.4, 13, 6.5, 16, 11) } },
    { id: 'run-edge', type: 'line', source: 'run', layout: round, paint: { 'line-color': L.edge, 'line-width': zoom(10, 6, 13, 12, 16, 18) } },
    { id: 'run', type: 'line', source: 'run', layout: round, paint: { 'line-color': L.s[1], 'line-width': zoom(10, 4, 13, 7.5, 16, 12) } },
    { id: 'foe', type: 'line', source: 'foe', layout: round, paint: { 'line-color': '#7d6df0', 'line-width': zoom(10, 1.6, 13, 3, 16, 5), 'line-dasharray': [1.2, 2] } },
    { id: 'grade-edge', type: 'line', source: 'grade', layout: round, paint: { 'line-color': L.text === '#eef5f9' ? '#0b1116' : '#ffffff', 'line-width': zoom(10, 6, 13, 11, 16, 18) } },
    { id: 'grade', type: 'line', source: 'grade', layout: round, paint: { 'line-color': ['match', ['get', 'b'], 0, L.g[0], 1, L.g[1], 2, L.g[2], L.g[3]], 'line-width': zoom(10, 3.6, 13, 7, 16, 12) } },
    { id: 'piste-text', type: 'symbol', source: 'pistes', minzoom: 12.6, filter: ['any', ['has', 'ref'], ['has', 'name']], layout: { 'symbol-placement': 'line', 'text-field': label, 'text-font': FONT, 'text-size': 13, 'text-offset': [0, -.9], 'symbol-spacing': 420, 'text-max-angle': 35 }, paint: { 'text-color': pt, ...halo } },
    { id: 'lift-text', type: 'symbol', source: 'lifts', minzoom: 12, filter: ['has', 'name'], layout: { 'symbol-placement': 'line-center', 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': 13, 'text-offset': [0, .9] }, paint: { 'text-color': L.ltext, ...halo } },
    { id: 'peaks', type: 'symbol', source: 'points', minzoom: 12, filter: ['==', ['get', 'k'], 'peak'], layout: { 'text-field': ['concat', ['get', 'name'], '\n', ['to-string', ['get', 'h']], ' m'], 'text-font': MED, 'text-size': 12, 'symbol-sort-key': ['-', 0, ['get', 'h']] }, paint: { 'text-color': L.peak, ...halo } },
    { id: 'towns', type: 'symbol', source: 'points', filter: ['==', ['get', 'k'], 'town'], layout: { 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': zoom(10, 14, 14, 20) }, paint: { 'text-color': L.text, ...halo, 'text-halo-width': 2.2 } },
    { id: 'me-acc', type: 'circle', source: 'me', filter: ['has', 'live'], paint: { 'circle-radius': 22, 'circle-color': '#ffc933', 'circle-opacity': .25 } },
    { id: 'me', type: 'circle', source: 'me', paint: { 'circle-radius': 8, 'circle-color': L.text, 'circle-stroke-color': L.halo, 'circle-stroke-width': 3 } },
  ];
};
const sky = L => ({ 'sky-color': L.sky, 'horizon-color': L.hor, 'fog-color': L.hor, 'sky-horizon-blend': .6, 'horizon-fog-blend': .6, 'fog-ground-blend': .75 });
const wide = () => innerWidth >= 800, calm = matchMedia('(prefers-reduced-motion: reduce)');

export function createMap(el, pad, home) {
  const mem = () => ({ type: 'geojson', data: empty }), dem = () => ({ type: 'raster-dem', tiles: ['teren://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 256, minzoom: 9, maxzoom: 13 });
  const map = new ml.Map({
    container: el, attributionControl: false, minZoom: 7, maxZoom: 17.5, maxPitch: 75, bounds: home, fitBoundsOptions: { padding: pad() },
    style: {
      version: 8, 'font-faces': { Barlow: at('vendor/barlow-latin-600.woff2'), 'Barlow Medium': at('vendor/barlow-latin-500.woff2') },
      sources: { dem: dem(), shade: dem(), contours: mem(), ground: mem(), roads: mem(), areas: mem(), pistes: mem(), lifts: mem(), points: mem(), track: mem(), focus: mem(), grade: mem(), way: mem(), foe: mem(), sunny: { type: 'image', url: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', coordinates: [[0, .1], [.1, .1], [.1, 0], [0, 0]] }, run: { ...mem(), lineMetrics: true }, me: mem() },
      sky: sky(look()), layers: layers(look()),
    },
  });
  map.setPadding(pad()); map.touchPitch.enable(); map.on('error', () => {}); // brak kafla terenu nie psuje mapy
  const ready = new Promise(r => map.once('style.load', r)), set = (id, d) => ready.then(() => map.getSource(id)?.setData(d));
  let is3D = false, box = home, day = null, run = null, got = null, lit = null;
  const line = (pts, props) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: pts } });
  const bucket = v => { const k = toV(v), s = steps(); let b = 0; while (b < s.length && k >= s[b]) b++; return b; };
  const dim = () => ready.then(() => {
    for (const l of ['pistes', 'routes', 'lifts']) map.setPaintProperty(l, 'line-opacity', day || run ? .5 : 1);
    for (const [l, o] of [['track', .3], ['track-edge', .3], ['track-lift', .3]]) map.setPaintProperty(l, 'line-opacity', run ? o : l === 'track-lift' ? .7 : 1);
  });
  // Po otwarciu dnia ślad rysuje się od pierwszego do ostatniego zjazdu, a przed nim jedzie jasny punkt.
  let film = 0, comet = null; const PART = [['track-edge', ['has', 'b']], ['track-lift', ['!', ['has', 'b']]], ['track', ['has', 'b']]], upTo = q => ready.then(() => PART.forEach(([l, f]) => map.setFilter(l, q == null ? f : ['all', f, ['<=', ['get', 'o'], q]])));
  const still = () => { if (!film) return; cancelAnimationFrame(film); film = 0; comet?.remove(); comet = null; upTo(null); };
  function reveal(pts) {
    const T = 1700, N = 28, el = document.createElement('div'); el.className = 'comet'; comet = new ml.Marker({ element: el }).setLngLat([pts[0].lon, pts[0].lat]).addTo(map); let was = -1, t0 = 0;
    const step = now => { t0 ||= now; const p = Math.min(1, (now - t0) / T), e = p * p * (3 - 2 * p), q = Math.floor(e * N), a = pts[Math.min(pts.length - 1, Math.floor(e * pts.length))]; comet?.setLngLat([a.lon, a.lat]); if (q !== was) { was = q; upTo(q / N); } if (p < 1) film = requestAnimationFrame(step); else still(); }; film = requestAnimationFrame(step);
  }
  // Rysuje przejazd z kolorem prędkości w każdym miejscu.
  function gradient() {
    if (!run) return; const total = run.at(-1).s - run[0].s || 1, s = look().s, st = []; let last = -1;
    for (const p of run) { const f = Math.min(1, (p.s - run[0].s) / total); if (f - last < .006) continue; st.push(f, speedColor(p.v, s)); last = f; }
    if (st.length < 4) return map.setPaintProperty('run', 'line-gradient', undefined);
    map.setPaintProperty('run', 'line-gradient', ['interpolate', ['linear'], ['line-progress'], ...st]);
  }
  const terrain = () => map.setTerrain(is3D ? { source: 'dem', exaggeration: S.relief } : null);
  // Kamera ma już własny margines na panel, więc dodajemy tylko brakującą część.
  const rest = () => { const p = pad(), t = map.getPadding(); return Object.fromEntries(Object.keys(p).map(k => [k, Math.max(8, p[k] - (t[k] ?? 0))])); };
  const vis = (l, on) => map.setLayoutProperty(l, 'visibility', on ? 'visible' : 'none');
  const api = {
    map, ready,
    home: () => map.fitBounds(box, { padding: rest(), pitch: map.getPitch(), bearing: 0, duration: calm.matches ? 0 : 1200 }),
    region(e, move = true) {
      box = e.view; const own = e.id === 'arlberg';
      for (const f of ['contours', 'ground', 'roads', 'areas']) set(f, own ? at(`data/${f}.geojson`) : empty);
      set('pistes', e.geo.pistes); set('lifts', e.geo.lifts); set('points', e.geo.points); if (move) api.home();
    },
    theme() {
      ready.then(() => { const L = look(); for (const l of layers(L)) for (const k in l.paint) map.setPaintProperty(l.id, k, l.paint[k]); map.setSky(sky(L)); lit = null; dim(); gradient(); api.got(got); });
    },
    options() { ready.then(() => { vis('contours', S.contours); for (const l of ['ground', 'roads']) vis(l, S.ground); for (const l of ['piste-text', 'lift-text', 'peaks']) vis(l, S.names); if (is3D) terrain(); if (!S.sun) api.sun(null); }); },
    fit(coords, o = {}) {
      if (!coords.length) return; const b = new ml.LngLatBounds(coords[0], coords[0]); coords.forEach(c => b.extend(c));
      map.fitBounds(b, { padding: rest(), maxZoom: 15.5, duration: calm.matches ? 0 : 900, pitch: map.getPitch(), bearing: map.getBearing(), ...o });
    },
    set3D(on) { is3D = on; return ready.then(() => { terrain(); if (!on) api.sun(null); map.easeTo({ pitch: on ? 62 : 0, bearing: on ? map.getBearing() : 0, duration: calm.matches ? 0 : 900 }); }); },
    get is3D() { return is3D; },
    track(d, live = false) {
      day = d; const f = []; still();
      if (d) {
        const { pts, segs } = d, lift = new Uint8Array(pts.length); for (const s of segs) if (s.type === 'lift') lift.fill(1, s.a + 1, s.b + 1);
        let cur = null, kind = null;
        for (let i = 1; i < pts.length; i++) {
          if (pts[i].gap) { cur = null; continue; }
          const k = lift[i] ? 'lift' : bucket(pts[i].v);
          if (!cur || k !== kind) f.push(line(cur = [[pts[i - 1].lon, pts[i - 1].lat]], { ...(k === 'lift' ? {} : { b: k }), o: i / pts.length }));
          cur.push([pts[i].lon, pts[i].lat]); kind = k;
        }
      }
      if (live && d?.pts.length > 40) { film = 1; upTo(-1); set('track', { type: 'FeatureCollection', features: f }).then(() => { if (film === 1 && day === d) reveal(d.pts); }); return dim(); }
      dim(); return set('track', { type: 'FeatureCollection', features: f });
    },
    run(pts) { if (pts) still(); run = pts?.length > 1 ? pts : null; dim(); ready.then(gradient); return set('run', run ? line(run.map(p => [p.lon, p.lat]), {}) : empty); },
    // Podświetla przejechane trasy z kolekcji.
    got(ids) { got = ids; ready.then(() => map.setFilter('got', ids?.length ? ['in', ['get', 'id'], ['literal', ids]] : ['==', ['get', 'id'], -1])); },
    shade: (url, coordinates) => ready.then(() => { vis('sunny', !!url); if (url) map.getSource('sunny').updateImage({ url, coordinates }); }),
    way: c => set('way', c?.length > 1 ? line(c, {}) : empty),
    foe: c => set('foe', c?.length > 1 ? line(c, {}) : empty),
    // Oddaje miejsce i to, co jest pod palcem: numery tras i wyciągów w promieniu 18 punktów. Znaczniki znajomych i zdjęć mają własne dotknięcie.
    tap: f => map.on('click', e => {
      let hits = null; if (e.originalEvent?.target === map.getCanvas()) try { const { x, y } = e.point, r = 18; hits = map.queryRenderedFeatures([[x - r, y - r], [x + r, y + r]], { layers: ['pistes', 'routes', 'lifts', 'piste-text', 'lift-text'] }).map(q => ({ k: q.source === 'lifts' ? 'l' : 'p', id: q.properties.id })); } catch { /* mapa jeszcze się wczytuje */ }
      f({ lon: e.lngLat.lng, lat: e.lngLat.lat }, hits);
    }),
    // Trasa w kolorach stromizny: [lon, lat, przedział].
    grade: a => { const f = []; if (a) for (let i = 1, k = 0; i < a.length; i++) if (i === a.length - 1 || a[i][2] !== a[k][2]) { f.push(line(a.slice(k, i + 1).map(c => [c[0], c[1]]), { b: a[k][2] })); k = i; } return set('grade', { type: 'FeatureCollection', features: f }); },
    focus: lines => set('focus', { type: 'FeatureCollection', features: (lines ?? []).map(l => line(l, {})) }),
    me: (p, live) => set('me', p ? { type: 'Feature', properties: live ? { live: 1 } : {}, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } } : empty),
    follow: (p, deg) => map.easeTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 14), padding: pad(), duration: 800, ...(deg != null ? { bearing: deg } : {}) }),
    margin: on => map.setPadding(on ? { ...pad(), top: 70, left: wide() ? 440 : 0, right: 0 } : pad()),
    marker(node) { return new ml.Marker({ element: node, anchor: 'center', subpixelPositioning: true, opacityWhenCovered: '.9' }); },
    // Światło słoneczne o danej godzinie (tylko 3D: na płaskiej mapie światło z południa odwraca rzeźbę).
    sun(s) {
      const on = s && is3D && S.sun, key = on ? `${Math.round(s.az / 4)}|${Math.round(s.alt / 2)}` : 'x'; if (key === lit) return; lit = key;
      ready.then(() => {
        const L = look(); map.setPaintProperty('shade', 'hillshade-illumination-anchor', on ? 'map' : 'viewport'); map.setPaintProperty('shade', 'hillshade-illumination-direction', on ? Math.round(s.az) % 360 : 315);
        if (!on) return map.setSky(sky(L)); const g = Math.max(0, 1 - Math.abs(s.alt) / 12), n = Math.max(0, Math.min(1, -s.alt / 10));
        map.setSky({ ...sky(L), 'sky-color': mix(L.sky, '#131f3d', n), 'horizon-color': mix(mix(L.hor, '#ffb27a', g), '#1b2742', n), 'fog-color': mix(mix(L.hor, '#f6c9a6', g * .7), '#1b2742', n) });
      });
    },
  };
  return api;
}
