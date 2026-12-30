import chart from '../data/chart.json';
type Pt = [number, number];
const { origin: O } = chart;

/** Latitude and longitude to kilometres on our flat map. */
export const toKm = (lat: number, lon: number): Pt => [(lon - O.lon) * O.k * O.c, (O.lat - lat) * O.k];

/** False for places beyond the edge of the shoreline we have. */
export const onChart = (lat: number, lon: number) => { const [x, y] = toKm(lat, lon); return x > 3 && x < 45 && y > -3 && y < 42; };

export interface Crop { cx: number; cy: number; w: number; h: number; scale: number } // centre in km, size in px, px per km

const clipSide = (pts: Pt[], inside: (p: Pt) => boolean, cut: (a: Pt, b: Pt) => Pt) => {
  const out: Pt[] = [];
  pts.forEach((p, i) => {
    const prev = pts[(i + pts.length - 1) % pts.length];
    if (inside(p)) { if (!inside(prev)) out.push(cut(prev, p)); out.push(p); } else if (inside(prev)) out.push(cut(prev, p));
  });
  return out;
};
const atX = (x: number) => (a: Pt, b: Pt): Pt => [x, a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])];
const atY = (y: number) => (a: Pt, b: Pt): Pt => [a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y];

/** Cuts the big map down to one window, so a page only carries the shoreline it shows. */
export function crop({ cx, cy, w, h, scale }: Crop) {
  const M = 8;
  const px = ([x, y]: number[]): Pt => [(x - cx) * scale + w / 2, (y - cy) * scale + h / 2];
  const poly = (rings: number[][][]) => rings.map((ring) => {
    let r = ring.map(px);
    r = clipSide(r, (p) => p[0] >= -M, atX(-M)); r = clipSide(r, (p) => p[0] <= w + M, atX(w + M));
    r = clipSide(r, (p) => p[1] >= -M, atY(-M)); r = clipSide(r, (p) => p[1] <= h + M, atY(h + M));
    return r.length > 2 ? d(r) + 'Z' : '';
  }).join('');
  const near = (p: Pt) => p[0] > -M * 6 && p[0] < w + M * 6 && p[1] > -M * 6 && p[1] < h + M * 6;
  const line = (ls: number[][][]) => ls.map((l) => {
    const p = l.map(px); let out = '', open = false;
    for (let i = 0; i < p.length - 1; i++) {
      const hit = near(p[i]) || near(p[i + 1]);
      if (hit) { out += (open ? '' : 'M' + pt(p[i])) + 'L' + pt(p[i + 1]); }
      open = hit;
    }
    return out;
  }).join('');
  return {
    land: poly(chart.land), deep: poly(chart.deep), road: line(chart.road), contours: line(chart.contours),
    soundings: chart.soundings.map(([x, y, m]) => { const [a, b] = px([x, y]); return { x: Math.round(a), y: Math.round(b), m }; }).filter((s) => s.x > 12 && s.x < w - 12 && s.y > 14 && s.y < h - 6),
    place: (lat: number, lon: number) => px(toKm(lat, lon)),
  };
}
const n = (v: number) => String(Math.round(v * 10) / 10);
const pt = (p: Pt) => `${n(p[0])} ${n(p[1])}`;
const d = (r: Pt[]) => 'M' + r.map(pt).join('L');

/** How wide the soft patch is, in kilometres. "exact" gets a small mark instead. */
export const patchKm = { exact: 0, approximate: 1.3, area: 1.8 } as const;

/** The whole coast, for the home page. Same drawing as crop(), not cut down. */
export function whole(scale: number) {
  const line = (r: number[][]) => 'M' + r.map(([x, y]) => pt([x * scale, y * scale])).join('L');
  return {
    land: chart.land.map((r) => line(r) + 'Z').join(''), deep: chart.deep.map((r) => line(r) + 'Z').join(''),
    contours: chart.contours.map(line).join(''), road: chart.road.map(line).join(''),
    soundings: chart.soundings.map(([x, y, m]) => ({ x: Math.round(x * scale), y: Math.round(y * scale), m })),
  };
}
