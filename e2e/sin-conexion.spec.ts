import { expect, test } from './test';

/** Sin conexión el navegador escribe un error por cada petición que falla. */
const ignoreNetwork = (errors: string[]) => {
  const own = errors.filter((text) => !text.includes('net::ERR_INTERNET_DISCONNECTED'));
  errors.splice(0, errors.length, ...own);
};

test('las herramientas ligeras funcionan sin conexión tras abrir una', async ({
  page,
  context,
  consoleErrors
}) => {
  await page.goto('/herramientas/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  // Esta no se ha abierto nunca.
  await page.goto('/herramientas/contraste-colores/');
  await page.locator('#contrast-fg').fill('#000000');
  await expect(page.locator('.ratio')).toHaveText('21:1');
  await page.goto('/en/tools/qr-generator/');
  await expect(page.locator('svg.code')).toBeVisible();
  ignoreNetwork(consoleErrors);
});

test('con la web instalada se guardan también los editores', async ({
  page,
  context,
  consoleErrors
}) => {
  await page.goto('/herramientas/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const cache = await caches.open('nn-web');
          return Boolean(await cache.match('/assets/tfjs/tfjs-backend-wasm.wasm'));
        }),
      { timeout: 25_000 }
    )
    .toBe(true);
  await context.setOffline(true);
  await page.goto('/herramientas/editor-pdf/unir/');
  await expect(page.getByRole('button', { name: 'Elegir archivos' })).toBeVisible();
  ignoreNetwork(consoleErrors);
});
