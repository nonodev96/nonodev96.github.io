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
