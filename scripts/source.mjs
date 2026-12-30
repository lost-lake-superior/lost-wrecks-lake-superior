// Reads wreck-stories.md into plain objects. Used by the splitter and the tests.
import fs from 'node:fs';
import YAML from 'yaml';

export const SOURCE = 'wreck-stories.md';
export const hasSource = () => fs.existsSync(SOURCE);

const sections = (text) => {
  const out = {};
  for (const block of text.split(/^### /m).slice(1)) {
    const nl = block.indexOf('\n');
    out[block.slice(0, nl).trim()] = block.slice(nl + 1).replace(/\n---\s*$/, '').trim();
  }
  return out;
};

const reel = (heading, text) => {
  const shots = text.split('\n').filter((l) => /^\| \d/.test(l)).map((l) => {
    const [time, shot, say, screen] = l.replace(/^\| | \|$/g, '').split(' | ');
    return { time, shot, say, screen };
  });
  const note = text.split('\n').filter((l) => l.trim() && !l.startsWith('|')).join('\n').replace(/^\*\*Filming note:\*\* /, '');
  return { seconds: Number(heading.match(/(\d+) seconds/)[1]), ...(note && { note }), shots };
};

export function readSource() {
  const md = fs.readFileSync(SOURCE, 'utf8').replace(/\r\n/g, '\n');
  return md.split(/^## (?=Story \d)/m).slice(1).map((chunk) => {
    const text = chunk.split(/^## /m)[0];
    const s = sections(text);
    const reelHeading = Object.keys(s).find((k) => k.startsWith('Reel script'));
    return {
      meta: YAML.parse(text.match(/```yaml\n([\s\S]*?)```/)[1]),
      story: s['Web story'],
      facebook: s['Facebook post'],
      instagram: s['Instagram caption'],
      tiktok: s['TikTok caption'],
      reel: reel(reelHeading, s[reelHeading]),
      howWeKnow: s['How we know'].split('\n').filter((l) => l.startsWith('- ')).map((l) => {
        const [, label, body] = l.match(/^- \*\*(.+?):\*\*\s*(.*)$/);
        return { label, text: body };
      }),
      privateNotes: s['Private notes'] ?? null,
    };
  });
}
