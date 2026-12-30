// Link previews, structured data, kit pages and social images, checked in the full preview build.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pngSize, visibleText, plain, walk, allStories } from './helpers.mjs';
import { basePath, site } from '../src/site.mjs';
import { SERIES, seriesSlug } from '../src/series.mjs';

const out = 'dist-preview';
const skip = fs.existsSync(out) ? false : 'run npm run build:preview first';
const stories = allStories().filter((s) => s.status !== 'draft');
const meta = (html, name) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];

for (const s of stories) {
  test(`${s.slug}: link preview tags and Article data`, { skip }, () => {
    const html = fs.readFileSync(`${out}/stories/${s.slug}/index.html`, 'utf8');
    for (const t of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:image:width', 'twitter:card', 'description', 'article:published_time']) assert.ok(meta(html, t), `missing ${t}`);
    assert.equal(meta(html, 'og:type'), 'article');
    assert.match(meta(html, 'og:image'), /^https:\/\//);
    assert.ok(fs.existsSync(out + new URL(meta(html, 'og:image')).pathname.slice(basePath.length)), 'preview image exists');
    assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)[1], meta(html, 'og:url'));
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(ld['@type'], 'Article'); assert.equal(ld.datePublished, String(s.publish).slice(0, 10)); assert.equal(ld.headline, s.title);
    assert.equal(ld.articleSection, s.series);
    assert.ok(html.includes(`href="${basePath}/series/${seriesSlug(s.series)}/"`), 'link to its series');
    // Ship rows only show when the story has them, and never as "undefined".
    const rows = [...html.matchAll(/<dt[^>]*>([^<]+)/g)].map((m) => m[1]);
    for (const [row, field] of [['Ship', 'ship'], ['Date', 'date'], ['Aboard', 'aboard'], ['Lost', 'lost']]) assert.equal(rows.includes(row), s[field] !== undefined, `${row} row`);
    assert.ok(!/undefined|Invalid Date/.test(visibleText(html)));
    assert.equal(html.includes('visit-sawpit-bay.com'), s.motelLine !== false, 'motel line');
  });
  test(`${s.slug}: kit page has every caption and stays out of search`, { skip }, () => {
    const html = fs.readFileSync(`${out}/kit/${s.slug}/index.html`, 'utf8'), seen = visibleText(html);
    assert.equal(meta(html, 'robots'), 'noindex'); assert.ok(!seen.includes('[LINK]'));
    for (const t of [s.facebook.replace(/\[LINK\][\s\S]*/, ''), s.instagram, s.tiktok, ...s.reel.shots.flatMap((x) => [x.say, x.shot, x.screen])]) assert.ok(seen.includes(plain(t)), t.slice(0, 60));
    assert.ok(seen.includes(`/stories/${s.slug}/?utm_source=facebook`));
    for (const f of walk(out).filter((f) => /sitemap.*\.xml$/.test(f))) assert.ok(!fs.readFileSync(f, 'utf8').includes('/kit/'));
  });
  test(`${s.slug}: all image sizes exist`, { skip }, () => {
    const at = (n) => pngSize(`${out}/social/${s.slug}/${n}.png`);
    assert.deepEqual(at('preview'), [1200, 630]); assert.deepEqual(at('reel-cover'), [1080, 1920]);
    for (let i = 1; i <= s.carousel.length + 2; i++) assert.deepEqual(at(`carousel-${i}`), [1080, 1350]);
  });
}

test('no page links to an address outside the site folder by mistake', { skip }, () => {
  for (const f of walk(out).filter((f) => f.endsWith('.html'))) for (const [, u] of fs.readFileSync(f, 'utf8').matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
    assert.ok(u.startsWith(basePath + '/'), `${f}: ${u}`);
    const at = out + u.slice(basePath.length).split(/[?#]/)[0];
    assert.ok(fs.existsSync(at.endsWith('/') ? at + 'index.html' : at), `${f} links to ${u}, which doesn't exist`);
  }
});
test('every page has its own title and description', { skip }, () => {
  const drafts = allStories().filter((s) => s.status === 'draft').map((s) => `/${s.slug}/`);
  const pages = walk(out).filter((f) => f.endsWith('.html') && !drafts.some((d) => f.replace(/\\/g, '/').includes(d))).map((f) => fs.readFileSync(f, 'utf8'));
  for (const get of [(h) => h.match(/<title>([^<]*)/)[1], (h) => meta(h, 'description')]) { const all = pages.map(get); assert.equal(new Set(all).size, all.length, all.join(' | ')); }
});
test('each series page lists its own stories and no others, and empty series have no page', { skip }, () => {
  for (const name of SERIES) {
    const f = `${out}/series/${seriesSlug(name)}/index.html`, mine = allStories().filter((s) => s.series === name);
    assert.equal(fs.existsSync(f), mine.length > 0, name);
    if (mine.length) assert.deepEqual([...new Set([...fs.readFileSync(f, 'utf8').matchAll(/\/stories\/([^/"]+)\//g)].map((m) => m[1]))].sort(), mine.map((s) => s.slug).sort());
  }
});
