import { readFile } from 'node:fs/promises';
import { test as base, expect, type Page } from '@playwright/test';

/**
 * Cada prueba falla también si la página deja errores en la consola, que es donde
 * se ven los bloqueos de la política de seguridad (CSP).
 */
export const test = base.extend<{ consoleErrors: string[] }>({
  consoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      // El aviso de cookies taparía los botones. Se elige que no a todo.
      await page.addInitScript(() => {
        const choice = {
          v: 1,
          ts: Date.now(),
          analytics: false,
          marketing: false
        };
        localStorage.setItem('nn-consent', JSON.stringify(choice));
      });
      await use(errors);
      expect(errors).toEqual([]);
    },
    { auto: true }
  ]
});

/** Hace algo que descarga un archivo y devuelve su contenido. */
export async function downloaded(page: Page, action: () => Promise<void>) {
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    action()
  ]);
  return {
    name: download.suggestedFilename(),
    data: await readFile(await download.path())
  };
}

/** El tamaño y los píxeles (RGBA) de una imagen, leídos por el navegador. */
export async function readImage(page: Page, data: Buffer, type: string) {
  const { pixels, ...size } = await page.evaluate(
    async ([base64, mime]) => {
      const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: mime }));
      const { width, height } = bitmap;
      const context = new OffscreenCanvas(width, height).getContext('2d')!;
      context.drawImage(bitmap, 0, 0);
      const reader = new FileReader();
      reader.readAsDataURL(
        new Blob([context.getImageData(0, 0, width, height).data])
      );
      await new Promise((resolve) => (reader.onload = resolve));
      return { width, height, pixels: String(reader.result).split(',')[1] };
    },
    [data.toString('base64'), type]
  );
  return { ...size, pixels: Buffer.from(pixels, 'base64') };
}

export { expect };
