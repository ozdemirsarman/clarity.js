import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
// root: a folder, or several looked in one after the other (an export build first, then the site)
export async function serve(root) {
  const roots = [root].flat();
  const server = http.createServer((req, res) => { const want = decodeURIComponent(req.url.split('?')[0]); const f = roots.map(r => path.join(r, want)).find(f => roots.some(r => f.startsWith(r)) && fs.existsSync(f) && !fs.statSync(f).isDirectory()); if (!f) { res.statusCode = 404; return res.end(); } res.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); fs.createReadStream(f).pipe(res); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { url: 'http://127.0.0.1:' + server.address().port, close: () => server.close() };
}
