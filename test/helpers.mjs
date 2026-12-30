import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
export const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)])) : []);
/** Markdown to bare words: link text only, straight quotes, single spaces. */
export const plain = (s) => s.replace(/\[([^\]]+)\]\([^)\s]+\)/g, '$1').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const entities = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };
/** What a reader sees in the HTML with every script removed. */
export const visibleText = (html) => plain(html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<\/(p|li|h\d|dd|dt|div)>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => entities[n] ?? m));
export const pngSize = (f) => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
/** Every story file, published and not. The upcoming folder only exists on the owner's computer. */
export const allStories = () => ['stories', 'upcoming'].flatMap((folder) => walk(`src/content/${folder}`).filter((f) => f.endsWith('.md')).map((f) => {
  const [, front, body] = fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  return { slug: path.basename(f, '.md'), folder, file: f, ...YAML.parse(front), body: body.trim() };
}));
