import { PDFDocument, StandardFonts } from 'pdf-lib';
import { downloaded, expect, test } from './test';

/** Un PDF con una página por texto. */
async function pdf(name: string, texts: string[]) {
  const document = await PDFDocument.create();
  const font = await document.embedFont(StandardFonts.Helvetica);
  for (const text of texts)
    document.addPage([300, 400]).drawText(text, { x: 40, y: 300, font });
  return {
    name,
    mimeType: 'application/pdf',
    buffer: Buffer.from(await document.save())
  };
}

test('PDF: une dos archivos', async ({ page }) => {
  await page.goto('/herramientas/editor-pdf/unir/');
  await page
    .locator('#pdf-files')
    .setInputFiles([
      await pdf('a.pdf', ['Uno', 'Dos']),
      await pdf('b.pdf', ['Tres'])
    ]);
  await expect(page.locator('.thumb')).toHaveCount(3);
  const { data } = await downloaded(page, () =>
    page.getByRole('button', { name: 'Descargar PDF' }).click()
  );
  expect((await PDFDocument.load(data)).getPageCount()).toBe(3);
});

test('PDF: gira todas las páginas', async ({ page }) => {
  await page.goto('/herramientas/editor-pdf/girar/');
  await page.locator('#pdf-files').setInputFiles(await pdf('a.pdf', ['Uno']));
  await page.locator('.turn button').last().click();
  const { data } = await downloaded(page, () =>
    page.getByRole('button', { name: 'Descargar PDF' }).click()
  );
  expect((await PDFDocument.load(data)).getPage(0).getRotation().angle).toBe(
    90
  );
});

test('PDF: saca el texto', async ({ page }) => {
  await page.goto('/herramientas/editor-pdf/pdf-a-texto/');
  await page
    .locator('#pdf-files')
    .setInputFiles(await pdf('a.pdf', ['Hola desde el PDF']));
  const { name, data } = await downloaded(page, () =>
    page
      .getByRole('button', { name: /Texto|Descargar/ })
      .last()
      .click()
  );
  expect(name).toMatch(/\.txt$/);
  expect(data.toString()).toContain('Hola desde el PDF');
});
