import type { Page } from '@playwright/test';

import { expect, test } from './test';

const editor = (page: Page, field: string) =>
  page
    .locator('nn-code-editor', { has: page.locator(`#${field}`) })
    .locator('.monaco-editor')
    .first();

/** Cambia todo el texto del editor como lo haría una persona, pegándolo. */
async function paste(page: Page, field: string, text: string) {
  await editor(page, field).click();
  await page.keyboard.press('ControlOrMeta+A');
  await page.evaluate((value) => {
    const data = new DataTransfer();
    data.setData('text/plain', value);
    document.activeElement!.dispatchEvent(
      new ClipboardEvent('paste', {
        clipboardData: data,
        bubbles: true,
        cancelable: true
      })
    );
  }, text);
}

test('editor: Monaco colorea el JSON, subraya el error y se puede deshacer', async ({
  page
}) => {
  await page.goto('/herramientas/code-studio/json-studio/');
  const input = editor(page, 'json-input');
  await expect(input).toBeVisible();
  await expect(page.locator('#json-input')).toBeHidden();
  await paste(page, 'json-input', '{"a": 1 "b": 2}');
  await expect(page.locator('#json-input-error')).toContainText('columna 9');
  await expect(input.locator('.squiggly-error')).toBeVisible();
  await paste(page, 'json-input', '{"a":[1,true]}');
  await expect(page.locator('#json-output')).toHaveValue(
    '{\n  "a": [\n    1,\n    true\n  ]\n}'
  );
  await expect(input.locator('.squiggly-error')).toHaveCount(0);
  const output = editor(page, 'json-output');
  const colors = await output
    .locator('.view-line span > span')
    .evaluateAll(
      (parts) => new Set(parts.map((part) => getComputedStyle(part).color)).size
    );
  expect(colors).toBeGreaterThan(3);
  await page.getByRole('button', { name: 'Vaciar' }).click();
  await expect(page.locator('#json-output')).toHaveValue('');
  await input.click();
  await page.keyboard.press('ControlOrMeta+Z');
  await expect(page.locator('#json-output')).toHaveValue(/true/);
});

test('editor: el tabulador sale del editor y la búsqueda está en español', async ({
  page
}) => {
  await page.goto('/herramientas/code-studio/json-studio/');
  const input = editor(page, 'json-input');
  await input.click();
  await page.keyboard.press('ControlOrMeta+F');
  await expect(
    input.locator('.find-widget [aria-label="Buscar"]').first()
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await expect(input.locator(':focus')).toHaveCount(0);
});

test('editor: se captura solo lo seleccionado, como en CodeSnap', async ({
  page
}) => {
  await page.goto('/herramientas/code-studio/codigo-a-imagen/');
  await editor(page, 'image-code').click();
  await page.keyboard.press('ControlOrMeta+Home');
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+ArrowDown');
  await expect(
    page.getByText('Se capturan solo las líneas 1 a 2.')
  ).toBeVisible();
  // Elegir una opción no quita la selección.
  await page.locator('#image-numbers').selectOption('real');
  await expect(
    page.getByText('Se capturan solo las líneas 1 a 2.')
  ).toBeVisible();
});
