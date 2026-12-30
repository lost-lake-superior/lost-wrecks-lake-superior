// Opens every outside link in a build and lists the ones that don't answer. Some sites refuse robots: check those by hand.
//   npm run links            (dist-preview)      npm run links -- dist
import fs from 'node:fs';
import { walk } from '../test/helpers.mjs';
import { site } from '../src/site.mjs';
const dir = process.argv[2] ?? 'dist-preview', found = new Map();
for (const f of walk(dir).filter((f) => f.endsWith('.html'))) for (const [, u] of fs.readFileSync(f, 'utf8').matchAll(/<a [^>]*href="(https?:\/\/[^"]+)"/g)) { const url = u.replace(/&amp;|&#38;/g, '&'); if (!url.startsWith(site.url)) found.set(url.replace(/\?utm_.*/, ''), f); }
const check = async (u) => { try { return (await fetch(u, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'Mozilla/5.0 (link check)' } })).status; } catch (e) { return e.cause?.code ?? e.name; } };
const rows = await Promise.all([...found.keys()].map(async (u) => [await check(u), u]));
const bad = rows.filter(([s]) => s !== 200);
console.log(`${rows.length - bad.length} of ${rows.length} outside links open.`); for (const [s, u] of bad) console.log(`  ${s === 403 || s === 429 ? 'refused, check by hand' : 'BROKEN'} (${s}) ${u}`);
