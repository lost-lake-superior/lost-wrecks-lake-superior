// Screenshots at phone and desktop widths, light and dark, into reports/. Fails if a page scrolls sideways or the home map stops moving.
//   node scripts/screens.mjs [dist-preview] [stories/some-slug/ ...]     (no first slash on pages; none means home)
import fs from 'node:fs';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';
const [dir = 'dist-preview', ...args] = process.argv.slice(2);
const pages = args.length ? args : [''];
fs.mkdirSync('reports', { recursive: true });
const { base, close } = await serve(dir);
const browser = await chromium.launch({ channel: 'chrome' });
let bad = 0;
const jobs = pages.flatMap((p) => [375, 1280].flatMap((w) => ['light', 'dark'].map((c) => [p, w, c])));
const shoot = async ([p, width, colorScheme]) => {
  const page = await browser.newPage({ viewport: { width, height: 812 }, colorScheme });
  await page.goto(`${base}/${p}`, { waitUntil: 'networkidle' });
  const name = `${p.replace(/\W+/g, '-').replace(/^-|-$/g, '') || 'home'}-${width}-${colorScheme}`;
  const wide = await page.evaluate(() => { document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')); return document.documentElement.scrollWidth; });
  if (wide > width) bad++;
  if (!p) {
    // The shoreline moves, so take it in stages, then once more with motion turned off.
    const { top, run } = await page.evaluate(() => { const v = document.querySelector('.voyage'); return { top: v.offsetTop, run: v.offsetHeight - document.querySelector('.view').offsetHeight }; });
    const spots = new Set();
    for (const [i, y] of [0, top + run * 0.25, top + run * 0.55, top + run * 0.8, top + run, top + run + 760].entries()) { await page.evaluate((v) => scrollTo(0, v), y); await page.waitForTimeout(120); spots.add(await page.evaluate(() => getComputedStyle(document.querySelector('.map')).transform)); await page.screenshot({ path: `reports/${name}-${i + 1}.png` }); }
    if (spots.size < 4) { bad++; console.log('THE MAP IS NOT MOVING', name); }
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme }); await page.evaluate(() => scrollTo(0, 0));
  }
  await page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {}))));
  await page.screenshot({ path: `reports/${name}${p ? '' : '-still'}.png`, fullPage: true });
  await page.close();
  console.log(wide > width ? 'SIDEWAYS SCROLL' : 'ok', name);
};
while (jobs.length) await Promise.all(jobs.splice(0, 6).map(shoot));
await browser.close(); close(); process.exit(bad ? 1 : 0);
