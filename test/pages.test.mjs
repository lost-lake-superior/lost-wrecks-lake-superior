// Link previews, structured data, kit pages and social images, checked in the full preview build.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import YAML from 'yaml';
import { pngSize, visibleText, plain, walk } from './helpers.mjs';

const out = 'dist-preview';
const skip = fs.existsSync(out) ? false : 'run npm run build:preview first';
const stories = fs.readdirSync('src/content/stories').filter((f) => f.endsWith('.md')).map((f) => ({ slug: f.replace(/\.md$/, ''), ...YAML.parse(fs.readFileSync(`src/content/stories/${f}`, 'utf8').split(/^---$/m)[1]) }));
const meta = (html, name) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];

for (const s of stories) {
  test(`${s.slug}: link preview tags and Article data`, { skip }, () => {
    const html = fs.readFileSync(`${out}/stories/${s.slug}/index.html`, 'utf8');
    for (const t of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:image:width', 'twitter:card', 'description', 'article:published_time']) assert.ok(meta(html, t), `missing ${t}`);
    assert.equal(meta(html, 'og:type'), 'article');
    assert.match(meta(html, 'og:image'), /^https:\/\//);
    assert.ok(fs.existsSync(out + new URL(meta(html, 'og:image')).pathname), 'preview image exists');
    assert.equal(html.match(/<link rel="canonical" href="([^"]+)"/)[1], meta(html, 'og:url'));
    const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(ld['@type'], 'Article'); assert.equal(ld.datePublished, String(s.publish).slice(0, 10)); assert.equal(ld.headline, s.title);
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
