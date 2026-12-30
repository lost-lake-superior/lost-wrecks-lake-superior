import fs from 'node:fs';
import path from 'node:path';
export const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
/** Markdown to bare words: link text only, straight quotes, single spaces. */
export const plain = (s) => s.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
/** What a reader sees in the HTML with every script removed. */
export const visibleText = (html) => plain(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<\/(p|li|h\d|dd|dt|div)>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => entities[n] ?? m));
export const pngSize = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
