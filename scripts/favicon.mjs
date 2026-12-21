/**
 * Genera los iconos del sitio a partir de src/icons/favicon.svg:
 *
 *  - favicon.ico (16, 32 y 48 px), para navegadores sin soporte de SVG.
 *  - apple-touch-icon.png (180 px), para iOS.
 *  - icon-192.png, icon-512.png e icon-maskable-512.png, para site.webmanifest.
 *
 * Los PNG y el ICO se guardan en el repositorio; solo hace falta volver a
 * lanzarlo si cambia el SVG: node scripts/favicon.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const ICONS = join(dirname(fileURLToPath(import.meta.url)), '..', 'src/icons');
const svg = await readFile(join(ICONS, 'favicon.svg'), 'utf8');

const png = (source, size) =>
  new Resvg(source, { fitTo: { mode: 'width', value: size } }).render().asPng();

/**
 * Versión "maskable": Android recorta el icono en círculo o en otras formas,
 * así que el dibujo se reduce al 80 % para que quede dentro de la zona segura.
 */
const maskable = svg.replace(
  /(<rect[^>]*\/>)([\s\S]*)(<\/svg>)/,
  '$1<g transform="translate(6.4 6.4) scale(0.8)">$2</g>$3'
);

/** ICO con imágenes PNG dentro (válido desde Windows Vista y en todos los navegadores). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const entries = [];
  let offset = 6 + 16 * images.length;
  for (const { size, data } of images) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

await writeFile(
  join(ICONS, 'favicon.ico'),
  ico([16, 32, 48].map((size) => ({ size, data: png(svg, size) })))
);
await writeFile(join(ICONS, 'apple-touch-icon.png'), png(svg, 180));
await writeFile(join(ICONS, 'icon-192.png'), png(svg, 192));
await writeFile(join(ICONS, 'icon-512.png'), png(svg, 512));
await writeFile(join(ICONS, 'icon-maskable-512.png'), png(maskable, 512));
console.log('Iconos generados en src/icons');
