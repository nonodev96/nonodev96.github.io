/**
 * Sirve la web ya compilada como GitHub Pages: comprime, redirige las carpetas
 * sin barra final y responde con 404.html. Lo usan Lighthouse y las pruebas.
 *
 * Uso: node scripts/serve.mjs [carpeta] [puerto]
 */
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';

const compress = promisify(gzip);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.md': 'text/markdown; charset=utf-8',
  '.xml': 'application/xml',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm'
};
const COMPRESSED =
  /^(text|application\/(json|xml|manifest|wasm)|image\/svg|font\/ttf)/;

/** Servidor local que se comporta como GitHub Pages. */
export function serve(root, port = 0) {
  const isDir = (path) =>
    stat(path).then(
      (s) => s.isDirectory(),
      () => false
    );
  const server = createServer(async (req, res) => {
    const { pathname } = new URL(req.url, 'http://localhost');
    let file = join(root, normalize(decodeURIComponent(pathname)));
    let status = 200;
    if (await isDir(file)) {
      if (!pathname.endsWith('/')) {
        res.writeHead(301, { location: `${pathname}/` }).end();
        return;
      }
      file = join(file, 'index.html');
    }
    let body = await readFile(file).catch(() => null);
    if (!body) {
      status = 404;
      file = join(root, '404.html');
      body = await readFile(file);
    }
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    const headers = { 'content-type': type, 'cache-control': 'max-age=600' };
    if (
      COMPRESSED.test(type) &&
      req.headers['accept-encoding']?.includes('gzip')
    ) {
      body = await compress(body);
      headers['content-encoding'] = 'gzip';
    }
    res
      .writeHead(status, { ...headers, 'content-length': body.length })
      .end(body);
  });
  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [root = 'dist/nonodev96/browser', port = '4300'] =
    process.argv.slice(2);
  await serve(root, Number(port));
  console.log(`http://127.0.0.1:${port}`);
}
