import { readFile } from 'node:fs/promises';
import type { Page } from '@playwright/test';
import { downloaded, expect, readImage, test } from './test';

/**
 * Tres segundos con sonido: rojo, verde y azul, uno cada uno. Mide 160 x 120, a 10
 * fotogramas por segundo y con un fotograma clave al empezar cada color.
 */
const VIDEO = 'e2e/archivos/video.webm';
const RED = [255, 0, 0];
const GREEN = [0, 255, 0];

/** El mismo vídeo en formatos que Chromium no sabe leer. */
const HEVC = 'e2e/archivos/hevc.mp4';
const AVI = 'e2e/archivos/antiguo.avi';

async function open(page: Page, task: string, file = VIDEO) {
  await page.goto(`/herramientas/editor-video/${task}/`);
  await page.locator('#video-files').setInputFiles(file);
  await expect(page.locator('.viewer')).toBeVisible();
}

const loadFfmpeg = (page: Page) =>
  page.getByRole('button', { name: 'Descargar FFmpeg' }).click();

const save = (page: Page) =>
  downloaded(page, () =>
    page.getByRole('button', { name: /^Descargar(?! FFmpeg)/ }).click()
  );

/** Escribe un tiempo del tramo. */
async function setTime(page: Page, id: string, time: string) {
  await page.locator(id).fill(time);
  await page.locator(id).blur();
}

/** Lo que dura un vídeo o un audio, según el navegador. */
const durationOf = (page: Page, data: Buffer, type: string) =>
  page.evaluate(
    async ([base64, mime]) => {
      const media = document.createElement('video');
      media.src = `data:${mime};base64,${base64}`;
      await new Promise((resolve, reject) => {
        media.onloadedmetadata = resolve;
        media.onerror = reject;
      });
      return media.duration;
    },
    [data.toString('base64'), type]
  );

function expectColor(pixels: Buffer, color: number[]) {
  // Al comprimir, los colores no quedan exactos.
  color.forEach((value, i) => {
    expect(Math.abs(pixels[i] - value)).toBeLessThan(40);
  });
}

test('vídeo: el corte rápido empieza en el fotograma clave anterior', async ({
  page
}) => {
  await open(page, 'recortar');
  await setTime(page, '#video-start', '1,5');
  await setTime(page, '#video-end', '2.5');
  await expect(page.getByText('Empezará en 0:01.00')).toBeVisible();
  const { name, data } = await save(page);
  expect(name).toBe('video-recortado.webm');
  const duration = await durationOf(page, data, 'video/webm');
  expect(duration).toBeGreaterThan(1.4);
  expect(duration).toBeLessThan(1.6);
});

test('vídeo: el corte exacto dura lo que se pide y se puede seguir con él', async ({
  page
}) => {
  await open(page, 'recortar');
  await setTime(page, '#video-start', '1.5');
  await setTime(page, '#video-end', '2.5');
  await page.getByRole('button', { name: 'Exacto' }).click();
  const { data } = await save(page);
  const duration = await durationOf(page, data, 'video/webm');
  expect(duration).toBeGreaterThan(0.95);
  expect(duration).toBeLessThan(1.15);
  await page.getByRole('button', { name: 'Aplicar y seguir' }).click();
  await page.getByRole('link', { name: 'Extraer fotogramas' }).click();
  // Empieza a mitad del verde.
  const frame = await save(page);
  const { pixels } = await readImage(page, frame.data, 'image/png');
  expectColor(pixels, GREEN);
});

test('vídeo: saca el fotograma que se ve y uno cada segundo', async ({
  page
}) => {
  await open(page, 'extraer-fotogramas');
  const { data } = await save(page);
  const { width, height, pixels } = await readImage(page, data, 'image/png');
  expect([width, height]).toEqual([160, 120]);
  expectColor(pixels, RED);
  await page.getByRole('button', { name: 'Cada cierto tiempo' }).click();
  await expect(page.getByText('Saldrán 3 imágenes.')).toBeVisible();
  const zip = await save(page);
  expect(zip.name).toBe('video-fotogramas.zip');
  // biome-ignore lint/suspicious/noControlCharactersInRegex: es la firma de cada archivo del ZIP.
  expect(zip.data.toString('latin1').match(/PK\x01\x02/g)).toHaveLength(3);
});

test('vídeo: crea un GIF animado', async ({ page }) => {
  await open(page, 'video-a-gif');
  await page.getByRole('button', { name: 'Crear GIF' }).click();
  await expect(page.locator('.result img')).toBeVisible();
  const { name, data } = await save(page);
  expect(name).toBe('video.gif');
  expect(data.subarray(0, 6).toString()).toBe('GIF89a');
  // No se amplía por encima del tamaño del vídeo.
  expect([data.readUInt16LE(6), data.readUInt16LE(8)]).toEqual([160, 120]);
});

for (const [format, extension, signature] of [
  ['MP3', 'mp3', /^(ID3|\xff[\xe0-\xff])/],
  ['WAV', 'wav', /^RIFF/],
  ['El original', 'ogg', /^OggS/]
] as const) {
  test(`vídeo: extrae el audio en ${extension}`, async ({ page }) => {
    await open(page, 'extraer-audio');
    await page.getByRole('button', { name: format, exact: true }).click();
    const { name, data } = await save(page);
    expect(name).toBe(`video.${extension}`);
    expect(data.toString('latin1', 0, 8)).toMatch(signature);
    const duration = await durationOf(page, data, `audio/${extension}`);
    expect(duration).toBeGreaterThan(2.9);
    expect(duration).toBeLessThan(3.15);
  });
}

for (const [format, extension, codecs] of [
  ['MP4', 'mp4', ['avc1', 'mp4a']],
  ['MOV', 'mov', ['avc1', 'mp4a']],
  // Son los que ya tiene: se copian.
  ['MKV', 'mkv', ['V_VP', 'A_OPUS']]
] as const) {
  test(`vídeo: convierte a ${format}`, async ({ page }) => {
    await open(page, 'convertir');
    await page.getByRole('button', { name: format, exact: true }).click();
    const { name, data } = await save(page);
    expect(name).toBe(`video.${extension}`);
    for (const codec of codecs) expect(data.includes(codec)).toBe(true);
    // El resultado se vuelve a abrir y dura lo mismo.
    await page.getByRole('button', { name: 'Aplicar y seguir' }).click();
    await page.getByRole('link', { name: 'Recortar vídeo' }).click();
    await expect(page.locator('.viewer')).toContainText('160 × 120 px · 0:03');
  });
}

test('vídeo: comprime a un nivel y hasta un tamaño', async ({ page }) => {
  await open(page, 'comprimir', 'e2e/archivos/detalle.webm');
  const before = (await readFile('e2e/archivos/detalle.webm')).length;
  await expect(page.getByText(/Ocupará unos .* 640 × 480 px/)).toBeVisible();
  const { name, data } = await save(page);
  expect(name).toBe('detalle-comprimido.mp4');
  expect(data.length).toBeLessThan(before);

  await page.getByRole('button', { name: 'Hasta un tamaño' }).click();
  await page.locator('#video-megabytes').fill('0.1');
  await page.locator('#video-side').selectOption('360');
  await expect(page.getByText('480 × 360 px.')).toBeVisible();
  const small = await save(page);
  expect(small.data.length).toBeLessThan(100_000);
  const duration = await durationOf(page, small.data, 'video/mp4');
  expect(duration).toBeGreaterThan(2.9);
  expect(duration).toBeLessThan(3.15);

  await page.locator('#video-megabytes').fill('5');
  await expect(
    page.getByText('El vídeo ya ocupa menos que eso.')
  ).toBeVisible();
});

test('vídeo: quita el audio sin tocar la imagen', async ({ page }) => {
  await open(page, 'quitar-audio');
  const { name, data } = await save(page);
  expect(name).toBe('video-sin-audio.webm');
  expect(data.length).toBeLessThan((await readFile(VIDEO)).length);
  await page
    .locator('#video-files')
    .setInputFiles({ name, mimeType: 'video/webm', buffer: data });
  await expect(page.getByText('Este vídeo no tiene sonido.')).toBeVisible();
});

test('vídeo: avisa si el archivo no es un vídeo', async ({ page }) => {
  await page.goto('/herramientas/editor-video/recortar/');
  await page.locator('#video-files').setInputFiles({
    name: 'nota.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from('esto no es un vídeo')
  });
  await expect(page.getByRole('alert')).toContainText(
    'No es un vídeo que se pueda abrir'
  );
});

test('vídeo: FFmpeg lee los fotogramas que el navegador no sabe, y solo si se pide', async ({
  page
}) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await open(page, 'extraer-fotogramas', HEVC);
  await expect(
    page.getByRole('button', { name: /^Descargar(?! FFmpeg)/ })
  ).toBeDisabled();
  expect(requests.filter((url) => url.includes('/assets/ffmpeg/'))).toEqual([]);
  await loadFfmpeg(page);
  await expect(page.locator('.strip img')).toHaveCount(12);
  await page.getByRole('button', { name: 'Cada cierto tiempo' }).click();
  await setTime(page, '#video-start', '1');
  await setTime(page, '#video-end', '2');
  const { name, data } = await save(page);
  expect(name).toMatch(/\.png$/);
  const { width, height, pixels } = await readImage(page, data, 'image/png');
  expect([width, height]).toEqual([160, 120]);
  expectColor(pixels, GREEN);
});

test('vídeo: FFmpeg hace el corte exacto de un HEVC', async ({ page }) => {
  await open(page, 'recortar', HEVC);
  await page.getByRole('button', { name: 'Exacto' }).click();
  await loadFfmpeg(page);
  await setTime(page, '#video-start', '1.5');
  await setTime(page, '#video-end', '2.5');
  const { name, data } = await save(page);
  expect(name).toBe('hevc-recortado.mp4');
  // Ya es H.264.
  expect(data.includes('avc1')).toBe(true);
});

test('vídeo: FFmpeg convierte un HEVC a WebM', async ({ page }) => {
  await open(page, 'convertir', HEVC);
  await page.getByRole('button', { name: 'WebM', exact: true }).click();
  await loadFfmpeg(page);
  const { name, data } = await save(page);
  expect(name).toBe('hevc.webm');
  const duration = await durationOf(page, data, 'video/webm');
  expect(duration).toBeGreaterThan(2.9);
  expect(duration).toBeLessThan(3.15);
});

test('vídeo: FFmpeg da los fotogramas para el GIF de un HEVC', async ({
  page
}) => {
  await open(page, 'video-a-gif', HEVC);
  await loadFfmpeg(page);
  await page.getByRole('button', { name: 'Crear GIF' }).click();
  await expect(page.locator('.result figcaption')).toContainText(
    '160 × 120 px, 30 fotogramas'
  );
});

for (const [file, name] of [
  [AVI, 'antiguo'],
  // El navegador abre el archivo, pero solo encuentra el sonido.
  ['e2e/archivos/theora.ogv', 'theora']
]) {
  test(`vídeo: FFmpeg abre ${file.split('/').pop()}`, async ({ page }) => {
    await page.goto('/herramientas/editor-video/extraer-fotogramas/');
    await page.locator('#video-files').setInputFiles(file);
    await expect(page.getByRole('alert')).toContainText(
      'No es un vídeo que se pueda abrir'
    );
    await loadFfmpeg(page);
    await expect(page.locator('.viewer')).toContainText(
      `${name} · 160 × 120 px · 0:03`
    );
  });
}

test('vídeo: avisa si el archivo solo tiene sonido', async ({ page }) => {
  await open(page, 'extraer-audio');
  await page.getByRole('button', { name: 'WAV', exact: true }).click();
  const { data } = await save(page);
  await page.goto('/herramientas/editor-video/recortar/');
  await page
    .locator('#video-files')
    .setInputFiles({ name: 'a.wav', mimeType: 'audio/wav', buffer: data });
  await expect(page.getByRole('alert')).toContainText('solo sonido');
});
