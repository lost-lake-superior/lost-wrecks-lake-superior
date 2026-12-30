// Builds src/data/chart.json: the shoreline, Highway 17 and lake depths behind every map on the site.
// Shoreline and road: OpenStreetMap (ODbL, credit required). Depths: NOAA Great Lakes bathymetry, metres.
// Downloads are kept in data-raw/ (not committed). Delete that folder to fetch fresh copies.
import fs from 'node:fs';
import { contours } from 'd3-contour';

const BOX = '46.68,-85.00,47.12,-84.33';
const overpass = async (q) => (await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: new URLSearchParams({ data: q }), headers: { 'User-Agent': 'shoreline-build/1.0' } })).text();
const cached = async (name, get) => { const f = `data-raw/${name}`; fs.mkdirSync('data-raw', { recursive: true }); if (!fs.existsSync(f)) fs.writeFileSync(f, await get()); return fs.readFileSync(f); };

const [coastRaw, roadRaw, dem] = await Promise.all([
  cached('coast.json', () => overpass(`[out:json][timeout:50];rel[natural=water][name="Lake Superior"];way(r)(${BOX});out geom;`)),
  cached('hwy.json', () => overpass(`[out:json][timeout:50];way[ref="17"][highway](${BOX});out geom;`)),
  cached('dem.bin', async () => Buffer.from(await (await fetch('https://gis.ngdc.noaa.gov/arcgis/rest/services/DEM_mosaics/DEM_all/ImageServer/exportImage?' + new URLSearchParams({ bbox: '-85.10,46.60,-84.30,47.12', bboxSR: '4326', imageSR: '4326', size: '480,456', format: 'bsq', pixelType: 'F32', mosaicRule: '{"mosaicMethod":"esriMosaicLockRaster","lockRasterIds":[204]}', f: 'image' }))).arrayBuffer())),
]);

// Flat map in kilometres, true to scale on this short stretch of coast. src/lib/chart.ts uses the same numbers.
const O = { lat: 47.07, lon: -84.98, k: 111.2, c: Math.cos((46.9 * Math.PI) / 180) };
const P = (lat, lon) => [(lon - O.lon) * O.k * O.c, (O.lat - lat) * O.k];
const same = (a, b) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

function join(lines) {
  const L = [...lines];
  const step = () => {
    for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) {
      const a = L[i], b = L[j];
      if (i === j || same(a[0], a.at(-1))) continue;
      const next = same(a.at(-1), b[0]) ? a.concat(b.slice(1))
        : same(a.at(-1), b.at(-1)) ? a.concat([...b].reverse().slice(1))
        : same(a[0], b[0]) ? [...a].reverse().concat(b.slice(1)) : null;
      if (next) { L[i] = next; L.splice(j, 1); return true; }
    }
    return false;
  };
  while (step());
  return L;
}
function simplify(p, t) {
  if (p.length < 3) return p;
  const a = p[0], b = p.at(-1), dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy);
  let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = n > 1e-9 ? Math.abs(dy * (p[i][0] - a[0]) - dx * (p[i][1] - a[1])) / n : Math.hypot(p[i][0] - a[0], p[i][1] - a[1]);
    if (d > m) { m = d; k = i; }
  }
  return m <= t ? [a, b] : simplify(p.slice(0, k + 1), t).slice(0, -1).concat(simplify(p.slice(k), t));
}
const round = (l) => l.map((p) => p.map((v) => +v.toFixed(2)));
const lines = (raw) => join(JSON.parse(raw).elements.map((w) => w.geometry.map((g) => P(g.lat, g.lon))));

const coast = lines(coastRaw);
const main = coast.reduce((a, b) => (b.length > a.length ? b : a));
const shore = simplify(main.filter((p) => p[1] > -6 && p[1] < 46), 0.035);
const land = [
  [...shore, [70, shore.at(-1)[1]], [70, shore[0][1]]],
  ...coast.filter((l) => l !== main && same(l[0], l.at(-1)) && l.some((p) => p[0] > 4 && p[1] < 48)).map((l) => simplify(l, 0.035)).filter((l) => l.length > 3),
];
const road = lines(roadRaw).map((l) => simplify(l, 0.03));

const W = 480, H = 456;
const grid = new Float32Array(dem.buffer.slice(dem.byteOffset, dem.byteOffset + W * H * 4));
const depth = Float64Array.from(grid, (v) => -v);
const contour = (t) => contours().size([W, H]).thresholds([t])(depth)[0].coordinates.flat()
  .map((r) => r.map(([x, y]) => P(47.12 - (y / H) * 0.52, -85.1 + (x / W) * 0.8))).filter((r) => r.length > 14).map((r) => simplify(r, 0.05));
const depthAt = (x, y) => { const lat = O.lat - y / O.k, lon = x / (O.k * O.c) + O.lon; return depth[Math.floor(((47.12 - lat) / 0.52) * H) * W + Math.floor(((lon + 85.1) / 0.8) * W)]; };
const soundings = [];
for (let y = -1, r = 0; y < 44; y += 1.55, r++) for (let x = 2 + (r % 2) * 0.9; x < 48; x += 1.8) { const d = depthAt(x, y); if (d >= 3) soundings.push([+x.toFixed(2), +y.toFixed(2), Math.round(d)]); }

const out = { origin: O, land: land.map(round), road: road.map(round), deep: contour(20).map(round), contours: [...contour(50), ...contour(100)].map(round), soundings };
fs.writeFileSync('src/data/chart.json', JSON.stringify(out));
console.log(`chart.json ${(fs.statSync('src/data/chart.json').size / 1024).toFixed(0)} KB: ${land.length} land shapes, ${soundings.length} soundings`);
