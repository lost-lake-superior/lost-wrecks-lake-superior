// Nothing from a "Private notes" section, and nothing on hold, may reach the repo or the public build.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { readSource, hasSource } from '../scripts/source.mjs';
import { walk, plain, allStories } from './helpers.mjs';

const isText = (f) => /\.(md|mjs|js|ts|astro|json|jsonc|html|xml|txt|css|yml|svg)$/.test(f);
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 1e8 });
const tracked = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n').filter(Boolean);
const norm = (s) => plain(s.replace(/\*\*/g, '')).toLowerCase();

test('the source file is not in the repo, now or in its history', () => {
  assert.ok(!tracked.includes('wreck-stories.md'));
  assert.equal(git('log', '--all', '--oneline', '--', 'wreck-stories.md').trim(), '');
});

test('no private note appears in the repo or either build', { skip: hasSource() ? false : 'wreck-stories.md is not on this computer' }, () => {
  // Each sentence of each note, long enough to be unmistakable.
  const notes = readSource().flatMap((s) => (s.privateNotes ?? '').split('\n')).flatMap((l) => norm(l.replace(/^- /, '')).split(/(?<=\.)\s+/)).filter((x) => x.split(' ').length >= 5);
  assert.ok(notes.length >= 8, `expected to find the notes to check, found ${notes.length}`);
  for (const f of [...tracked, ...walk('dist'), ...walk('dist-preview')].filter(isText).filter((f) => fs.existsSync(f))) {
    const text = norm(fs.readFileSync(f, 'utf8'));
    for (const n of notes) assert.ok(!text.includes(n), `${f} contains a private note`);
  }
});

const stories = allStories();
/** What an unpublished story would be recognised by: its ship, or its title. */
const name = (s) => (s.ship ? s.ship.split(',')[0] : s.title).replace(/[.*+?^${}()|[\]\\]/g, '.');
test('held, draft and unpublished stories are missing from the public build', { skip: fs.existsSync('dist') ? false : 'run npm run build first' }, () => {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto' }).format(new Date());
  const files = walk('dist').map((f) => f.replace(/\\/g, '/'));
  for (const s of stories) {
    if (s.folder === 'upcoming' || s.status !== 'ready') {
      assert.deepEqual(files.filter((f) => f.includes(s.slug)), [], `${s.slug} has files in the build`);
      for (const f of files.filter(isText)) assert.ok(!fs.readFileSync(f, 'utf8').match(new RegExp([s.slug, name(s)].filter((w) => w !== 'TODO').join('|'), 'i')), `${f} mentions ${s.slug}`);
    } else if (String(s.publish).slice(0, 10) > today) {
      assert.ok(!files.some((f) => f.includes(`stories/${s.slug}`)), `${s.slug} is live before its date`);
      for (const f of files.filter((f) => /(sitemap|rss).*\.xml$/.test(f))) assert.ok(!fs.readFileSync(f, 'utf8').includes(s.slug), `${f} lists ${s.slug} early`);
    }
  }
});

test('unpublished stories are not in the public repo, now or in its history, not even by name', () => {
  assert.deepEqual(tracked.filter((f) => f.includes('content/upcoming')), []);
  assert.equal(git('log', '--all', '--oneline', '--', 'src/content/upcoming').trim(), '');
  const published = stories.filter((s) => s.folder === 'stories').map((s) => s.file.replace(/\\/g, '/'));
  for (const s of stories.filter((s) => s.folder === 'upcoming')) for (const f of tracked.filter(isText).filter((f) => fs.existsSync(f) && !published.includes(f)))
    for (const word of [s.slug, name(s)].filter((w) => w !== 'TODO')) assert.ok(!fs.readFileSync(f, 'utf8').toLowerCase().includes(word.toLowerCase()), `${f} names ${s.slug}`);
});
