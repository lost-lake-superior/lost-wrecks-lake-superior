// Every story must match wreck-stories.md word for word.
// The source is private and stays on this computer, so elsewhere these tests are skipped, not passed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import YAML from 'yaml';
import { readSource, hasSource } from '../scripts/source.mjs';
import { visibleText, plain } from './helpers.mjs';

const dir = 'src/content/stories';
const skip = hasSource() ? false : 'wreck-stories.md is not on this computer';
const source = skip ? [] : readSource();
const load = (slug) => { const [, y, body] = fs.readFileSync(`${dir}/${slug}.md`, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/); return { meta: YAML.parse(y), body: body.trim() }; };

for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.md'))) {
  const slug = file.replace(/\.md$/, ''), src = source.find((s) => s.meta.slug === slug), { meta, body } = load(slug);
  // Stories added later with the new-story skill aren't in the original source file.
  const why = skip || (src ? false : 'not one of the original stories');

  test(`${slug}: every field matches the source exactly`, { skip: why }, () => {
    assert.equal(body, src.story);
    for (const k of ['facebook', 'instagram', 'tiktok', 'reel', 'howWeKnow']) assert.deepEqual(meta[k], src[k], k);
    for (const [k, v] of Object.entries(src.meta)) if (!['slug', 'status', 'hold_reason', 'map'].includes(k)) assert.deepEqual(meta[k], v, k);
  });
  test(`${slug}: Instagram slides use the story's own words`, () => { for (const line of meta.carousel) assert.ok(body.replace(/\s+/g, ' ').includes(line), line); });
  for (const out of ['dist-preview', 'dist']) {
    const page = `${out}/stories/${slug}/index.html`;
    test(`${slug}: ${out} page carries the full story, no JavaScript needed`, { skip: why || (fs.existsSync(page) ? false : 'not in this build') }, () => {
      const seen = visibleText(fs.readFileSync(page, 'utf8'));
      assert.ok(seen.includes(plain(src.story)), 'story text');
      for (const h of src.howWeKnow) assert.ok(seen.includes(plain(`${h.label}: ${h.text}`)), h.label);
    });
  }
}
