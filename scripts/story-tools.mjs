// The three things you do to a story. Run through npm:
//   npm run new-story -- "Road trip" "Some Place"                 a series, then a working name
//   npm run new-story -- "Shore story" "Some Ship" 1926 --ship    add the year if there is one, and --ship for a ship
//       makes src/content/upcoming/some-ship-1926.md with every field in place
//   npm run ready -- some-ship-1926           marks it ready, or lists what is missing. Also takes a story off hold.
//   npm run publish-story -- some-ship-1926   moves it into the public folder with today's date
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';
import { site } from '../src/site.mjs';
import { SERIES } from '../src/series.mjs';

const UP = 'src/content/upcoming', LIVE = 'src/content/stories';
const front = (raw) => YAML.parse(raw.replace(/\r\n/g, '\n').split(/^---$/m)[1]);
const flat = (s) => s.replace(/\s+/g, ' ').trim();

/** Everything that stops a story being marked ready. An empty list means it can go. */
export function problems(raw) {
  const out = [], s = front(raw), body = flat(raw.replace(/\r\n/g, '\n').split(/^---$/m).slice(2).join('---'));
  const how = Array.isArray(s.howWeKnow) ? s.howWeKnow : [];
  if (!SERIES.includes(s.series)) out.push(`Its series has to be one of: ${SERIES.join(', ')}.`);
  const urls = new Set(how.flatMap((h) => [...String(h?.text).matchAll(/\]\((https?:\/\/[^\s)]+)\)/g)].map((m) => m[1])));
  if (urls.size < 2) out.push(`It needs at least two sources with links under howWeKnow. It has ${urls.size}.`);
  if (!how.some((h) => /^where sources disagree/i.test(h?.label ?? '') && h.text?.trim() && !/TODO/.test(h.text))) out.push('It needs a "Where sources disagree" note under howWeKnow. If they all agree, say that.');
  const todo = raw.split(/\r?\n/).flatMap((l, i) => (/TODO/.test(l) ? [i + 1] : []));
  if (todo.length) out.push(`Still marked TODO on line${todo.length > 1 ? 's' : ''} ${todo.join(', ')}.`);
  if (body.split(' ').length < 100) out.push('The story itself is missing or very short. Only full stories get a page. Short social posts stay off the site.');
  for (const line of s.carousel ?? []) if (!/TODO/.test(line) && !body.includes(flat(line))) out.push(`This Instagram slide isn't word for word from the story: "${line}"`);
  return out;
}

const template = (series, name, year, isShip) => `---
title: "TODO"
series: ${series}
${isShip ? `ship: ${JSON.stringify(name)}\ntype: "TODO, like: Wooden schooner"\n` : ''}${year ? `date: ${year}-01-01 # TODO: the real date, or delete this line if the story isn't about one day\n` : ''}place: "TODO"
map:
  lat: null # TODO: from an official place-name database, or leave null and delete this note
  lon: null
  precision: area # exact, approximate or area
  note: "TODO: how sure we are of the spot"
${isShip ? 'aboard: null # a number, null if nobody recorded it, or delete the line if it doesn\'t apply\nlost: null\n' : ''}summary: "TODO: one or two sentences, under 160 characters"
status: draft
publish: ${new Intl.DateTimeFormat('en-CA', { timeZone: site.timeZone }).format(new Date())} # set again when you publish
motelLine: true # false for a grave site
facebook: |-
  TODO

  Full story: [LINK]
instagram: |-
  TODO

  Full story at the link in our bio.
tiktok: "TODO"
reel:
  seconds: 45
  shots:
    - time: "0:00"
      shot: "TODO"
      say: "TODO"
      screen: "TODO"
howWeKnow:
  - label: "TODO: what this source tells us"
    text: "TODO: [Name of source](https://example.com/)"
  - label: "Where sources disagree"
    text: "TODO"
carousel: # three to five passages, word for word from the story below
  - "TODO 1"
  - "TODO 2"
  - "TODO 3"
---

TODO: the story.
`;

const stop = (msg) => { console.error(msg); process.exit(1); };
const need = (slug) => { const f = `${UP}/${slug}.md`; if (!fs.existsSync(f)) stop(`There is no ${f}`); return f; };
const refuse = (slug, list) => stop(`${slug} isn't ready:\n${list.map((x) => `  - ${x}`).join('\n')}`);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), isShip = args.includes('--ship');
  const [cmd, a, b, c] = args.filter((x) => x !== '--ship');
  if (cmd === 'new') {
    const series = SERIES.find((x) => x.toLowerCase() === a?.toLowerCase());
    if (!series || !b || (c && !/^\d{4}$/.test(c))) stop(`Usage: npm run new-story -- "Series" "Working name" [year] [--ship]\nSeries: ${SERIES.join(', ')}`);
    const slug = `${b.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}${c ? `-${c}` : ''}`;
    if (fs.existsSync(`${UP}/${slug}.md`) || fs.existsSync(`${LIVE}/${slug}.md`)) stop(`${slug} already exists.`);
    fs.mkdirSync(UP, { recursive: true });
    fs.writeFileSync(`${UP}/${slug}.md`, template(series, b, c, isShip));
    console.log(`Made ${UP}/${slug}.md. Fill in every TODO, then: npm run ready -- ${slug}`);
  } else if (cmd === 'ready') {
    const f = need(a), raw = fs.readFileSync(f, 'utf8'), list = problems(raw);
    if (list.length) refuse(a, list);
    fs.writeFileSync(f, raw.replace(/^status: .*$/m, 'status: ready').replace(/^hold_reason: .*\r?\n/m, ''));
    console.log(`${a} is ready. It stays private until: npm run publish-story -- ${a}`);
  } else if (cmd === 'publish') {
    const f = need(a), raw = fs.readFileSync(f, 'utf8'), status = front(raw).status, list = problems(raw);
    if (status !== 'ready') stop(`${a} is marked "${status}", so it can't be published. When it's settled: npm run ready -- ${a}`);
    if (list.length) refuse(a, list);
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: site.timeZone }).format(new Date());
    fs.writeFileSync(`${LIVE}/${a}.md`, raw.replace(/^publish: .*$/m, `publish: "${today}"`), { flag: 'wx' });
    fs.unlinkSync(f);
    console.log(`Moved to ${LIVE}/${a}.md, dated ${today}. It goes live when you commit and push.`);
  } else stop('Use npm run new-story, npm run ready or npm run publish-story.');
}
