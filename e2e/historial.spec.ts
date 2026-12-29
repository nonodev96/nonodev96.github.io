import { devices, type Page, type Route } from '@playwright/test';

import { expect, test } from './test';

const PAGE = '/herramientas/code-studio/historial-git/';
const REPO = 'ana/demo';
const LIMIT = { 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '41' };

/** Del más nuevo al más antiguo. Con null, el commit borró el archivo. */
const VERSIONS: [sha: string, title: string, text: string | null][] = [
  ['d4', 'Borra el saludo', null],
  ['c3', 'Saluda con ganas', 'const a = 1;\nsaluda("¡Hola!");\nfin();\n'],
  ['b2', 'Añade el final', 'const a = 1;\nsaluda("hola");\nfin();\n'],
  ['a1', 'Empieza', 'const a = 1;\nsaluda("hola");\n']
];

const commit = ([sha, title]: (typeof VERSIONS)[number], i: number) => ({
  sha,
  html_url: `https://github.com/${REPO}/commit/${sha}`,
  commit: {
    message: `${title}\n\nDetalle de ${sha}`,
    author: { name: 'Ana', date: `2026-03-0${9 - i}T10:00:00Z` },
    committer: { name: 'Ana', date: `2026-03-0${9 - i}T10:00:00Z` }
  },
  author: null
});

interface Github_t {
  isPrivate?: boolean;
  /** Lo que se ha pedido, con el token. */
  seen: { url: URL; token: string | undefined }[];
}

/** Hace de GitHub: los commits van de dos en dos, para probar la paginación. */
async function fakeGithub(page: Page, github: Github_t) {
  const cors = {
    'access-control-allow-origin': '*',
    'access-control-allow-headers': 'authorization',
    'access-control-expose-headers':
      'Link, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset'
  };
  const text = (route: Route, sha: string) => {
    const version = VERSIONS.find(([id]) => id === sha)?.[2];
    return version == null
      ? route.fulfill({ status: 404, headers: cors, body: '' })
      : route.fulfill({ headers: cors, body: version });
  };
  const handle = (route: Route) => {
    const url = new URL(route.request().url());
    if (route.request().method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers: cors });
    const token = route.request().headers()['authorization'];
    github.seen.push({ url, token });
    const [, , , name, ...rest] = url.pathname.split('/');
    if (url.hostname === 'raw.githubusercontent.com') return text(route, name);
    const what = rest.join('/');
    if (!what)
      return route.fulfill({
        headers: cors,
        json: { private: !!github.isPrivate }
      });
    if (what.startsWith('contents/'))
      return text(route, url.searchParams.get('ref')!);
    if (what === 'git/matching-refs/heads/mejora/')
      return route.fulfill({
        headers: cors,
        json: [{ ref: 'refs/heads/mejora/saludo' }]
      });
    if (what.startsWith('commits/')) {
      const file = (filename: string, status: string, more = {}) => ({
        filename,
        status,
        additions: 1,
        deletions: 0,
        ...more
      });
      return route.fulfill({
        headers: { ...cors, ...LIMIT, 'x-ratelimit-remaining': '40' },
        json: {
          files: [
            file('src/año.ts', 'modified', { deletions: 1 }),
            file('src/nuevo.ts', 'added'),
            file('src/actual.ts', 'renamed', {
              previous_filename: 'src/viejo.ts'
            })
          ]
        }
      });
    }
    const { sha, path, page: number } = Object.fromEntries(url.searchParams);
    // La segunda página se pide desde el commit más nuevo.
    if (!['main', 'mejora/saludo', 'd4'].includes(sha))
      return route.fulfill({ status: 404, headers: cors, json: {} });
    if (path === 'src/nuevo.ts' || path === 'src/viejo.ts')
      return route.fulfill({
        headers: cors,
        json: VERSIONS.map(commit).slice(1, path === 'src/nuevo.ts' ? 2 : 3)
      });
    if (path !== 'src/año.ts')
      return route.fulfill({ headers: cors, json: [] });
    const first = (Number(number) - 1) * 2;
    return route.fulfill({
      headers: {
        ...cors,
        ...LIMIT,
        ...(first === 0 && { link: '<https://api.github.com/>; rel="next"' })
      },
      json: VERSIONS.map(commit).slice(first, first + 2)
    });
  };
  await page.route('https://api.github.com/**', handle);
  await page.route('https://raw.githubusercontent.com/**', handle);
}

const openFile = async (page: Page, url: string) => {
  await page.locator('#history-url').fill(url);
  await page.getByRole('button', { name: 'Ver historial' }).click();
};
const rows = (page: Page, kind: string) => page.locator(`.row.is-${kind}`);

test('historial de Git: recorre las versiones y enseña qué cambió', async ({
  page,
  consoleErrors
}) => {
  const github: Github_t = { seen: [] };
  await fakeGithub(page, github);
  await page.goto(PAGE);
  await openFile(page, `github.com/${REPO}/blob/main/src/a%C3%B1o.ts#L2`);

  // El último commit lo borró: se ve entero en rojo.
  await expect(page.locator('.summary')).toContainText('borró el archivo');
  await expect(rows(page, 'removed')).toHaveCount(3);
  await expect(page.locator('.commit')).toHaveCount(2);

  // La anterior a la segunda está en la otra página de commits.
  await page.getByRole('button', { name: '← Anterior' }).click();
  await expect(rows(page, 'added')).toHaveText(['2+saluda("¡Hola!");']);
  await expect(rows(page, 'removed')).toHaveText(['−saluda("hola");']);
  await expect(page.locator('.commit')).toHaveCount(4);
  await expect(page.locator('.detail')).toContainText('Detalle de c3');
  // Con los colores de TypeScript.
  const colors = await page
    .locator('.row')
    .first()
    .locator('span[style]')
    .evaluateAll((spans) => spans.map((s) => getComputedStyle(s).color));
  expect(new Set(colors).size).toBeGreaterThan(1);

  // Con las flechas del teclado, como en cualquier grupo de opciones.
  await page.locator('.commit.is-active input').focus();
  await page.keyboard.press('ArrowLeft');
  await expect(rows(page, 'added')).toHaveText(['3+fin();']);
  await expect(rows(page, 'removed')).toHaveCount(0);
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.summary')).toContainText('Primera versión');
  await expect(rows(page, 'added')).toHaveCount(2);
  await expect(page.getByRole('button', { name: '← Anterior' })).toBeDisabled();

  // De la API solo salen las dos páginas de commits, y nunca se manda un token.
  await expect(page.getByText('Te quedan 41 de 60')).toBeVisible();
  const api = github.seen.filter((r) => r.url.hostname === 'api.github.com');
  expect(api).toHaveLength(2);
  expect(github.seen.every((r) => r.token === undefined)).toBe(true);

  // El navegador apunta en la consola que la versión borrada no existe.
  expect(consoleErrors.splice(0).join()).toMatch(/^[^,]*404[^,]*$/);
});

test('historial de Git: con token, lo privado se lee de la API', async ({
  page,
  consoleErrors
}) => {
  const github: Github_t = { seen: [], isPrivate: true };
  await fakeGithub(page, github);
  await page.goto(PAGE);
  await page.getByText('Repositorios privados o más peticiones').click();
  await page.locator('#github-token').fill('secreto');
  // La rama lleva una barra.
  await openFile(
    page,
    `https://github.com/${REPO}/blob/mejora/saludo/src/año.ts`
  );
  await expect(page.locator('#history-title')).toHaveText('src/año.ts');
  await expect(rows(page, 'removed')).toHaveCount(3);
  expect(github.seen.every((r) => r.token === 'Bearer secreto')).toBe(true);
  expect(
    github.seen.some((r) => r.url.hostname === 'raw.githubusercontent.com')
  ).toBe(false);
  expect(
    await page.evaluate(() => [
      JSON.stringify(localStorage).includes('secreto'),
      JSON.stringify(sessionStorage).includes('secreto')
    ])
  ).toEqual([true, false]);
  // La rama «mejora» y la versión borrada.
  expect(consoleErrors.splice(0).every((e) => e.includes('404'))).toBe(true);
});

test('historial de Git: abre un enlace y explica los errores', async ({
  page,
  consoleErrors
}) => {
  await fakeGithub(page, { seen: [] });
  await page.goto(`${PAGE}#archivo=${REPO}/blob/main/src/a%C3%B1o.ts`);
  await expect(rows(page, 'removed')).toHaveCount(3);
  // El archivo no queda en la dirección, que ve la analítica.
  expect(new URL(page.url()).hash).toBe('');

  const error = page.locator('#history-error');
  await openFile(page, 'https://github.com/ana/demo');
  await expect(error).toContainText('No es la dirección de un archivo');
  await expect(page.locator('.history')).toHaveCount(0);
  await openFile(page, `https://github.com/${REPO}/blob/main/otro.ts`);
  await expect(error).toContainText('No hay ningún commit');
  await openFile(page, `https://github.com/${REPO}/blob/otra/otro.ts`);
  await expect(error).toContainText('no encuentra el repositorio');

  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({
      status: 403,
      headers: {
        'access-control-allow-origin': '*',
        'access-control-expose-headers':
          'X-RateLimit-Remaining, X-RateLimit-Reset',
        'x-ratelimit-remaining': '0',
        'x-ratelimit-reset': '1798490748'
      }
    })
  );
  await openFile(page, `https://github.com/${REPO}/blob/main/src/año.ts`);
  await expect(error).toContainText('límite de peticiones');
  await expect(error).toContainText('Podrás seguir a las');
  expect(consoleErrors.splice(0).every((e) => /40[34]/.test(e))).toBe(true);
});

/** Pasa a la versión anterior y apunta, en cada fotograma, el alto de la línea que se va. */
const leavingHeights = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number[]>((resolve) => {
        const heights: number[] = [];
        const start = performance.now();
        const look = () => {
          const row = document.querySelector('.row.is-leaving');
          if (row) heights.push(row.getBoundingClientRect().height);
          if (performance.now() - start < 1000) requestAnimationFrame(look);
          else resolve(heights);
        };
        document.querySelector<HTMLElement>('.steps button')!.click();
        look();
      })
  );

test('historial de Git: las líneas que se van se cierran poco a poco', async ({
  page,
  consoleErrors
}) => {
  await fakeGithub(page, { seen: [] });
  await page.goto(`${PAGE}#archivo=${REPO}/blob/main/src/a%C3%B1o.ts`);
  await expect(rows(page, 'removed')).toHaveCount(3);
  await page.getByRole('button', { name: '← Anterior' }).click();
  await expect(rows(page, 'added')).toHaveCount(1);

  // De «¡Hola!» a «hola» se va una línea.
  const heights = await leavingHeights(page);
  expect(heights.some((height) => height > 1 && height < 21)).toBe(true);
  expect(heights).toEqual([...heights].sort((a, b) => b - a));
  await expect(page.locator('.row')).toHaveCount(3);

  // Con «reducir movimiento» se quita sin cerrarse.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await leavingHeights(page)).every((height) => height > 21)).toBe(
    true
  );
  await expect(page.locator('.row')).toHaveCount(2);
  expect(consoleErrors.splice(0).join()).toMatch(/^[^,]*404[^,]*$/);
});

test('historial de Git: salta a otro archivo del mismo commit', async ({
  page,
  consoleErrors
}) => {
  const github: Github_t = { seen: [] };
  await fakeGithub(page, github);
  await page.goto(`${PAGE}#archivo=${REPO}/blob/main/src/a%C3%B1o.ts`);
  await expect(rows(page, 'removed')).toHaveCount(3);
  await page.getByRole('button', { name: '← Anterior' }).click();
  await expect(rows(page, 'added')).toHaveCount(1);

  // Los archivos solo se piden al desplegar la lista.
  const asked = () =>
    github.seen.filter((r) => r.url.pathname.includes('/commits/')).length;
  expect(asked()).toBe(0);
  const list = page.locator('.files summary');
  await list.click();
  const files = page.locator('.file');
  await expect(files).toHaveText([
    /Cambiado\s*src\/año\.ts\s*\+1 −1/,
    /Añadido\s*src\/nuevo\.ts\s*\+1 −0/,
    /Renombrado\s*src\/actual\.ts/,
    /Nombre anterior\s*src\/viejo\.ts/
  ]);
  await expect(files.first()).toHaveAttribute('aria-current', 'true');
  await expect(page.getByText('Te quedan 40 de 60')).toBeVisible();

  await files.filter({ hasText: 'src/nuevo.ts' }).click();
  await expect(page.locator('#history-title')).toHaveText('src/nuevo.ts');
  await expect(page.locator('#history-url')).toHaveValue(/src\/nuevo\.ts$/);
  await expect(page.locator('.detail h3')).toHaveText('Saluda con ganas');
  await expect(rows(page, 'added')).toHaveCount(3);
  // Es el mismo commit: la lista sigue abierta y no se vuelve a pedir.
  await expect(files).toHaveCount(4);
  await files.filter({ hasText: 'src/viejo.ts' }).click();
  await expect(page.locator('#history-title')).toHaveText('src/viejo.ts');
  await expect(page.locator('.commit')).toHaveCount(2);
  expect(asked()).toBe(1);

  // En otro commit se cierra, para no gastar peticiones.
  await page.getByRole('button', { name: '← Anterior' }).click();
  await expect(files).toHaveCount(0);
  expect(asked()).toBe(1);
  expect(consoleErrors.splice(0).join()).toMatch(/^[^,]*404[^,]*$/);
});

/** GitHub con un token que vale o no, y que ve unos repositorios u otros. */
async function fakeAccess(
  page: Page,
  access: { valid: boolean; repos: number; canRead: boolean }
) {
  await page.route('https://api.github.com/**', (route) => {
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'authorization'
    };
    const { pathname } = new URL(route.request().url());
    if (route.request().method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers });
    const token = route.request().headers()['authorization'];
    const status = (code: number) =>
      route.fulfill({ status: code, headers, json: {} });
    if (token && !access.valid) return status(401);
    if (pathname === '/user/repos')
      return route.fulfill({ headers, json: Array(access.repos).fill({}) });
    if (!token || !access.repos) return status(404);
    if (pathname === `/repos/${REPO}`)
      return route.fulfill({
        headers,
        json: { private: true, default_branch: 'main' }
      });
    if (!access.canRead) return status(403);
    if (pathname.includes('/contents/'))
      return route.fulfill({ headers, body: 'hola\n' });
    return route.fulfill({ headers, json: [commit(VERSIONS[3], 3)] });
  });
}

const pasteToken = async (page: Page, token: string) => {
  await page.locator('#github-token').focus();
  await page.evaluate((text) => {
    document.execCommand('selectAll');
    document.execCommand('insertText', false, text);
  }, token);
  await page.keyboard.press('Enter');
};

test('token de GitHub: dice si vale, qué le falta y reintenta', async ({
  page,
  consoleErrors
}) => {
  const access = { valid: false, repos: 0, canRead: false };
  await fakeAccess(page, access);
  await page.goto(PAGE);
  const error = page.locator('#history-error');
  const status = page.locator('#github-token-status');
  const token = page.locator('#github-token');
  await expect(token).toBeHidden();

  // Sin token no se ve: se despliegan los pasos para crearlo.
  await openFile(page, `https://github.com/${REPO}/blob/main/a.ts`);
  await expect(error).toContainText('hace falta un token');
  await expect(token).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Crear el token en GitHub' })
  ).toHaveAttribute('href', /contents=read/);

  await pasteToken(page, 'mal');
  await expect(status).toContainText('no acepta el token');
  await pasteToken(page, 'github_pat_ñ');
  await expect(status).toContainText('no acepta el token');

  // Vale, pero solo para lo público.
  access.valid = true;
  await pasteToken(page, ' github_pat_1 ');
  await expect(token).toHaveValue('github_pat_1');
  await expect(status).toContainText('«Repository access»');
  await expect(error).toContainText('El token no ve este repositorio');
  await pasteToken(page, 'ghp_1');
  await expect(status).toContainText('marca «repo»');

  // Ve el repositorio, pero sin permiso para leerlo.
  access.repos = 1;
  await pasteToken(page, 'github_pat_2');
  await expect(status).toContainText('Ve 1 repositorio privado.');
  await expect(error).toContainText('Contents: Read-only');

  // Con el permiso, se abre solo lo que había fallado.
  access.canRead = true;
  await page.getByRole('button', { name: 'Usar token' }).click();
  await expect(rows(page, 'added')).toHaveText(['1+hola']);
  await expect(error).toHaveText('');

  // Lo comparte el visualizador, y se puede quitar.
  await page.goto('/herramientas/code-studio/visualizador-git/');
  await page.getByText('Repositorios privados o más commits').click();
  await expect(token).toHaveValue('github_pat_2');
  await page.getByRole('button', { name: 'Quitar' }).click();
  await expect(token).toHaveValue('');
  expect(
    await page.evaluate(() => localStorage.getItem('nn-github-token'))
  ).toBeNull();
  expect(consoleErrors.splice(0).every((e) => /40[134]/.test(e))).toBe(true);
});

test('historial de Git: salen diez commits, y más al desplazarse, sin repetir peticiones', async ({
  page
}) => {
  const many = Array.from({ length: 130 }, (_, i) =>
    commit([`s${i}`, `Cambio ${i}`, ''], 0)
  );
  const asked: string[] = [];
  const answer = (route: Route) => {
    const url = new URL(route.request().url());
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'authorization',
      'access-control-expose-headers': 'Link'
    };
    if (route.request().method() === 'OPTIONS')
      return route.fulfill({ status: 204, headers });
    asked.push(`${url.pathname}${url.search}`);
    if (url.hostname !== 'api.github.com')
      return route.fulfill({ headers, body: `${url.pathname}\n` });
    if (url.pathname === '/user/repos')
      return route.fulfill({ headers, json: [{}] });
    if (url.pathname === `/repos/${REPO}`)
      return route.fulfill({ headers, json: { private: true } });
    if (url.pathname.includes('/contents/'))
      return route.fulfill({ headers, body: `${url.search}\n` });
    const second = url.searchParams.get('page') === '2';
    return route.fulfill({
      headers: second ? headers : { ...headers, link: '<x>; rel="next"' },
      json: second ? many.slice(100) : many.slice(0, 100)
    });
  };
  await page.route('https://api.github.com/**', answer);
  await page.route('https://raw.githubusercontent.com/**', answer);
  const lists = () => asked.filter((url) => url.includes('/commits?'));
  const link = `${PAGE}#archivo=${REPO}/blob/main/a.ts`;
  const cards = page.locator('.commit');
  const back = () =>
    page.locator('.strip').evaluate((strip) => {
      strip.scrollLeft = 0;
    });

  await page.goto(link);
  await expect(rows(page, 'added')).toHaveCount(1);
  await expect(cards).toHaveCount(10);
  await back();
  await expect(cards).toHaveCount(20);
  // Lo que se estaba viendo no se mueve.
  await expect
    .poll(() => page.locator('.strip').evaluate((strip) => strip.scrollLeft))
    .toBeGreaterThan(500);
  expect(lists()).toHaveLength(1);
  for (let n = 30; n <= 130; n += 10) {
    await back();
    await expect(cards).toHaveCount(n);
  }
  // La segunda página cuelga del commit más nuevo.
  expect(lists()).toHaveLength(2);
  expect(lists()[1]).toContain('sha=s0&');
  await expect(page.locator('.more')).toHaveCount(0);

  // Al volver solo se pregunta qué hay de nuevo en la rama.
  asked.length = 0;
  await page.goto('/blog/');
  await page.goto(link);
  await expect(rows(page, 'added')).toHaveCount(1);
  for (let n = 20; n <= 130; n += 10) {
    await back();
    await expect(cards).toHaveCount(n);
  }
  expect(asked).toHaveLength(1);

  // Lo privado se guarda aparte, y se borra al quitar el token.
  await page.getByText('Repositorios privados o más peticiones').click();
  await pasteToken(page, 'github_pat_1');
  await expect(page.locator('#github-token-status')).toContainText('Ve 1');
  await page.getByRole('button', { name: 'Ver historial' }).click();
  await expect(rows(page, 'added')).toHaveCount(1);
  const stores = () => page.evaluate(() => caches.keys());
  await expect.poll(stores).toContain('nn-github-private');
  await page.getByRole('button', { name: 'Quitar' }).click();
  await expect.poll(stores).not.toContain('nn-github-private');
  expect(await stores()).toContain('nn-github');
});

test('historial de Git: a pantalla completa, con los controles', async ({
  browser
}, info) => {
  const { defaultBrowserType: _, ...pixel } = devices['Pixel 7'];
  for (const device of [{ viewport: { width: 1280, height: 800 } }, pixel]) {
    const context = await browser.newContext({
      ...device,
      baseURL: info.project.use.baseURL,
      reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    await fakeGithub(page, { seen: [] });
    await page.goto(`${PAGE}#archivo=${REPO}/blob/main/src/a%C3%B1o.ts`);
    await page.getByRole('button', { name: 'Rechazar' }).click();
    await expect(rows(page, 'removed')).toHaveCount(3);
    const enter = page.getByRole('button', {
      name: 'Pantalla completa',
      exact: true
    });
    const exit = page.getByRole('button', {
      name: 'Salir de pantalla completa'
    });
    await enter.click();
    await expect(exit).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => !!document.fullscreenElement))
      .toBe(true);

    // El código llega a los lados, y abajo solo queda «Solo los cambios».
    const code = page.locator('.code');
    const onlyChanges = page.locator('.check');
    await expect
      .poll(async () => {
        const box = (await code.boundingBox())!;
        const below = (await onlyChanges.boundingBox())!;
        const [width, height] = await page.evaluate(() => [
          innerWidth,
          innerHeight
        ]);
        return (
          box.x === 0 &&
          box.width === width &&
          Math.round(box.y + box.height) === Math.round(below.y) &&
          Math.round(below.y + below.height) === height &&
          box.height > height * 0.6
        );
      })
      .toBe(true);

    // Anterior y siguiente, cada uno en un extremo.
    const older = (await page
      .getByRole('button', { name: '← Anterior' })
      .boundingBox())!;
    const newer = (await page
      .getByRole('button', { name: 'Siguiente →' })
      .boundingBox())!;
    const right = await page.evaluate(() => innerWidth);
    expect(older.x).toBeLessThan(20);
    expect(right - newer.x - newer.width).toBeLessThan(20);

    // Los controles siguen ahí.
    await onlyChanges.click();
    await expect(page.getByLabel('Solo los cambios')).toBeChecked();
    await page.getByRole('button', { name: '← Anterior' }).click();
    await expect(rows(page, 'added')).toHaveCount(1);
    await page.locator('.files summary').click();
    await page.locator('.file', { hasText: 'src/nuevo.ts' }).click();
    await expect(page.locator('#history-title')).toHaveText('src/nuevo.ts');
    await expect(exit).toBeVisible();

    await exit.click();
    await expect(enter).toBeVisible();
    expect(await page.evaluate(() => !!document.fullscreenElement)).toBe(false);

    // Donde no se puede pedir la pantalla, llena la ventana, y se sale con Escape.
    await page.evaluate(() => {
      Element.prototype.requestFullscreen = () => Promise.reject(new Error());
    });
    await enter.click();
    await expect(exit).toBeVisible();
    expect((await code.boundingBox())!.x).toBe(0);
    await page.keyboard.press('Escape');
    await expect(enter).toBeVisible();
    await context.close();
  }
});
