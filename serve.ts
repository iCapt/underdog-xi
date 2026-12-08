// UNDERDOG XI — local playtest server. Serves game/ on http://localhost:8080.
// Written fresh in-session, Tue 8 Dec 2026. Static files only, no network.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(join(dirname(fileURLToPath(import.meta.url)), 'game'));
const mime: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg'
};

const server = createServer((req, res) => {
  const raw = (req.url || '/').split('?')[0];
  const path = raw === '/' ? '/index.html' : raw;
  const file = join(root, path);
  if (!file.startsWith(root) || !existsSync(file)) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': mime[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});

server.listen(8080, () => console.log('UNDERDOG XI at http://localhost:8080'));
