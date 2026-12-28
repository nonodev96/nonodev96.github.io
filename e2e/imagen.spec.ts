import type { Page } from '@playwright/test';
import { downloaded, expect, readImage, test } from './test';

/** Una imagen de 200 x 100: la mitad izquierda roja y la derecha azul. */
async function png(page: Page) {
  const base64 = await page.evaluate(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 100;
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#f00';
    context.fillRect(0, 0, 100, 100);
    context.fillStyle = '#00f';
    context.fillRect(100, 0, 100, 100);
    return canvas.toDataURL('image/png').split(',')[1];
  });
  return {
    name: 'foto.png',
    mimeType: 'image/png',
    buffer: Buffer.from(base64, 'base64')
  };
}

const save = (page: Page) =>
  downloaded(page, () =>
    page.getByRole('button', { name: 'Descargar', exact: true }).click()
  );

test('imagen: cambia el tamaño', async ({ page }) => {
  await page.goto('/herramientas/editor-imagenes/redimensionar/');
  await page.locator('#image-files').setInputFiles(await png(page));
  await page.locator('#image-width').fill('100');
  await page.locator('#image-width').blur();
  const { data } = await save(page);
  const { width, height, pixels } = await readImage(page, data, 'image/png');
  expect([width, height]).toEqual([100, 50]);
  expect([...pixels.subarray(0, 3)]).toEqual([255, 0, 0]);
});

for (const [type, signature] of [
  ['WebP', 'WEBP'],
  ['AVIF', 'ftypavif']
]) {
  test(`imagen: convierte a ${type}`, async ({ page }) => {
    await page.goto('/herramientas/editor-imagenes/comprimir-convertir/');
    await page.locator('#image-files').setInputFiles(await png(page));
    await page.getByRole('button', { name: type, exact: true }).click();
    const { name, data } = await save(page);
    expect(name).toMatch(new RegExp(`\\.${type}$`, 'i'));
    expect(data.subarray(0, 16).toString('latin1')).toContain(signature);
    const { width } = await readImage(
      page,
      data,
      `image/${type.toLowerCase()}`
    );
    expect(width).toBe(200);
  });
}
