// Screenshots at phone and desktop widths, light and dark, into reports/. Also checks for sideways scrolling.
//   node scripts/screens.mjs [folder] [stories/some-slug/ ...]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright-core';
const [dir = 'dist-preview', ...args] = process.argv.slice(2);
const paths = (args.length ? args : ['']).map((p) => '/' + p.replace(/^\/+/, '')); // give paths without the first slash
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml' };
const server = http.createServer((q, r) => { let f = path.join(dir, decodeURI(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': types[path.extname(f)] ?? 'application/octet-stream' }); r.end(b); }); });
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: 'chrome' });
let bad = 0;
const jobs = paths.flatMap((p) => [375, 1280].flatMap((w) => ['light', 'dark'].map((c) => [p, w, c])));
await Promise.all(jobs.map(async ([p, width, colorScheme]) => {
  const page = await browser.newPage({ viewport: { width, height: 812 }, colorScheme });
  await page.goto(base + p, { waitUntil: 'networkidle' });
  const wide = await page.evaluate(() => { document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); return document.documentElement.scrollWidth; });
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  const name = `${p.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home'}-${width}-${colorScheme}.png`;
  await page.screenshot({ path: `reports/${name}`, fullPage: true });
  if (wide > width) bad++;
  console.log(wide > width ? 'SIDEWAYS SCROLL' : 'ok', name);
}));
await browser.close(); server.close(); process.exit(bad ? 1 : 0);
