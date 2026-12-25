import { expect, test } from './test';

test('buscador: encuentra texto de dentro de un artículo y guarda la búsqueda', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Buscar en la web' }).click();
  await page.locator('#site-search').fill('destilacion generador');
  const first = page.locator('.s-row').first();
  await expect(first).toHaveAttribute('href', /\/blog\/ataques-gan-red/);
  await expect(page).toHaveURL(/\/buscar\/\?q=destilacion%20generador$/);
  await page.reload();
  await expect(first).toBeVisible();
  await first.click();
  await expect(page.locator('h1')).toContainText('ReD');
});

test('buscador: avisa si no hay nada', async ({ page }) => {
  await page.goto('/en/search/?q=zzzzzz');
  await expect(page.getByRole('status')).toContainText('Nothing matches');
});

test('enlaces: el código de una página se descarga al señalar su enlace', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const chunk = page.waitForRequest(/chunk-.*\.js/);
  await page.locator('#site-nav').getByRole('link', { name: 'Premios' }).hover();
  await chunk;
});

test.describe('con el sistema en modo oscuro', () => {
  test.use({ colorScheme: 'dark' });

  test('la web sale en oscuro', async ({ page }) => {
    await page.goto('/blog/');
    const colors = await page.locator('.swiss').evaluate((el) => {
      const { backgroundColor, color } = getComputedStyle(el);
      return [backgroundColor, color];
    });
    expect(colors).toEqual(['rgb(18, 18, 18)', 'rgb(243, 244, 246)']);
  });
});

test('comentarios: giscus se carga solo al pedirlos, con el hilo del artículo', async ({ page }) => {
  const requests: string[] = [];
  await page.route('https://giscus.app/**', (route) => {
    requests.push(route.request().url());
    return route.fulfill({
      contentType: 'text/javascript',
      headers: { 'access-control-allow-origin': '*' },
      body: ''
    });
  });
  await page.goto('/en/blog/ataques-gan-red/');
  const button = page.getByRole('button', { name: 'Show the comments' });
  await button.scrollIntoViewIfNeeded();
  expect(requests).toEqual([]);
  await button.click();
  const script = page.locator('script[src="https://giscus.app/client.js"]');
  await expect(script).toHaveAttribute('data-term', 'blog/ataques-gan-red');
  await expect(script).toHaveAttribute('data-lang', 'en');
  await expect.poll(() => requests).toEqual(['https://giscus.app/client.js']);
});
