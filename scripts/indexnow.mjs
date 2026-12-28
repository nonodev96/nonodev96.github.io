/**
 * Avisa a los buscadores que usan IndexNow (Bing, Yandex, Seznam...) de las
 * páginas nuevas o cambiadas, para que no tengan que descubrirlas. Google no lo usa.
 *
 * Compara el sitemap publicado con el recién compilado y escribe la petición. El
 * flujo de GitHub Actions la envía después de publicar.
 *
 * Uso: node scripts/indexnow.mjs > indexnow.json
 */
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

/** No es un secreto: se publica en la web para demostrar que el aviso es suyo. */
export const INDEXNOW_KEY = '7c0e5b2f94d14a6f8a31d2c6e9b7f058';

const HOST = 'nonodev96.github.io';
const NEW_SITEMAP = 'dist/nonodev96/browser/sitemap.xml';

/** La fecha de cada página del sitemap. */
const readSitemap = (xml) =>
  new Map(
    [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, url]) => [
      /<loc>([^<]+)<\/loc>/.exec(url)[1],
      /<lastmod>([^<]+)<\/lastmod>/.exec(url)?.[1]
    ])
  );

async function main() {
  const response = await fetch(`https://${HOST}/sitemap.xml`);
  if (!response.ok) throw new Error(`sitemap publicado: ${response.status}`);
  const before = readSitemap(await response.text());
  const after = readSitemap(await readFile(NEW_SITEMAP, 'utf8'));
  const changed = [...after].filter(
    ([url, date]) => !before.has(url) || before.get(url) !== date
  );
  const removed = [...before.keys()].filter((url) => !after.has(url));
  const urlList = [...changed.map(([url]) => url), ...removed];
  const body = {
    host: HOST,
    key: INDEXNOW_KEY,
    keyLocation: `https://${HOST}/${INDEXNOW_KEY}.txt`,
    urlList
  };
  console.log(JSON.stringify(body));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
