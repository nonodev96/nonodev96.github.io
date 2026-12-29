import type { Page } from '@playwright/test';

import { downloaded, expect, readImage, test } from './test';

// Con pantalla táctil no se carga Monaco: aquí se prueba lo que hace cada
// herramienta con el campo de texto. El editor se prueba en editor.spec.ts.
test.use({ isMobile: true, hasTouch: true });

const open = (page: Page, tool: string) =>
  page.goto(`/herramientas/code-studio/${tool}/`);
const press = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true }).click();

test('Code Studio: la portada lleva a cada herramienta y se cambia de idioma', async ({
  page
}) => {
  await page.goto('/herramientas/');
  await page.getByRole('link', { name: /Code Studio/ }).click();
  await expect(page.locator('.card')).toHaveCount(7);
  await page.locator('.card', { hasText: 'Lector de JWT' }).click();
  await expect(page).toHaveURL(/\/code-studio\/lector-jwt\/$/);
  await expect(page.locator('link[hreflang=en]')).toHaveAttribute(
    'href',
    /\/en\/tools\/code-studio\/jwt-decoder\/$/
  );
});

test('JSON: formatea sin tocar los números ni el orden y dice dónde falla', async ({
  page
}) => {
  await open(page, 'json-studio');
  const input = page.locator('#json-input');
  const output = page.locator('#json-output');
  await input.fill('{"b":12345678901234567890,"2":1.0,"1":"\\u00f1"}');
  await expect(output).toHaveValue(
    '{\n  "b": 12345678901234567890,\n  "2": 1.0,\n  "1": "\\u00f1"\n}'
  );
  await page.getByLabel('Ordenar las claves').check();
  await press(page, 'Minificar');
  await expect(output).toHaveValue(
    '{"1":"\\u00f1","2":1.0,"b":12345678901234567890}'
  );
  const error = page.locator('#json-input-error');
  for (const [text, message] of [
    ['{\n  "a": 1,\n}', 'Línea 2, columna 9: sobra la coma'],
    ['{"a": 1 "b": 2}', 'Línea 1, columna 9: falta una coma'],
    ['{a: 1}', 'Línea 1, columna 2: las claves'],
    ['[1, 2', 'se acaba antes de tiempo'],
    ['[01]', 'el número'],
    ['{} x', 'sobra texto']
  ]) {
    await input.fill(text);
    await expect(error).toContainText(message);
  }
  await input.fill('{"a":1,"a":2}');
  await expect(error).toHaveText('');
  await expect(page.getByText('Hay claves repetidas')).toContainText('$.a');
});

test('JSON: explora, compara y convierte', async ({ page }) => {
  await open(page, 'json-studio');
  const input = page.locator('#json-input');
  await input.fill(
    '{"libros":[{"id":1,"autor":{"nombre":"Ana"}},{"id":2,"nota":null}]}'
  );

  await press(page, 'Explorar');
  await page.locator('#json-query').fill('..nombre');
  await expect(page.locator('#json-found')).toHaveValue('"Ana"');
  await page.locator('#json-query').fill('$.libros[*].id');
  await expect(page.locator('#json-found')).toHaveValue('[\n  1,\n  2\n]');
  await page.locator('#json-query').fill('$.libros[');
  await expect(page.getByText('La ruta no está bien escrita')).toBeVisible();
  await press(page, 'Desplegar todo');
  await page.getByRole('button', { name: 'nombre', exact: true }).click();
  await expect(page.locator('#json-query')).toHaveValue(
    '$.libros[0].autor.nombre'
  );

  await press(page, 'Comparar');
  await page
    .locator('#json-other')
    .fill('{"libros":[{"autor":{"nombre":"Eva"},"id":1.0},{"id":2}],"n":1}');
  await expect(
    page.getByText('1 añadido, 1 quitado y 1 cambiado.')
  ).toBeVisible();
  await expect(page.locator('.changes tbody tr')).toHaveCount(3);

  await press(page, 'Convertir');
  const converted = page.locator('#json-converted');
  await expect(converted).toHaveValue(
    'libros:\n  - id: 1\n    autor:\n      nombre: Ana\n  - id: 2\n    nota: null\n'
  );
  await press(page, 'CSV');
  await expect(converted).toHaveValue(/^libros\r?\n/);
  await press(page, 'TypeScript');
  await expect(converted).toHaveValue(
    /id: number;\n {2}autor\?: Autor;\n {2}nota\?: null;/
  );
  await input.fill('[{"a":1,"b":{"c":"x, y"}},{"a":2}]');
  await press(page, 'CSV');
  await expect(converted).toHaveValue(/^a,b\.c\r?\n1,"x, y"\r?\n2,\r?\n$/);
});

test('CSV: detecta el formato, limpia, ordena, busca y descarga', async ({
  page
}) => {
  await open(page, 'csv-studio');
  // Como lo guarda Excel en español: punto y coma, coma decimal y Windows-1252.
  const csv =
    'ciudad;precio;nota\r\nJaén;1.250,5;"a; ""b"""\r\nÚbeda;9,75;\r\nÚbeda;9,75;\r\nBaeza;30; x \r\n';
  await page.locator('input[type=file]').setInputFiles({
    name: 'ventas.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(csv, 'latin1')
  });
  const cells = page.locator('.grid tbody tr');
  await expect(cells).toHaveCount(4);
  await expect(cells.first().locator('td')).toHaveText([
    'Jaén',
    '1.250,5',
    'a; "b"'
  ]);
  await press(page, 'Quitar filas repetidas');
  await expect(page.getByText('1 fila quitada.')).toBeVisible();
  await press(page, 'Quitar espacios de más');
  await expect(page.getByText('1 celda cambiada.')).toBeVisible();
  await page.getByRole('button', { name: 'Ordenar por precio' }).click();
  await expect(cells.locator('td:first-child')).toHaveText([
    'Úbeda',
    'Baeza',
    'Jaén'
  ]);

  const { name, data } = await downloaded(page, () => press(page, 'json'));
  expect(name).toBe('ventas.json');
  expect(JSON.parse(data.toString())).toEqual([
    { ciudad: 'Úbeda', precio: 9.75, nota: null },
    { ciudad: 'Baeza', precio: 30, nota: 'x' },
    { ciudad: 'Jaén', precio: 1250.5, nota: 'a; "b"' }
  ]);

  await page.locator('#csv-search').fill('ubeda');
  await expect(cells).toHaveCount(1);
  const file = await downloaded(page, () => press(page, 'csv'));
  expect(file.data.toString()).toBe(
    '\uFEFFciudad;precio;nota\r\nÚbeda;9,75;\r\n'
  );
  await press(page, 'Deshacer');
  await press(page, 'Deshacer');
  await expect(page.getByText('2 de 4 filas')).toBeVisible();

  await page.locator('#csv-search').fill('');
  await press(page, 'Columnas');
  await expect(
    page.locator('tbody tr', { hasText: 'precio' }).locator('td')
  ).toHaveText(['Número', '4', '3', '9,75', '1250,5', '325', '1300']);
});

test('CSV: hace gráficos y los descarga', async ({ page }) => {
  await open(page, 'csv-studio');
  await page
    .locator('#csv-input')
    .fill('mes,ciudad,ventas\n1,Jaén,10\n2,Jaén,5\n2,Baeza,40\n');
  await press(page, 'Gráfico');
  const chart = page.locator('.echart svg');
  await expect(chart).toContainText('Baeza');
  await expect(page.locator('#chart-x')).toHaveValue('ciudad');
  const svg = await downloaded(page, () => press(page, 'SVG'));
  expect(svg.data.toString()).toContain('Suma: ');
  for (const kind of ['Líneas', 'Sectores', 'Dispersión', 'Histograma']) {
    await press(page, kind);
    await expect(chart).toBeVisible();
  }
  const png = await downloaded(page, () => press(page, 'PNG'));
  expect((await readImage(page, png.data, 'image/png')).width).toBeGreaterThan(
    400
  );
});

test('regex: marca, separa los grupos, sustituye y corta lo que se atasca', async ({
  page
}) => {
  await open(page, 'probador-regex');
  await page.locator('#regex-pattern').fill('(?<letra>[a-z])(\\d)?');
  await page.locator('#regex-text').fill('a1 b C2');
  await page.locator('#regex-replacement').fill('<$<letra>>');
  await expect(page.locator('#regex-status')).toHaveText('2 coincidencias');
  await expect(page.locator('mark')).toHaveText(['a1', 'b']);
  await expect(page.locator('tbody tr').first()).toContainText('1 · letra: a');
  await expect(page.locator('tbody tr').nth(1)).toContainText('2: sin usar');
  await expect(page.locator('#regex-replaced')).toHaveValue('<a> <b> C2');
  await page.getByRole('checkbox', { name: /^i / }).check();
  await expect(page.locator('#regex-status')).toHaveText('3 coincidencias');
  await page.locator('#regex-pattern').fill('(');
  await expect(page.locator('#regex-status')).toContainText('no es válida');
  await page.locator('#regex-text').fill(`${'a'.repeat(40)}!`);
  await page.locator('#regex-pattern').fill('^(a+)+$');
  await expect(page.locator('#regex-status')).toContainText('tarda demasiado');
  // Después de cortarla sigue funcionando.
  await page.locator('#regex-pattern').fill('!');
  await expect(page.locator('#regex-status')).toHaveText('1 coincidencia');
});

/** Un token firmado y su clave pública, hechos en el navegador. */
const signed = (page: Page, alg: 'ES256' | 'RS256') =>
  page.evaluate(async (name) => {
    const url = (bytes: Uint8Array) =>
      btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
    const text = (value: object) =>
      url(new TextEncoder().encode(JSON.stringify(value)));
    const algorithm =
      name === 'ES256'
        ? { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }
        : {
            name: 'RSASSA-PKCS1-v1_5',
            hash: 'SHA-256',
            modulusLength: 2048,
            publicExponent: new Uint8Array([1, 0, 1])
          };
    const keys = (await crypto.subtle.generateKey(algorithm, true, [
      'sign',
      'verify'
    ])) as CryptoKeyPair;
    const data = `${text({ alg: name })}.${text({ sub: 'ñ', exp: 1000 })}`;
    const signature = await crypto.subtle.sign(
      algorithm,
      keys.privateKey,
      new TextEncoder().encode(data)
    );
    const spki = new Uint8Array(
      await crypto.subtle.exportKey('spki', keys.publicKey)
    );
    return {
      token: `${data}.${url(new Uint8Array(signature))}`,
      pem: `-----BEGIN PUBLIC KEY-----\n${btoa(String.fromCharCode(...spki))}\n-----END PUBLIC KEY-----`,
      jwk: JSON.stringify({
        keys: [await crypto.subtle.exportKey('jwk', keys.publicKey)]
      })
    };
  }, alg);

test('JWT: lee el token, sus fechas y comprueba la firma', async ({ page }) => {
  await open(page, 'lector-jwt');
  const check = page.locator('#jwt-check');
  await expect(check).toHaveText('La firma es correcta.');
  await expect(page.locator('.status')).toHaveText('En vigor');
  await page.locator('#jwt-key').fill('otra');
  await expect(check).toHaveText('La firma no corresponde a esta clave.');

  for (const alg of ['ES256', 'RS256'] as const) {
    const { token, pem, jwk } = await signed(page, alg);
    await page.locator('#jwt-input').fill(`Bearer ${token}`);
    await expect(page.locator('.status')).toHaveText('Caducado');
    await expect(page.locator('.json').nth(1)).toContainText('"sub": "ñ"');
    await page.locator('#jwt-key').fill('no es una clave');
    await expect(check).toContainText('no se puede leer');
    for (const key of [pem, jwk]) {
      await page.locator('#jwt-key').fill(key);
      await expect(check).toHaveText('La firma es correcta.');
    }
  }
  await page.locator('#jwt-input').fill('a.b');
  await expect(page.locator('#jwt-input-error')).toContainText('tres partes');
});

test('código a imagen: colorea, cambia de tamaño y descarga el PNG', async ({
  page
}) => {
  await open(page, 'codigo-a-imagen');
  const size = page.locator('.result .note');
  await expect(size).toHaveText(/^\d+ × \d+ px$/);
  await page.locator('input[type=file]').setInputFiles({
    name: 'consulta.sql',
    mimeType: 'text/plain',
    buffer: Buffer.from('SELECT nombre FROM personas; -- todas')
  });
  await expect(page.locator('#image-language')).toHaveValue('sql');
  await page.locator('#image-backdrop').selectOption('none');
  await press(page, '1×');
  // El color de las palabras clave del tema oscuro: SQL se ha descargado y coloreado.
  const keyword = [0xc5, 0x86, 0xc0];
  await expect(async () => {
    const { name, data } = await downloaded(page, () =>
      press(page, 'Descargar PNG')
    );
    expect(name).toBe('consulta.sql.png');
    const { width, height, pixels } = await readImage(page, data, 'image/png');
    await expect(size).toHaveText(`${width} × ${height} px`);
    expect(pixels[3]).toBe(0);
    let found = false;
    for (let i = 0; i < pixels.length; i += 4) {
      if (keyword.every((value, j) => Math.abs(pixels[i + j] - value) < 6))
        found = true;
    }
    expect(found).toBe(true);
  }).toPass();
  // Solo las líneas seleccionadas, y partidas si no caben.
  const code = page.locator('#image-code');
  await code.fill(`if (a) {\n  ${'b '.repeat(50)}\n}`);
  await page.locator('#image-padding').selectOption('none');
  await expect(size).toHaveText(/ × 149 px$/);
  await page.locator('#image-columns').selectOption('60');
  await expect(size).toHaveText(/ × 174 px$/);
  await code.evaluate((field: HTMLTextAreaElement) =>
    field.setSelectionRange(9, 20)
  );
  await expect(page.getByText('Se captura solo la línea 2.')).toBeVisible();
  await expect(size).toHaveText(/ × 124 px$/);
  await code.fill('');
  await expect(
    page.getByRole('button', { name: 'Descargar PNG' })
  ).toBeDisabled();
});
