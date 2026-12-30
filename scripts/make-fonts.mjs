// Trims the two typefaces to the letters and weights this site uses. Run again only if you change fonts.
import fs from 'node:fs';
import subsetFont from 'subset-font';
let text = '–—‘’“”•…→©×œŒ';
for (let c = 0x20; c < 0x7f; c++) text += String.fromCharCode(c);
for (let c = 0xa1; c <= 0xff; c++) text += String.fromCharCode(c);
const src = (f) => fs.readFileSync(`node_modules/@fontsource-variable/${f}`);
const head = src('libre-caslon-condensed/files/libre-caslon-condensed-latin-wght-normal.woff2');
const body = src('literata/files/literata-latin-wght-normal.woff2');
const jobs = [
  ['public/fonts/head-700.woff2', head, 'woff2', { wght: 700 }],
  ['public/fonts/body.woff2', body, 'woff2', { wght: { min: 400, max: 600 } }],
  ['src/fonts/head-700.ttf', head, 'truetype', { wght: 700 }], // for the social images
  ['src/fonts/body-400.ttf', body, 'truetype', { wght: 400 }],
  ['src/fonts/body-600.ttf', body, 'truetype', { wght: 600 }],
];
await Promise.all(jobs.map(async ([out, buf, targetFormat, variationAxes]) => {
  fs.writeFileSync(out, await subsetFont(buf, text, { targetFormat, variationAxes }));
  console.log(out, (fs.statSync(out).size / 1024).toFixed(0) + ' KB');
}));
for (const f of ['literata', 'libre-caslon-condensed']) fs.copyFileSync(`node_modules/@fontsource-variable/${f}/LICENSE`, `public/fonts/${f}-LICENSE.txt`);
