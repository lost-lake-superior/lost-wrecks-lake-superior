// Splits wreck-stories.md (private, never committed) into one file per story, in src/content/upcoming/.
//   node scripts/split-stories.mjs <slug> <publish date>
// It leaves out "Private notes" and won't overwrite a story file that already exists.
import fs from 'node:fs';
import YAML from 'yaml';
import { readSource } from './source.mjs';

const [slug, publish] = process.argv.slice(2);
if (!slug || !/^\d{4}-\d\d-\d\d$/.test(publish ?? '')) { console.error('Usage: node scripts/split-stories.mjs <slug> <YYYY-MM-DD>'); process.exit(1); }
const s = readSource().find((x) => x.meta.slug === slug);
if (!s) { console.error(`No story called ${slug} in wreck-stories.md`); process.exit(1); }
const out = `src/content/upcoming/${slug}.md`;
if (fs.existsSync(out)) { console.error(`${out} already exists. Edit it there.`); process.exit(1); }
const { slug: _, ...meta } = s.meta;
const front = { series: 'Shore story', ...meta, publish, facebook: s.facebook, instagram: s.instagram, tiktok: s.tiktok, reel: s.reel, howWeKnow: s.howWeKnow, carousel: [] };
fs.writeFileSync(out, `---\n${YAML.stringify(front, { lineWidth: 0, version: '1.1' })}---\n\n${s.story}\n`);
console.log(`Wrote ${out}. Now choose 3 to 5 carousel passages from the story.`);
