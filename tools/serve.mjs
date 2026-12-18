// npm start: serves the game at http://localhost:4173 (this computer only).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PORT = Number(process.env.PORT ?? 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  let path;
  try {
    path = normalize(join(ROOT, decodeURIComponent(pathname), pathname.endsWith('/') ? 'index.html' : ''));
  } catch {
    res.writeHead(400).end();
    return;
  }
  const inside = path.startsWith(ROOT.endsWith(sep) ? ROOT : ROOT + sep);
  if (!inside || path.slice(ROOT.length).split(sep).some((part) => part.startsWith('.'))) {
    res.writeHead(404).end('Not found');
    return;
  }
  try {
    const body = await readFile(path);
    res.writeHead(200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  } catch {
    res.writeHead(404).end('Not found');
  }
}).on('error', (error) => {
  if (error.code !== 'EADDRINUSE') throw error;
  console.error(`Port ${PORT} is already in use. The game may already be running: http://localhost:${PORT}`);
  process.exitCode = 1;
}).listen(PORT, '127.0.0.1', () => console.log(`Game running at http://localhost:${PORT}`));
