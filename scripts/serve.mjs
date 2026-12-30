// A small web server for checking a finished build at the same address path as the real site.
//   node scripts/serve.mjs [dist-preview] [4400]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
import { basePath } from '../src/site.mjs';
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };
export const serve = (dir, port = 0) => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    const p = decodeURI(q.url.split('?')[0]);
    let f = p.startsWith(basePath + '/') ? path.join(dir, p.slice(basePath.length)) : null;
    if (f?.endsWith(path.sep)) f += 'index.html';
    let code = 200, body = f && fs.existsSync(f) && fs.statSync(f).isFile() ? fs.readFileSync(f) : null;
    if (!body) { code = 404; f = path.join(dir, '404.html'); body = fs.existsSync(f) ? fs.readFileSync(f) : Buffer.from('Not found'); }
    const ext = path.extname(f), h = { 'Content-Type': types[ext] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' };
    if (['.html', '.js', '.svg', '.xml'].includes(ext) && /gzip/.test(q.headers['accept-encoding'] ?? '')) { h['Content-Encoding'] = 'gzip'; body = zlib.gzipSync(body); }
    r.writeHead(code, h); r.end(body);
  }).listen(port, '127.0.0.1', () => ok({ base: `http://127.0.0.1:${s.address().port}${basePath}`, close: () => s.close() }));
});
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log('Open', (await serve(process.argv[2] ?? 'dist-preview', Number(process.argv[3] ?? 4400))).base + '/');
