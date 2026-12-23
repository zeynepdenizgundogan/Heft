// Serves dist/ the way GitHub Pages does: below the repo name, with 404.html for unknown paths.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

const PORT = 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
};

const index = await readFile('dist/index.html', 'utf8');
const base = /src="([^"]*)\/_expo\//.exec(index)?.[1] ?? '';

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  const path = decodeURIComponent(pathname.slice(base.length)) || '/';
  const file = normalize(path.endsWith('/') ? `${path}index.html` : path);
  try {
    if (!pathname.startsWith(`${base}/`)) throw new Error('outside the base path');
    const body = await readFile(join('dist', file));
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': TYPES['.html'] });
    response.end(await readFile('dist/404.html'));
  }
}).listen(PORT, () => console.log(`Preview: http://localhost:${PORT}${base}/`));
