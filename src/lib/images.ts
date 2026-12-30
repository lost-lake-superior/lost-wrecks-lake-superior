import fs from 'node:fs';
import satori from 'satori';
import sharp from 'sharp';
import { site } from '../site.mjs';
import { crop, onChart, toKm, patchKm } from './chart';
import { smart } from './text';
import { byline, storyUrl, type Story } from './stories';

const font = (f: string) => fs.readFileSync(`src/fonts/${f}.ttf`);
const fonts = [
  { name: 'Head', data: font('head-700'), weight: 700 as const, style: 'normal' as const },
  { name: 'Body', data: font('body-400'), weight: 400 as const, style: 'normal' as const },
  { name: 'Body', data: font('body-600'), weight: 600 as const, style: 'normal' as const },
];
const C = { page: '#fbfcfa', shoal: '#c9e1ec', land: '#f2e2b6', ink: '#1c2833', soft: '#4b5a66', line: '#8fa3b0', warn: '#a1125c' };

type Style = Record<string, string | number>;
interface Box { x: number; y: number; w: number; h: number }
/** One run of text in a box. Sizes are tried from max down to min; if none fits, the build stops. */
interface Run { text: string; box: Box; font: 'Head' | 'Body'; weight?: number; color?: string; max: number; min: number; leading?: number; valign?: 'top' | 'middle' | 'bottom'; tail?: { text: string; color: string } }

const el = (style: Style, children: unknown) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } }) as never;
const viewBox = (svg: string) => svg.match(/<svg[^>]*?width="([\d.]+)" height="([\d.]+)"/)!.slice(1).map(Number);

async function layout(run: Run) {
  const lead = run.leading ?? 1.05;
  // Pieces that must never break across lines: every word, and a title's "(correction)" as a whole.
  const pieces = [...run.text.split(/\s+/), ...(run.tail ? [run.tail.text] : [])].sort((a, b) => b.length - a.length).slice(0, 3);
  for (let size = run.max; size >= run.min; size -= 2) {
    const base: Style = { fontFamily: run.font, fontWeight: run.weight ?? (run.font === 'Head' ? 700 : 400), fontSize: size, lineHeight: lead };
    const widths = await Promise.all(pieces.map(async (p) => viewBox(await satori(el({ ...base, whiteSpace: 'nowrap' }, p), { height: size * 2, fonts } as never))[0]));
    if (Math.max(...widths) > run.box.w) continue;
    // Tight lines let tails (y, g, brackets) hang below the last line, so leave room for them.
    const pad = Math.ceil(size * 0.22);
    const block = el({ ...base, flexDirection: 'column', width: run.box.w, paddingTop: pad, paddingBottom: pad }, [
      el({ color: run.color ?? C.ink, textWrap: 'balance', whiteSpace: 'pre-wrap' }, run.text),
      ...(run.tail ? [el({ color: run.tail.color, whiteSpace: 'nowrap' }, run.tail.text)] : []),
    ]);
    const svg = await satori(block, { width: run.box.w, fonts });
    const h = viewBox(svg)[1] - pad; // the top padding may sit above the box, the tails may not hang below it
    if (h > run.box.h) continue;
    const top = run.box.y + (run.valign === 'bottom' ? run.box.h - h : run.valign === 'middle' ? (run.box.h - h) / 2 : 0) - pad;
    return { input: Buffer.from(svg), left: Math.round(run.box.x), top: Math.round(top) };
  }
  throw new Error(`Social image text does not fit, even at ${run.min}px: "${run.text}"`);
}

/** The piece of chart where the story happened, or open water if there is no position yet. */
function chartSvg(story: Story, w: number, h: number, scale: number, at = { x: 0.5, y: 0.5 }) {
  const { lat, lon, precision } = story.data.map;
  if (lat === null || lon === null || !onChart(lat, lon)) return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="${C.shoal}"/></svg>`);
  const [kx, ky] = toKm(lat, lon);
  const c = crop({ cx: kx + ((0.5 - at.x) * w) / scale, cy: ky + ((0.5 - at.y) * h) / scale, w, h, scale });
  const [px, py] = c.place(lat, lon);
  const r = patchKm[precision] * scale, u = scale / 46;
  const patch = r ? `<circle cx="${px}" cy="${py}" r="${r}" fill="url(#p)"/>` : '';
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><radialGradient id="p"><stop offset="0" stop-color="${C.warn}" stop-opacity=".55"/><stop offset=".55" stop-color="${C.warn}" stop-opacity=".26"/><stop offset="1" stop-color="${C.warn}" stop-opacity="0"/></radialGradient></defs>
<rect width="100%" height="100%" fill="${C.shoal}"/><path d="${c.deep}" fill="${C.page}" fill-rule="evenodd"/><path d="${c.contours}" fill="none" stroke="${C.line}" stroke-width="${u}"/>
${story.data.ship ? patch : ''}<path d="${c.land}" fill="${C.land}" stroke="${C.ink}" stroke-width="${1.4 * u}"/>${story.data.ship ? '' : patch}
<path d="${c.road}" fill="none" stroke="${C.ink}" stroke-width="${3.6 * u}" stroke-linejoin="round"/><path d="${c.road}" fill="none" stroke="${C.land}" stroke-width="${1.6 * u}" stroke-linejoin="round"/>
${r ? '' : `<circle cx="${px}" cy="${py}" r="${6 * u}" fill="${C.ink}"/>`}</svg>`);
}

const rule = (x: number, y: number, w: number, h: number, color = C.ink) => ({ input: { create: { width: w, height: h, channels: 4 as const, background: color } }, left: x, top: y });
async function compose(w: number, h: number, background: string, layers: sharp.OverlayOptions[], runs: Run[]) {
  const text = await Promise.all(runs.map(layout));
  return sharp({ create: { width: w, height: h, channels: 4, background } }).composite([...layers, ...text]).flatten({ background }).png({ palette: true, quality: 92 }).toBuffer();
}

/** One plain image for pages that aren't stories. */
export const drawSiteImage = () => compose(1200, 630, C.shoal, [rule(60, 470, 1080, 3)], [
  { text: site.name, box: { x: 60, y: 70, w: 1080, h: 270 }, font: 'Head', max: 170, min: 90, leading: 0.98, valign: 'bottom' },
  { text: site.tagline, box: { x: 60, y: 365, w: 1080, h: 95 }, font: 'Body', max: 32, min: 26, leading: 1.3 },
]);

export const imageNames = (s: Story) => ['preview', ...Array.from({ length: s.data.carousel.length + 2 }, (_, i) => `carousel-${i + 1}`), 'reel-cover'];

/** Areas the apps draw over on a 1080 x 1920 cover. Text stays inside this box. */
export const REEL_SAFE: Box = { x: 80, y: 290, w: 860, h: 920 };

export async function drawImage(story: Story, name: string) {
  const s = story.data;
  const [, claim, fix] = smart(s.title).match(/^(.*?)(?:\s*(\([^)]*\)))?$/)!;
  const tail = fix ? { text: fix, color: C.warn } : undefined;
  const who = smart(byline(story, true)), link = storyUrl(story).replace(/^https:\/\//, '');

  if (name === 'preview') {
    return compose(1200, 630, C.page, [{ input: chartSvg(story, 430, 630, 62, { x: 0.45, y: 0.5 }), left: 770, top: 0 }, rule(768, 0, 3, 630)], [
      { text: claim, tail, box: { x: 60, y: 56, w: 660, h: 370 }, font: 'Head', max: 128, min: 52, leading: 0.98 },
      { text: who, box: { x: 60, y: 444, w: 660, h: 60 }, font: 'Body', weight: 600, max: 34, min: 24, leading: 1.2 },
      { text: site.name, box: { x: 60, y: 528, w: 660, h: 50 }, font: 'Head', max: 36, min: 28, color: C.soft },
    ]);
  }
  if (name === 'reel-cover') {
    const b = REEL_SAFE;
    return compose(1080, 1920, C.page, [{ input: chartSvg(story, 1080, 660, 100, { x: 0.52, y: 0.42 }), left: 0, top: 1260 }, rule(0, 1257, 1080, 4)], [
      { text: claim, tail, box: { ...b, h: 740 }, font: 'Head', max: 210, min: 80, leading: 0.96, valign: 'bottom' },
      { text: who, box: { ...b, y: b.y + 780, h: 130 }, font: 'Body', weight: 600, max: 46, min: 32, leading: 1.25 },
    ]);
  }
  const n = Number(name.replace('carousel-', '')), last = s.carousel.length + 2;
  const foot: Run = { text: site.name, box: { x: 80, y: 1240, w: 920, h: 60 }, font: 'Head', max: 40, min: 30 };
  if (n === 1) {
    return compose(1080, 1350, C.page, [{ input: chartSvg(story, 1080, 520, 84, { x: 0.52, y: 0.46 }), left: 0, top: 0 }, rule(0, 520, 1080, 4)], [
      { text: claim, tail, box: { x: 80, y: 580, w: 920, h: 480 }, font: 'Head', max: 176, min: 72, leading: 0.97 },
      { text: who, box: { x: 80, y: 1090, w: 920, h: 110 }, font: 'Body', weight: 600, max: 42, min: 30, leading: 1.25 },
      foot,
    ]);
  }
  if (n === last) {
    return compose(1080, 1350, C.land, [rule(80, 1200, 920, 3)], [
      { text: 'Read the full story', box: { x: 80, y: 200, w: 920, h: 460 }, font: 'Head', max: 180, min: 90, leading: 0.97, valign: 'bottom' },
      { text: 'Link in our bio, or go to', box: { x: 80, y: 720, w: 920, h: 70 }, font: 'Body', max: 42, min: 32, leading: 1.3 },
      { text: link.replace(/\/(?=[^/])/g, '/\n').replace('stories/\n', 'stories/'), box: { x: 80, y: 800, w: 920, h: 240 }, font: 'Body', weight: 600, max: 54, min: 28, leading: 1.3 },
      foot,
    ]);
  }
  return compose(1080, 1350, n % 2 ? C.page : C.shoal, [rule(80, 1200, 920, 3)], [
    { text: smart(s.carousel[n - 2]), box: { x: 80, y: 110, w: 920, h: 1030 }, font: 'Head', max: 124, min: 60, leading: 1.08, valign: 'middle' },
    foot,
  ]);
}
