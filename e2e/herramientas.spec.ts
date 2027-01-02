import jsQR from 'jsqr';
import { downloaded, expect, readImage, test } from './test';

test('contraste: calcula la relación y dice qué criterios cumple', async ({
  page
}) => {
  await page.goto('/herramientas/contraste-colores/');
  await page.locator('#contrast-fg').fill('#777777');
  await page.locator('#contrast-bg').fill('#ffffff');
  await expect(page.locator('.ratio')).toHaveText('4,47:1');
  await expect(page.locator('.verdict--fail')).toHaveCount(3);
});

test('contraseñas: respetan la longitud y los caracteres elegidos', async ({
  page
}) => {
  await page.goto('/herramientas/generador-contrasenas/');
  const password = page.locator('output.password');
  await expect(password).toHaveText(/^\S{20}$/);
  await page.locator('#password-length').fill('40');
  await expect(password).toHaveText(/^\S{40}$/);
  const boxes = page.locator('fieldset input[type=checkbox]');
  // Se queda solo con las minúsculas.
  for (const i of [3, 2, 0]) await boxes.nth(i).uncheck();
  await expect(password).toHaveText(/^([a-z]{40}|[A-Z]{40})$/);
  const first = await password.textContent();
  await page.getByRole('button', { name: 'Generar' }).click();
  await expect(password).not.toHaveText(first!);
});

test('QR: el código descargado se lee y dice lo que tiene que decir', async ({
  page
}) => {
  const text = 'https://nonodev96.github.io/?q=ñ';
  await page.goto('/herramientas/generador-qr/');
  await page.locator('#qr-text').fill(text);
  const { data } = await downloaded(page, () =>
    page.getByRole('button', { name: 'PNG' }).click()
  );
  const { width, height, pixels } = await readImage(page, data, 'image/png');
  expect(jsQR(Uint8ClampedArray.from(pixels), width, height)?.data).toBe(text);
});

test('codificador: codifica, decodifica y calcula hashes', async ({ page }) => {
  await page.goto('/herramientas/codificador-base64-url/');
  const input = page.locator('#encoder-input');
  const output = page.locator('#encoder-output');
  await input.fill('¡Hola, señor!');
  await expect(output).toHaveValue('wqFIb2xhLCBzZcOxb3Ih');
  await page.locator('#encoder-algorithm').selectOption('sha256');
  await input.fill('abc');
  await expect(output).toHaveValue(
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  await page.locator('#encoder-algorithm').selectOption('base64');
  await page.getByRole('button', { name: 'Decodificar', exact: true }).click();
  await input.fill('wqFIb2xhLCBzZcOxb3Ih');
  await expect(output).toHaveValue('¡Hola, señor!');
});

test('Pomodoro: cuenta, completa la fase y suma el pomodoro a la tarea', async ({
  page
}) => {
  await page.clock.install();
  await page.goto('/herramientas/pomodoro/');
  await page.getByRole('button', { name: 'Añadir tarea' }).click();
  await page.locator('#task-title').fill('Escribir');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await page.getByRole('button', { name: 'Empezar', exact: true }).click();
  await page.clock.runFor('01:00');
  await expect(page.locator('.time')).toHaveText(/^2[34]:\d\d$/);
  await page.clock.runFor('25:00');
  await expect(page.locator('.info')).toContainText('Pomodoros completados');
  await expect(page.locator('.info dd').first()).toHaveText('1');
  // Lo guardado sigue ahí al volver a abrir la página.
  await page.reload();
  await expect(page.locator('.info')).toContainText('Escribir');
});

test('juegos: enlaza a Trastea, y la dirección del karaoke lleva aquí', async ({
  page
}) => {
  await page.goto('/herramientas/juegos/karaoke/');
  await expect(page).toHaveURL(/\/herramientas\/juegos\/$/);
  await expect(page.locator('.card')).toHaveAttribute(
    'href',
    'https://nonodev96.github.io/clone-hero-godot/'
  );
});
