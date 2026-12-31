// Geometria: lokalny układ w metrach, odległości, siatka wysokości.
export let LAT0 = 47.18, LON0 = 10.18;
const KY = 111195; let KX = KY * Math.cos(LAT0 * Math.PI / 180);
// Każdy rejon ma własny środek układu, inaczej odległości daleko od Alp byłyby złe.
export const setOrigin = ([lon, lat]) => { LON0 = lon; LAT0 = lat; KX = KY * Math.cos(lat * Math.PI / 180); };
export const toXY = (lon, lat) => [(lon - LON0) * KX, (lat - LAT0) * KY];
export const toLL = (x, y) => [x / KX + LON0, y / KY + LAT0];

export function dist(a, b) {
  const r = Math.PI / 180, dy = (b.lat - a.lat) * r, dx = (b.lon - a.lon) * r * Math.cos((a.lat + b.lat) / 2 * r);
  return Math.hypot(dx, dy) * 6371000;
}

// Najbliższy punkt łamanej: odległość i położenie wzdłuż (m).
export function project(line, x, y) {
  let best = { d: Infinity, at: 0 };
  for (let i = 1; i < line.xy.length; i++) {
    const [ax, ay] = line.xy[i - 1], [bx, by] = line.xy[i], dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    const d = Math.hypot(x - ax - t * dx, y - ay - t * dy);
    if (d < best.d) best = { d, at: line.cum[i - 1] + t * Math.sqrt(l2) };
  }
  return best;
}

export function makeLine(feature) {
  const xy = feature.geometry.coordinates.map(c => toXY(c[0], c[1])), cum = [0];
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  xy.forEach(([x, y], i) => {
    if (i) cum.push(cum[i - 1] + Math.hypot(x - xy[i - 1][0], y - xy[i - 1][1]));
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  });
  return { ...feature.properties, xy, cum, len: cum.at(-1), box: [x0, y0, x1, y1] };
}
export const near = (l, x, y, m) => x > l.box[0] - m && x < l.box[2] + m && y > l.box[1] - m && y < l.box[3] + m;

export function makeElev(meta, data) {
  return (lon, lat) => {
    const px = (lon - meta.w) / (meta.e - meta.w) * (meta.nx - 1), py = (meta.n - lat) / (meta.n - meta.s) * (meta.ny - 1);
    if (!(px >= 0 && py >= 0 && px < meta.nx - 1 && py < meta.ny - 1)) return null;
    const i = Math.floor(px), j = Math.floor(py), f = px - i, g = py - j, k = j * meta.nx + i;
    return (data[k] * (1 - f) * (1 - g) + data[k + 1] * f * (1 - g) + data[k + meta.nx] * (1 - f) * g + data[k + meta.nx + 1] * f * g) * meta.scale;
  };
}
