import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const types = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };
const port = 4317;
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = pathname === '/' ? 'index.html' : pathname.slice(1);
  const publicFile = /^(index\.html|style\.css|menu\.js|assets\/[a-zA-Z0-9-]+\.(woff2|webp|png))$/;
  if (!publicFile.test(file)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(file, import.meta.url));
    response.writeHead(200, { 'content-type': types[file.split('.').pop()], 'cache-control': 'no-cache' }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log('Crunchyfryx review: http://127.0.0.1:' + port));

