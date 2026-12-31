// Silnik śladu: filtruje GPS, rozpoznaje wyciągi i zjazdy, dopasowuje trasy.
// Punkt: {t (ms), lat, lon, acc (m), spd (m/s|null), alt (m|null)}
import { setOrigin, toXY, dist, project, near } from './geo.js';

export const GAP = 60000;          // przerwa w nagraniu dłuższa niż minuta
const MAX_V = 45, MAX_ACC = 8;     // m/s oraz m/s²: powyżej to skok GPS
const LIFT_OFF = 35, PISTE_OFF = 45;
const BOTH_WAYS = new Set(['gondola', 'cable_car']);
const median = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

// Czy przyjąć nowy punkt po ostatnim przyjętym?
export function accept(prev, p) {
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon) || !Number.isFinite(p.t)) return false;
  if (p.acc != null && p.acc > 50) return false;
  if (!prev) return true;
  const dt = (p.t - prev.t) / 1000;
  if (dt <= 0) return false;
  if (dt > 60) return true;
  const slack = Math.min(30, (p.acc ?? 10) / 2);
  return Math.max(0, dist(prev, p) - slack) / dt <= MAX_V;
}

export function clean(raw) {
  const out = []; let prev = null, rejected = 0;
  for (const p of raw) {
    if (accept(prev, p)) { out.push(p); prev = p; rejected = 0; }
    // po serii odrzuceń to raczej poprzedni punkt był błędny
    else if (prev && p.t > prev.t && (p.acc ?? 0) <= 50 && ++rejected >= 5) { out.push({ ...p, jump: true }); prev = p; rejected = 0; }
  }
  return out;
}

// Dodaje x, y, wysokość z modelu terenu, dystans od poprzedniego i wygładzoną prędkość.
export function enrich(pts, elev) {
  const n = pts.length, q = pts.map(p => {
    const [x, y] = toXY(p.lon, p.lat);
    return { ...p, x, y, h: elev?.(p.lon, p.lat) ?? p.alt ?? null };
  });
  // Bez wysokości w całym śladzie nie ma sensu mieszać źródeł.
  let last = q.find(p => p.h != null)?.h ?? 0;
  for (const p of q) { if (p.h == null) p.h = last; last = p.h; }
  for (let i = 0; i < n; i++) {
    const a = q[i - 1], p = q[i];
    p.gap = !a || p.t - a.t > GAP || !!p.jump;
    p.d = a && !p.jump ? dist(a, p) : 0;
    p.raw = p.gap ? 0 : (p.spd != null && p.spd >= 0 ? p.spd : p.d / ((p.t - a.t) / 1000));
  }
  for (let i = 1; i < n; i++) { // niemożliwe przyspieszenie = błąd pomiaru
    const dt = (q[i].t - q[i - 1].t) / 1000;
    if (!q[i].gap && q[i].raw > q[i - 1].raw + MAX_ACC * dt + 1) q[i].raw = q[i - 1].raw + MAX_ACC * dt;
  }
  for (let i = 0, s = 0; i < n; i++) q[i].s = s += q[i].d;  // droga od początku dnia
  for (let i = 0; i < n; i++) {
    const w = [];
    for (let k = Math.max(0, i - 2); k <= Math.min(n - 1, i + 2); k++) if (Math.abs(q[k].t - q[i].t) <= 6000) w.push(q[k].raw);
    q[i].v = median(w);
    let s = 0, c = 0;
    for (let k = Math.max(0, i - 3); k <= Math.min(n - 1, i + 3); k++) if (Math.abs(q[k].t - q[i].t) <= 15000) { s += q[k].h; c++; }
    q[i].hs = s / c;
  }
  return q;
}

// Przejazd wyciągiem: punkty trzymają się liny i postępują od stacji do stacji.
export function findLifts(q, lifts) {
  const cand = [];
  for (const L of lifts) {
    if (L.len < 120) continue;
    let run = null;
    const close = () => {
      if (run && run.pts.length > 2) {
        for (const dir of BOTH_WAYS.has(L.k) ? [1, -1] : [1]) {
          // najdłuższy odcinek, na którym postęp się nie cofa (o więcej niż 30 m)
          let s = 0, top = -Infinity;
          const flush = e => {
            const seg = run.pts.slice(s, e); if (seg.length < 3) return;
            // odcina czekanie przy stacjach
            let b = 0, f = seg.length - 1;
            const lo = Math.min(...seg.map(p => p.at * dir)), hi = Math.max(...seg.map(p => p.at * dir));
            while (b < f && seg[b + 1].at * dir <= lo + 25) b++;
            while (f > b && seg[f - 1].at * dir >= hi - 25) f--;
            const mid = seg.slice(b, f + 1), cover = (hi - lo) / L.len;
            if (cover < .7 || mid.length < 2) return;
            const off = mid.reduce((a, p) => a + p.d, 0) / mid.length;
            const secs = (q[mid.at(-1).i].t - q[mid[0].i].t) / 1000;
            const v = (hi - lo) / Math.max(1, secs);
            if (v > 14 || v < .5) return;
            let path = 0;
            for (let i = mid[0].i + 1; i <= mid.at(-1).i; i++) path += q[i].d;
            // w dół (gondolą) wymagamy jazdy prosto po linie, bo pod nią bywa trasa
            if (dir < 0 && (off > 12 || path > (hi - lo) * 1.04 || cover < .85)) return;
            cand.push({ lift: L, a: mid[0].i, b: mid.at(-1).i, off, cover, down: dir < 0 });
          };
          run.pts.forEach((p, k) => {
            const at = p.at * dir;
            if (at < top - 30) { flush(k); s = k; top = at; } else top = Math.max(top, at);
          });
          flush(run.pts.length);
        }
      }
      run = null;
    };
    for (let i = 0; i < q.length; i++) {
      const p = q[i], m = near(L, p.x, p.y, LIFT_OFF) ? project(L, p.x, p.y) : null;
      if (m && m.d <= LIFT_OFF) { (run ??= { pts: [], miss: 0 }).pts.push({ i, at: m.at, d: m.d }); run.miss = 0; }
      else if (run && ++run.miss > 2) close();
    }
    close();
  }
  // przy liniach równoległych wygrywa pełniejszy i bliższy
  cand.sort((x, y) => (y.cover - y.off / 60) - (x.cover - x.off / 60));
  const used = [];
  for (const c of cand) if (!used.some(u => c.a < u.b && c.b > u.a)) used.push(c);
  return used.sort((x, y) => x.a - y.a);
}

// Punkty zwrotne wysokości z histerezą: naprzemienne wzniesienia i spadki.
function turns(q, a, b, th) {
  const out = [a]; let dir = 0, ext = a, lo = a, hi = a;
  for (let i = a; i <= b; i++) {
    const h = q[i].hs;
    if (!dir) {
      if (h < q[lo].hs) lo = i; if (h > q[hi].hs) hi = i;
      if (q[hi].hs - h > th) { dir = -1; if (hi > a) out.push(hi); ext = i; }
      else if (h - q[lo].hs > th) { dir = 1; if (lo > a) out.push(lo); ext = i; }
    } else if (dir > 0 ? h > q[ext].hs : h < q[ext].hs) ext = i;
    else if (Math.abs(h - q[ext].hs) > th) { out.push(ext); dir = -dir; ext = i; }
  }
  if (dir && ext < b) out.push(ext);
  out.push(b);
  return [...new Set(out)];
}

export function matchPistes(q, a, b, pistes) {
  const steps = []; let cur = null, box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = a; i <= b; i++) { box = [Math.min(box[0], q[i].x), Math.min(box[1], q[i].y), Math.max(box[2], q[i].x), Math.max(box[3], q[i].y)]; }
  const pool = pistes.filter(P => P.box[0] < box[2] + 50 && P.box[2] > box[0] - 50 && P.box[1] < box[3] + 50 && P.box[3] > box[1] - 50);
  const key = P => P.ref || P.name ? `${P.ref ?? ''}|${P.name ?? ''}` : `#${P.id}`;
  for (let i = a + 1; i <= b; i++) {
    const p = q[i]; let best = null, bd = PISTE_OFF;
    for (const P of pool) {
      if (!near(P, p.x, p.y, PISTE_OFF)) continue;
      const d = project(P, p.x, p.y).d - (cur && key(P) === cur.key ? 15 : 0); // trzymaj się bieżącej trasy
      if (d < bd) { bd = d; best = P; }
    }
    const k = best ? key(best) : 'off';
    if (!cur || cur.key !== k) steps.push(cur = { key: k, piste: best, m: 0 });
    cur.m += p.d;
  }
  const total = steps.reduce((s, x) => s + x.m, 0), out = [];
  for (const s of steps) {
    if (s.m < Math.max(120, total * .07)) continue;
    if (s.piste && !s.piste.ref && !s.piste.name) continue;
    if (out.at(-1)?.key === s.key) out.at(-1).m += s.m; else out.push({ ...s });
  }
  return out.map(s => ({ m: s.m, ...(s.piste ? { ref: s.piste.ref, name: s.piste.name, c: s.piste.c } : { off: true }) }));
}

function summarize(q, a, b) {
  let d = 0, moving = 0, max = 0, maxI = a, gap = false;
  for (let i = a + 1; i <= b; i++) {
    d += q[i].d; if (q[i].gap) { gap = true; continue; }
    if (q[i].v > .8) moving += q[i].t - q[i - 1].t;
    if (q[i].v > max && (q[i].acc ?? 0) <= 25) { max = q[i].v; maxI = i; }
  }
  return { a, b, t0: q[a].t, t1: q[b].t, dist: d, moving, max, maxI, gap, avg: moving ? d / (moving / 1000) : 0, h0: q[a].hs, h1: q[b].hs };
}

export function analyze(raw, { elev, lifts = [], pistes = [], origin, kind } = {}) {
  if (origin) setOrigin(origin);
  const q = enrich(clean(raw), elev), segs = [];
  if (q.length < 2) return { pts: q, segs, stats: totals(q, segs) };
  if (kind === 'move') return moving(q);
  const addFree = (a, b) => {
    if (b - a < 1) return;
    const tp = turns(q, a, b, 25); let prev = null;
    for (let k = 1; k < tp.length; k++) {
      let s = tp[k - 1], e = tp[k];
      while (s < e && q[s + 1].v < 1 && !q[s + 1].gap) s++;  // bez postoju na początku i końcu
      while (e > s && q[e].v < 1 && !q[e].gap) e--;
      if (e - s < 1) continue;
      const m = summarize(q, s, e), drop = m.h0 - m.h1;
      if (drop >= 25 && m.dist >= 100) {
        // krótki podjazd lub postój w środku nie kończy zjazdu
        if (prev && m.t0 - prev.t1 < 15 * 60000) {
          Object.assign(prev, summarize(q, prev.a, e), { drop: prev.drop + drop, pistes: matchPistes(q, prev.a, e, pistes) });
        } else segs.push(prev = { type: 'run', ...m, drop, pistes: matchPistes(q, s, e, pistes) });
      } else if (-drop >= 80 && -drop / ((m.t1 - m.t0) / 1000) > .5) prev = null, segs.push({ type: 'lift', name: null, ...m, drop: 0, climb: -drop });
    }
  };
  let at = 0;
  for (const l of findLifts(q, lifts)) {
    addFree(at, l.a);
    segs.push({ type: 'lift', name: l.lift.name ?? null, kind: l.lift.k, down: l.down, ...summarize(q, l.a, l.b), drop: 0, climb: q[l.b].hs - q[l.a].hs });
    at = l.b;
  }
  addFree(at, q.length - 1);
  return { pts: q, segs, stats: totals(q, segs) };
}

// Sporty bez wyciągów: odcinki między postojami dłuższymi niż 5 minut, z sumą podejść i zejść.
function moving(q) {
  const segs = [], add = (a, b) => {
    while (a < b && q[a + 1].v < .5) a++; while (b > a && q[b].v < .5) b--; if (b - a < 2) return; const m = summarize(q, a, b); if (m.dist < 80) return;
    const tp = turns(q, a, b, 6); let up = 0, dn = 0; for (let i = 1; i < tp.length; i++) { const d = q[tp[i]].hs - q[tp[i - 1]].hs; if (d > 0) up += d; else dn -= d; } segs.push({ type: 'run', ...m, drop: dn, climb: up, pistes: [] });
  };
  let a = 0, still = null; for (let i = 1; i < q.length; i++) { if (q[i].gap) { add(a, i - 1); a = i; still = null; continue; } if (q[i].v >= .5) { still = null; continue; } still ??= i; if (q[i].t - q[still].t > 3e5) { if (still > a) add(a, still); a = i; } }
  add(a, q.length - 1); const s = totals(q, segs); return { pts: q, segs, stats: { ...s, runs: 0, lifts: 0, parts: segs.length, up: segs.reduce((n, x) => n + x.climb, 0) } };
}

function totals(q, segs) {
  const runs = segs.filter(s => s.type === 'run'), lifts = segs.filter(s => s.type === 'lift');
  const sum = (a, k) => a.reduce((s, x) => s + x[k], 0), top = runs.reduce((m, r) => !m || r.max > m.max ? r : m, null);
  return {
    runs: runs.length, lifts: lifts.length, drop: sum(runs, 'drop'), dist: sum(runs, 'dist'), max: top?.max ?? 0, maxT: top ? q[top.maxI].t : null,
    ski: sum(runs, 'moving'), avg: sum(runs, 'moving') ? sum(runs, 'dist') / (sum(runs, 'moving') / 1000) : 0,
    high: q.reduce((m, p) => Math.max(m, p.hs), -Infinity), t0: q[0]?.t ?? null, t1: q.at(-1)?.t ?? null, gaps: q.filter((p, i) => i && p.gap).length,
  };
}

// --- GPX
export function parseGPX(text) {
  // GPX jest prosty; wyrażenia regularne działają też poza przeglądarką.
  const out = [], re = /<(?:\w+:)?trkpt\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?trkpt>)/g; let m;
  const attr = (s, k) => parseFloat(new RegExp(`\\b${k}\\s*=\\s*["']([^"']+)`).exec(s)?.[1]);
  const tag = (s, k) => new RegExp(`<(?:\\w+:)?${k}\\b[^>]*>([^<]+)<`).exec(s)?.[1]?.trim();
  while ((m = re.exec(text))) {
    const b = m[2] ?? '', t = Date.parse(tag(b, 'time')), alt = parseFloat(tag(b, 'ele')), spd = parseFloat(tag(b, 'speed'));
    const p = { t, lat: attr(m[1], 'lat'), lon: attr(m[1], 'lon'), acc: null, spd: Number.isFinite(spd) ? spd : null, alt: Number.isFinite(alt) ? alt : null };
    if (Number.isFinite(p.lat) && Number.isFinite(p.lon)) out.push(p);
  }
  if (!out.length) throw new Error('W tym pliku nie ma śladu GPS.');
  if (out.some(p => !Number.isFinite(p.t))) throw new Error('Ślad nie ma zapisanych godzin, więc nie da się policzyć prędkości.');
  return out.sort((a, b) => a.t - b.t);
}
export function toGPX(pts, name) {
  const esc = s => String(s).replace(/[<>&"]/g, c => `&#${c.charCodeAt(0)};`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="SkiRival" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(name)}</name><trkseg>\n` +
    pts.map(p => `<trkpt lat="${p.lat}" lon="${p.lon}">${p.alt != null ? `<ele>${p.alt.toFixed(1)}</ele>` : ''}<time>${new Date(p.t).toISOString()}</time>${p.spd != null ? `<extensions><speed>${p.spd.toFixed(2)}</speed></extensions>` : ''}</trkpt>`).join('\n') + '\n</trkseg></trk></gpx>';
}
