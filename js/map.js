import * as ml from '../vendor/maplibre-gl.mjs';
const at = p => new URL(p, document.baseURI).href;
ml.setWorkerUrl(at('vendor/maplibre-gl-worker.mjs'));

export const PISTE = { blue: '#1668c7', red: '#d22f27', black: '#1c1f24', route: '#c98a00', link: '#7b8794' };
export const SPEED = ['#4fb07a', '#1f8a55', '#0b6340', '#063b28'], STEPS = [20, 40, 60];
const HOME = [[10.09, 47.1], [10.285, 47.272]], FONT = ['Barlow'], MED = ['Barlow Medium'];
const empty = { type: 'FeatureCollection', features: [] };
const cCase = ['match', ['get', 'c'], ...Object.entries(PISTE).flat(), PISTE.link];
const zoom = (...s) => ['interpolate', ['exponential', 1.5], ['zoom'], ...s];
const label = ['case', ['all', ['has', 'ref'], ['has', 'name']], ['concat', ['get', 'ref'], ' ', ['get', 'name']], ['has', 'ref'], ['get', 'ref'], ['get', 'name']];

export function createMap(el, pad) {
  const geo = f => ({ type: 'geojson', data: at(`data/${f}.geojson`) }), mem = () => ({ type: 'geojson', data: empty });
  const dem = () => ({ type: 'raster-dem', tiles: [at('data/dem/') + '{z}/{x}/{y}.png'], encoding: 'terrarium', tileSize: 256, minzoom: 9, maxzoom: 13, bounds: [10.04, 47.075, 10.325, 47.29] });
  const map = new ml.Map({
    container: el, attributionControl: false, minZoom: 8.8, maxZoom: 17.5, maxPitch: 72, maxBounds: [[9.5, 46.4], [10.85, 47.85]],
    bounds: HOME, fitBoundsOptions: { padding: pad() },
    style: {
      version: 8, 'font-faces': { Barlow: at('vendor/barlow-latin-600.woff2'), 'Barlow Medium': at('vendor/barlow-latin-500.woff2') },
      sources: {
        dem: dem(), shade: dem(), contours: geo('contours'), ground: geo('ground'), roads: geo('roads'), areas: geo('areas'),
        pistes: geo('pistes'), lifts: geo('lifts'), points: geo('points'), track: mem(), focus: mem(), me: mem(),
      },
      sky: { 'sky-color': '#a9c9e4', 'horizon-color': '#f3f7fa', 'fog-color': '#f3f7fa', 'sky-horizon-blend': .6 },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#f3f7fa' } },
        { id: 'ground', type: 'fill', source: 'ground', paint: { 'fill-color': ['match', ['get', 'k'], 'forest', '#c9d6d8', 'rock', '#dedfe4', 'water', '#a9cbe3', '#e6dfd8'], 'fill-opacity': ['match', ['get', 'k'], 'rock', .5, .85] } },
        { id: 'shade', type: 'hillshade', source: 'shade', paint: { 'hillshade-shadow-color': '#4d6784', 'hillshade-highlight-color': '#ffffff', 'hillshade-accent-color': '#7d93ab', 'hillshade-exaggeration': .42, 'hillshade-illumination-direction': 315 } },
        { id: 'contours', type: 'line', source: 'contours', minzoom: 12.2, paint: { 'line-color': '#6e88a3', 'line-opacity': ['interpolate', ['linear'], ['zoom'], 12.2, 0, 13.5, .4], 'line-width': ['case', ['has', 'm'], 1.1, .5] } },
        { id: 'roads', type: 'line', source: 'roads', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['match', ['get', 'k'], 'rail', '#8c97a2', '#ffffff'], 'line-width': zoom(10, ['match', ['get', 'k'], 'main', 1.4, .4], 16, ['match', ['get', 'k'], 'main', 9, 'rail', 2, 5]) } },
        { id: 'areas', type: 'fill', source: 'areas', minzoom: 12, paint: { 'fill-color': cCase, 'fill-opacity': .12 } },
        { id: 'piste-edge', type: 'line', source: 'pistes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': zoom(10, 1.6, 13, 5, 16, 11), 'line-opacity': .85 } },
        { id: 'pistes', type: 'line', source: 'pistes', filter: ['!=', ['get', 'c'], 'route'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': cCase, 'line-width': zoom(10, .9, 13, 2.6, 16, 6) } },
        { id: 'routes', type: 'line', source: 'pistes', filter: ['==', ['get', 'c'], 'route'], layout: { 'line-join': 'round' }, paint: { 'line-color': PISTE.route, 'line-width': zoom(10, .8, 13, 2.2, 16, 5), 'line-dasharray': [2.4, 1.3] } },
        { id: 'lifts', type: 'line', source: 'lifts', paint: { 'line-color': '#3b4855', 'line-width': zoom(10, .8, 13, 1.8, 16, 3) } },
        { id: 'focus', type: 'line', source: 'focus', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffc933', 'line-width': zoom(10, 7, 13, 14, 16, 24), 'line-opacity': .75 } },
        { id: 'track-edge', type: 'line', source: 'track', filter: ['has', 'b'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#fff', 'line-width': zoom(10, 3.4, 13, 7, 16, 11) } },
        { id: 'track-lift', type: 'line', source: 'track', filter: ['!', ['has', 'b']], paint: { 'line-color': '#5c6b78', 'line-width': zoom(10, 1.6, 16, 5), 'line-dasharray': [1, 1.2] } },
        { id: 'track', type: 'line', source: 'track', filter: ['has', 'b'], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': ['match', ['get', 'b'], 0, SPEED[0], 1, SPEED[1], 2, SPEED[2], SPEED[3]], 'line-width': zoom(10, 2.2, 13, 4.6, 16, 8) } },
        { id: 'piste-text', type: 'symbol', source: 'pistes', minzoom: 12.6, filter: ['any', ['has', 'ref'], ['has', 'name']], layout: { 'symbol-placement': 'line', 'text-field': label, 'text-font': FONT, 'text-size': 13, 'text-offset': [0, -.9], 'symbol-spacing': 420, 'text-max-angle': 35 }, paint: { 'text-color': ['match', ['get', 'c'], 'route', '#8a5f00', ...Object.entries(PISTE).filter(e => e[0] !== 'route').flat(), PISTE.link], 'text-halo-color': '#fff', 'text-halo-width': 1.8 } },
        { id: 'lift-text', type: 'symbol', source: 'lifts', minzoom: 12, filter: ['has', 'name'], layout: { 'symbol-placement': 'line-center', 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': 13, 'text-offset': [0, .9] }, paint: { 'text-color': '#2a3540', 'text-halo-color': '#fff', 'text-halo-width': 1.8 } },
        { id: 'peaks', type: 'symbol', source: 'points', minzoom: 12, filter: ['==', ['get', 'k'], 'peak'], layout: { 'text-field': ['concat', ['get', 'name'], '\n', ['to-string', ['get', 'h']], ' m'], 'text-font': MED, 'text-size': 12, 'symbol-sort-key': ['-', 0, ['get', 'h']] }, paint: { 'text-color': '#4c5f73', 'text-halo-color': '#f3f7fa', 'text-halo-width': 1.5 } },
        { id: 'towns', type: 'symbol', source: 'points', filter: ['==', ['get', 'k'], 'town'], layout: { 'text-field': ['get', 'name'], 'text-font': FONT, 'text-size': zoom(10, 14, 14, 20), 'text-allow-overlap': false }, paint: { 'text-color': '#10202e', 'text-halo-color': '#f3f7fa', 'text-halo-width': 2.2 } },
        { id: 'me-acc', type: 'circle', source: 'me', filter: ['has', 'live'], paint: { 'circle-radius': 20, 'circle-color': '#0b7a4b', 'circle-opacity': .18 } },
        { id: 'me', type: 'circle', source: 'me', paint: { 'circle-radius': 8, 'circle-color': '#0b7a4b', 'circle-stroke-color': '#fff', 'circle-stroke-width': 3 } },
      ],
    },
  });
  map.touchPitch.enable();
  const ready = new Promise(r => map.once('load', r)), set = (id, d) => ready.then(() => map.getSource(id)?.setData(d));
  let is3D = false;
  const line = (pts, props) => ({ type: 'Feature', properties: props, geometry: { type: 'LineString', coordinates: pts } });
  const bucket = v => { const k = v * 3.6; let b = 0; while (b < 3 && k >= STEPS[b]) b++; return b; };
  const api = {
    map, ready, home: () => map.fitBounds(HOME, { padding: pad(), pitch: map.getPitch(), bearing: 0 }),
    fit(coords, o = {}) {
      if (!coords.length) return; const b = new ml.LngLatBounds(coords[0], coords[0]); coords.forEach(c => b.extend(c));
      map.fitBounds(b, { padding: pad(), maxZoom: 15.5, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 900, pitch: map.getPitch(), bearing: map.getBearing(), ...o });
    },
    set3D(on) { is3D = on; return ready.then(() => { map.setTerrain(on ? { source: 'dem', exaggeration: 1.25 } : null); map.easeTo({ pitch: on ? 60 : 0, bearing: on ? map.getBearing() : 0, duration: 700 }); }); },
    get is3D() { return is3D; },
    // Zjazdy w odcieniach zieleni według prędkości, wyciągi kropkowane.
    track(day) {
      const f = [];
      if (day) {
        const { pts, segs } = day, lift = new Uint8Array(pts.length); for (const s of segs) if (s.type === 'lift') lift.fill(1, s.a + 1, s.b + 1);
        let cur = null, kind = null;
        for (let i = 1; i < pts.length; i++) {
          if (pts[i].gap) { cur = null; continue; }
          const k = lift[i] ? 'lift' : bucket(pts[i].v);
          if (!cur || k !== kind) f.push(line(cur = [[pts[i - 1].lon, pts[i - 1].lat]], k === 'lift' ? {} : { b: k }));
          cur.push([pts[i].lon, pts[i].lat]); kind = k;
        }
      }
      ready.then(() => { for (const l of ['pistes', 'routes']) map.setPaintProperty(l, 'line-opacity', day ? .5 : 1); });
      return set('track', { type: 'FeatureCollection', features: f });
    },
    focus: lines => set('focus', { type: 'FeatureCollection', features: (lines ?? []).map(l => line(l, {})) }),
    me: (p, live) => set('me', p ? { type: 'Feature', properties: live ? { live: 1 } : {}, geometry: { type: 'Point', coordinates: [p.lon, p.lat] } } : empty),
    follow: p => map.easeTo({ center: [p.lon, p.lat], zoom: Math.max(map.getZoom(), 14), padding: pad(), duration: 800 }),
  };
  return api;
}
