import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { join } from 'node:path';
import { devices, type Page } from '@playwright/test';

import { readRepo } from '../src/app/portfolio/pages/tools/code/repository/git-repo';
import { expect, readImage, test } from './test';

const PAGE = '/herramientas/code-studio/visualizador-git/';

// Así la animación no empieza sola, y no se mueve mientras se prueba lo demás.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

/**
 * Un repositorio de verdad: parte empaquetado, con objetos guardados como
 * diferencias, y parte suelto. Tiene un renombrado, un borrado y una fusión.
 */
function createRepo(folder: string) {
  mkdirSync(folder, { recursive: true });
  let day = 1;
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', folder, ...args], {
      env: {
        ...process.env,
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_SYSTEM: '/dev/null',
        GIT_AUTHOR_NAME: 'Prueba',
        GIT_AUTHOR_EMAIL: 'prueba@example.com',
        GIT_COMMITTER_NAME: 'Prueba',
        GIT_COMMITTER_EMAIL: 'prueba@example.com',
        // La fusión no lleva --date, y con la de hoy caería en otro año.
        GIT_AUTHOR_DATE: `2026-03-${String(day).padStart(2, '0')}T12:00:00Z`,
        GIT_COMMITTER_DATE: `2026-03-${String(day).padStart(2, '0')}T12:00:00Z`
      }
    });
  const commit = (author: string, message: string) => {
    git('add', '-A');
    const date = `2026-03-${String(day).padStart(2, '0')}T12:00:00Z`;
    git(
      'commit',
      '-q',
      `--author=${author} <${author.toLowerCase()}@example.com>`,
      `--date=${date}`,
      '-m',
      message
    );
    day++;
  };
  const write = (path: string, text: string) => {
    mkdirSync(join(folder, path, '..'), { recursive: true });
    writeFileSync(join(folder, path), text);
  };
  git('init', '-q', '-b', 'main');
  git('remote', 'add', 'origin', 'git@github.com:ana/demo.git');
  for (let i = 0; i < 40; i++) write(`src/datos/${i}.json`, `{"n":${i}}\n`);
  write('src/año.ts', 'export const a = 1;\n');
  commit('Ana', 'Empieza');
  for (let i = 2; i < 6; i++) {
    write('src/año.ts', `export const a = ${i};\n`);
    commit('Ana', `Cambia a ${i}`);
  }
  git('gc', '-q');
  write('src/datos/0.json', '{"n":"cero"}\n');
  rmSync(join(folder, 'src/datos/1.json'));
  commit('Bea', 'Borra uno');
  git('mv', 'src/datos/2.json', 'src/dos.json');
  commit('Bea', 'Mueve otro');
  git('switch', '-q', '-c', 'otra', 'HEAD~1');
  write('LEEME.md', '# Demo\n');
  commit('Ana', 'Presenta');
  git('switch', '-q', 'main');
  git('merge', '-q', '--no-edit', 'otra');
}

const fact = (page: Page, name: string) =>
  page.locator('.facts > div').filter({ hasText: name }).locator('dd');

const list = (page: Page, name: string) =>
  page.getByRole('region', { name }).getByRole('listitem');

const pickFolder = async (page: Page, folder: string) => {
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.getByRole('button', { name: 'Elegir carpeta' }).click()
  ]);
  await chooser.setFiles(folder);
};

/** Como en Firefox y Safari, que no tienen el selector de carpetas de Chromium. */
const withoutPicker = (page: Page) =>
  page.addInitScript(() => {
    Reflect.deleteProperty(window, 'showDirectoryPicker');
  });

test('visualizador de Git: lee la carpeta de un repositorio', async ({
  page
}, info) => {
  const folder = info.outputPath('demo');
  createRepo(folder);
  await withoutPicker(page);
  await page.route('https://api.github.com/**', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: []
    })
  );
  await page.goto(PAGE);
  await pickFolder(page, folder);

  await expect(page.getByRole('heading', { name: 'demo' })).toBeVisible();
  // Ocho y la fusión.
  await expect(fact(page, 'Commits')).toHaveText('9');
  // El formulario se recoge, y se puede volver a sacar.
  const choose = page.getByRole('button', { name: 'Elegir carpeta' });
  await expect(choose).toBeHidden();
  await page.getByRole('button', { name: 'Abrir otro repositorio' }).click();
  await expect(choose).toBeVisible();
  await page.getByRole('button', { name: 'Seguir con este' }).click();
  await expect(choose).toBeHidden();
  await expect(
    page.getByRole('link', { name: 'Ver en GitHub' })
  ).toHaveAttribute('href', 'https://github.com/ana/demo');
  await expect(fact(page, 'Autores')).toHaveText('3');
  await expect(fact(page, 'Archivos ahora')).toHaveText('41');
  await expect(list(page, 'Archivos más cambiados').first()).toHaveText(
    /src\/año\.ts\s*5/
  );
  await expect(list(page, 'Tipos de archivo').first()).toHaveText(
    /\.json\s*39/
  );
  await expect(
    page.getByRole('img', { name: '9 commits en 2026' })
  ).toBeVisible();

  await page.getByRole('button', { name: 'Bea' }).click();
  await expect(
    page.getByRole('img', { name: '2 commits en 2026' })
  ).toBeVisible();
  const files = list(page, 'Archivos más cambiados');
  await expect(files).toHaveText([
    /src\/datos\/0\.json\s*1/,
    /src\/datos\/1\.json\s*1/,
    /src\/datos\/2\.json\s*1/,
    /src\/dos\.json\s*1/
  ]);
  // Los borrados no se pueden abrir.
  await expect(files.getByRole('button')).toHaveText([
    'src/datos/0.json',
    'src/dos.json'
  ]);

  await files.getByRole('button', { name: 'src/dos.json' }).click();
  await expect(page).toHaveURL(/\/historial-git\/?$/);
  await expect(page.locator('#history-url')).toHaveValue(
    'https://github.com/ana/demo/blob/main/src/dos.json'
  );
});

test('visualizador de Git: con el selector de carpetas de Chromium', async ({
  page
}, info) => {
  const folder = info.outputPath('demo');
  createRepo(folder);
  const git = join(folder, '.git');
  const files = readdirSync(git, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return [path.slice(folder.length + 1), readFileSync(path, 'base64')];
    });
  await page.goto(PAGE);
  // El selector no se puede manejar desde una prueba: se le da una carpeta igual.
  await page.evaluate(async (list) => {
    const root = await navigator.storage.getDirectory();
    const demo = await root.getDirectoryHandle('demo', { create: true });
    for (const [path, base64] of list) {
      const parts = path.split('/');
      const name = parts.pop()!;
      let parent = demo;
      for (const part of parts)
        parent = await parent.getDirectoryHandle(part, { create: true });
      const file = await parent.getFileHandle(name, { create: true });
      const stream = await file.createWritable();
      await stream.write(
        Uint8Array.from(atob(base64), (char) => char.charCodeAt(0))
      );
      await stream.close();
    }
    Object.assign(window, { showDirectoryPicker: async () => demo });
  }, files);
  await page.getByRole('button', { name: 'Elegir carpeta' }).click();
  await expect(fact(page, 'Commits')).toHaveText('9');
  await expect(fact(page, 'Archivos ahora')).toHaveText('41');
});

test('visualizador de Git: explica por qué no puede leer una carpeta', async ({
  page
}, info) => {
  const folder = info.outputPath('nada');
  mkdirSync(folder);
  writeFileSync(join(folder, 'hola.txt'), 'hola');
  await withoutPicker(page);
  await page.goto(PAGE);
  await pickFolder(page, folder);
  await expect(
    page.getByRole('alert').filter({ hasText: 'no hay un repositorio de Git' })
  ).toBeVisible();
});

test('visualizador de Git: los últimos commits de GitHub', async ({ page }) => {
  const commits = ['c3', 'b2', 'a1'].map((sha, i) => ({
    sha,
    commit: {
      message: `Cambio ${sha}\n\nDetalle`,
      author: { name: 'Ana', date: `2026-03-0${9 - i}T10:00:00Z` }
    },
    parents: { c3: ['b2', 'x'], b2: ['a1'], a1: [] }[sha]?.map((sha) => ({
      sha
    }))
  }));
  const seen: string[] = [];
  await page.route('https://api.github.com/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    seen.push(path);
    const answers: Record<string, unknown> = {
      '/repos/ana/demo': { default_branch: 'main' },
      '/repos/ana/demo/commits': commits,
      '/repos/ana/demo/git/trees/c3': {
        tree: [
          { path: 'src', type: 'tree' },
          { path: 'src/b.ts', type: 'blob' }
        ]
      },
      '/repos/ana/demo/commits/a1': {
        files: [{ filename: 'src/a.ts', status: 'added' }]
      },
      '/repos/ana/demo/commits/b2': {
        files: [
          {
            filename: 'src/b.ts',
            previous_filename: 'src/a.ts',
            status: 'renamed'
          }
        ]
      }
    };
    return route.fulfill({
      status: path in answers ? 200 : 404,
      headers: { 'access-control-allow-origin': '*' },
      json: answers[path] ?? {}
    });
  });
  await page.goto(PAGE);
  await page
    .getByLabel('Dirección del repositorio')
    .fill('github.com/ana/demo.git');
  await page.getByRole('button', { name: 'Ver repositorio' }).click();
  await expect(page.getByRole('heading', { name: 'ana/demo' })).toBeVisible();
  await expect(fact(page, 'Commits')).toHaveText('3');
  await expect(list(page, 'Archivos más cambiados')).toHaveText([
    /src\/a\.ts\s*2/,
    /src\/b\.ts\s*1/
  ]);
  // Las fusiones no gastan petición.
  expect(seen).not.toContain('/repos/ana/demo/commits/c3');
});

test('visualizador de Git: cuenta toda la historia de GitHub', async ({
  page,
  consoleErrors
}) => {
  const TOTAL = 130;
  // Del más nuevo al más antiguo, uno al día. Ana firma con dos nombres.
  const commits = Array.from({ length: TOTAL }, (_, i) => {
    const date = new Date(Date.UTC(2026, 5, 30 - i, 12)).toISOString();
    return {
      sha: `c${TOTAL - i}`,
      commit: {
        message: `Cambio ${TOTAL - i}`,
        author:
          i % 10
            ? { name: 'Ana', email: 'ana@example.com', date }
            : { name: 'ana96', email: 'ana@example.com', date },
        committer: { date }
      },
      parents: i < TOTAL - 1 ? [{ sha: `c${TOTAL - i - 1}` }] : []
    };
  });
  // Cada diez commits hay un archivo más.
  const treeAt = (at: number) => [
    { path: 'src/a.ts', type: 'blob' },
    ...Array.from({ length: Math.floor(at / 10) }, (_, i) => ({
      path: `docs/${i}.md`,
      type: 'blob'
    }))
  ];
  let requests = 0;
  let isLimited = false;
  let left = 0;
  await page.route('https://api.github.com/**', (route) => {
    requests++;
    if (isLimited)
      return route.fulfill({
        status: 429,
        headers: { 'access-control-allow-origin': '*' },
        json: {}
      });
    const url = new URL(route.request().url());
    const path = url.pathname.replace('/repos/ana/demo', '');
    const headers: Record<string, string> = {
      'access-control-allow-origin': '*',
      'access-control-expose-headers':
        'Link, X-RateLimit-Limit, X-RateLimit-Remaining',
      'x-ratelimit-limit': '5000',
      'x-ratelimit-remaining': String(left)
    };
    let json: unknown = {
      files: [{ filename: 'src/a.ts', status: 'modified' }]
    };
    if (!path) json = { default_branch: 'main' };
    else if (path.startsWith('/git/trees'))
      json = { tree: treeAt(Number(path.split('/c')[1])) };
    else if (path === '/commits') {
      const at = Number(url.searchParams.get('page')) - 1;
      json = commits.slice(at * 100, at * 100 + 100);
      if (!at)
        headers['link'] =
          '<https://api.github.com/x?per_page=100&page=2>; rel="next", <https://api.github.com/x?per_page=100&page=2>; rel="last"';
    }
    return route.fulfill({ headers, json });
  });
  await page.goto(PAGE);
  await page
    .getByLabel('Dirección del repositorio')
    .fill('https://github.com/ana/demo');
  await page.getByRole('button', { name: 'Ver repositorio' }).click();
  await expect(fact(page, 'Commits')).toHaveText('130');
  await expect(fact(page, 'Primer commit')).toHaveText('21 feb 2026');
  await expect(fact(page, 'Último commit')).toHaveText('30 jun 2026');
  await expect(fact(page, 'Autores')).toHaveText('1');
  await expect(list(page, 'Autores')).toHaveText([/Ana\s*130/]);
  await expect(
    page.getByRole('img', { name: '130 commits en 2026' })
  ).toBeVisible();
  // Los archivos solo se piden de los últimos, y se dice.
  await expect(list(page, 'Archivos más cambiados')).toHaveText([
    /src\/a\.ts\s*10/
  ]);
  await expect(page.getByText('Solo con los últimos 10 commits')).toBeVisible();
  await expect(page.getByText('No está entero porque sin token')).toBeVisible();
  // Caben en las 60 por hora que hay sin token.
  expect(requests).toBeLessThan(25);

  // Al bajar hasta los archivos se piden otros diez, y con el botón, diez más.
  const animation = page.getByRole('region', { name: 'Animación' });
  const moment = animation.getByRole('slider');
  const types = animation.getByRole('listitem');
  // Los archivos van apareciendo desde el primer commit.
  await moment.fill('0');
  await expect(animation.locator('.commit')).toHaveText('Ana Cambio 1');
  await expect(types).toHaveText(['.ts 1']);
  await moment.press('End');
  await expect(types).toHaveText(['.md 13', '.ts 1']);
  for (let i = 0; i < 5; i++) await moment.press('ArrowLeft');
  await expect(animation.locator('.commit')).toHaveText('Ana Cambio 125');
  const files = list(page, 'Archivos más cambiados');
  await page.getByText('Al llegar aquí se piden más').scrollIntoViewIfNeeded();
  await expect(files).toHaveText([/src\/a\.ts\s*20/]);
  // La animación sigue donde estaba.
  await expect(animation.locator('.commit')).toHaveText('Ana Cambio 125');
  await page.getByRole('button', { name: 'Añadir más antiguos' }).click();
  await expect(files).toHaveText([/src\/a\.ts\s*30/]);

  // Sin peticiones se explica, y lo que ya había se queda.
  isLimited = true;
  await page.getByRole('button', { name: 'Añadir más antiguos' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'límite de peticiones' })
  ).toBeVisible();
  await expect(files).toHaveText([/src\/a\.ts\s*30/]);
  // El navegador apunta en la consola las peticiones rechazadas.
  expect(consoleErrors.splice(0).every((e) => e.includes('429'))).toBe(true);

  // Con peticiones de sobra se lee entero, sin bajar ni pulsar nada.
  isLimited = false;
  left = 4000;
  await page.getByRole('button', { name: 'Abrir otro repositorio' }).click();
  await page.getByRole('button', { name: 'Ver repositorio' }).click();
  await expect(files).toHaveText([/src\/a\.ts\s*130/]);
  await expect(
    page.getByRole('button', { name: 'Añadir más antiguos' })
  ).toHaveCount(0);
  await expect(page.getByText('No está entero')).toHaveCount(0);
  await expect(moment).toHaveJSProperty('max', '129');
});

test('visualizador de Git: esta web entera, sin una petición por commit', async ({
  page
}) => {
  const commits = Array.from({ length: 40 }, (_, i) => ({
    sha: `c${40 - i}`,
    commit: {
      message: `Cambio ${40 - i}`,
      author: { name: 'Ana', date: new Date(Date.UTC(2026, 3, 40 - i)) }
    },
    parents: i < 39 ? [{ sha: `c${39 - i}` }] : []
  }));
  // Se apuntan al compilar. Si falta historia, el archivo está, pero vacío.
  expect((await page.request.get('/git-history.json')).ok()).toBe(true);
  // El más nuevo aún no está apuntado.
  await page.route('**/git-history.json', (route) =>
    route.fulfill({
      json: Object.fromEntries(
        commits.slice(1).map(({ sha }) => [sha, [['A', `src/${sha}.ts`]]])
      )
    })
  );
  const seen: string[] = [];
  await page.route('https://api.github.com/**', (route) => {
    const path = new URL(route.request().url()).pathname
      .split('/')
      .slice(4)
      .join('/');
    seen.push(path);
    const answers: Record<string, unknown> = {
      '': { default_branch: 'main' },
      commits,
      'commits/c40': { files: [{ filename: 'src/c40.ts', status: 'added' }] },
      'git/trees/c40': {
        tree: commits.map(({ sha }) => ({
          path: `src/${sha}.ts`,
          type: 'blob'
        }))
      }
    };
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: answers[path] ?? {}
    });
  });
  // Al abrirlo se reproduce solo, desde el principio.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Ver repositorio' }).click();
  const animation = page.getByRole('region', { name: 'Animación' });
  await expect(animation.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await animation.getByRole('button', { name: 'Pausar' }).click();
  const moment = animation.getByRole('slider');
  await expect(moment).toHaveJSProperty('max', '39');
  await moment.fill('4');
  await expect(animation.getByRole('listitem')).toHaveText(['.ts 5']);
  expect(seen.sort()).toEqual(['', 'commits', 'commits/c40', 'git/trees/c40']);
});

test('visualizador de Git: al juntar ramas quedan los archivos que hay', async ({
  page
}, info) => {
  const folder = info.outputPath('ramas');
  createRepo(folder);
  let hour = 0;
  const git = (...args: string[]) => {
    const date = `2026-04-01T${String(hour++).padStart(2, '0')}:00:00Z`;
    return execFileSync('git', ['-C', folder, ...args], {
      env: {
        ...process.env,
        GIT_CONFIG_GLOBAL: '/dev/null',
        GIT_CONFIG_SYSTEM: '/dev/null',
        GIT_AUTHOR_NAME: 'Bea',
        GIT_AUTHOR_EMAIL: 'bea@example.com',
        GIT_COMMITTER_NAME: 'Bea',
        GIT_COMMITTER_EMAIL: 'bea@example.com',
        GIT_AUTHOR_DATE: date,
        GIT_COMMITTER_DATE: date
      },
      stdio: 'pipe'
    }).toString();
  };
  // Una rama borra lo que la otra cambia después, y al juntarlas se borra.
  git('switch', '-q', '-c', 'borra');
  git('rm', '-q', 'LEEME.md');
  git('commit', '-q', '-m', 'Quita');
  git('switch', '-q', 'main');
  writeFileSync(join(folder, 'LEEME.md'), '# Otra\n');
  git('commit', '-q', '-a', '-m', 'Retoca');
  expect(() => git('merge', '-q', 'borra')).toThrow();
  git('rm', '-q', 'LEEME.md');
  git('commit', '-q', '-m', 'Junta');

  const files = readdirSync(join(folder, '.git'), {
    recursive: true,
    withFileTypes: true
  })
    .filter((entry) => entry.isFile())
    .map((entry): [string, File] => {
      const path = join(entry.parentPath, entry.name);
      return [
        path.slice(folder.length + 1),
        new File([readFileSync(path)], entry.name)
      ];
    });
  const repo = await readRepo(files, () => {});
  const present = new Set<string>();
  for (const { files, fixes = [] } of repo.commits)
    for (const [change, path] of [...fixes, ...files])
      if (change === 'D') present.delete(path);
      else present.add(path);
  const real = git('ls-tree', '-r', '-z', '--name-only', 'HEAD');
  expect([...present].sort()).toEqual(real.split('\0').filter(Boolean).sort());
  expect(repo.commits.at(-1)?.fixes).toEqual([['D', 'LEEME.md']]);

  // Un clon cortado no sabe cuántos commits hay ni cuándo fue el primero.
  const short = info.outputPath('corto');
  git('clone', '-q', '--depth=2', `file://${folder}`, short);
  await withoutPicker(page);
  await page.goto(PAGE);
  await pickFolder(page, short);
  await expect(page.getByText('La historia no está entera')).toBeVisible();
  await expect(fact(page, 'Primer commit')).toHaveCount(0);
  await expect(fact(page, 'Archivos ahora')).toHaveText('40');
});

test('visualizador de Git: la animación recorre la historia', async ({
  page
}, info) => {
  // Buscar los archivos con el ratón tarda.
  test.slow();
  const folder = info.outputPath('demo');
  createRepo(folder);
  await withoutPicker(page);
  await page.setViewportSize({ width: 420, height: 420 });
  await page.addInitScript(() => {
    const counter = Object.assign(window, { draws: 0 });
    const { clear } = WebGL2RenderingContext.prototype;
    WebGL2RenderingContext.prototype.clear = function (...args) {
      counter.draws++;
      clear.apply(this, args);
    };
  });
  await page.goto(PAGE);
  await pickFolder(page, folder);
  const animation = page.getByRole('region', { name: 'Animación' });
  const canvas = animation.getByRole('img');
  const moment = animation.getByRole('slider');
  const current = animation.locator('.commit');
  // Empieza parada, con el repositorio como está ahora. La fusión no cuenta.
  await expect(current).toHaveText('Ana Presenta');
  await expect(moment).toHaveJSProperty('value', '7');

  // Al pasar por encima de un archivo se ve su ruta. Busca uno hasta dar con él.
  const point = (wanted: string) =>
    canvas.evaluate(async (element, path) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      for (let y = 10; y < height; y += 16)
        for (let x = 10; x < width; x += 16) {
          element.dispatchEvent(
            new PointerEvent('pointermove', {
              clientX: left + x,
              clientY: top + y
            })
          );
          // Lo que tarda Angular en escribir la ruta.
          await new Promise(requestAnimationFrame);
          const shown = element.parentElement?.querySelector('.path');
          if (shown?.textContent === path) return true;
        }
      return false;
    }, wanted);
  expect(await point('LEEME.md')).toBe(true);
  await moment.fill('0');
  await expect(current).toHaveText('Ana Empieza');
  await animation.getByRole('button', { name: 'Commit siguiente' }).click();
  await expect(current).toHaveText('Ana Cambia a 2');
  await animation.getByRole('button', { name: 'Commit anterior' }).click();
  await expect(current).toHaveText('Ana Empieza');
  // Más tarde se borra.
  expect(await point('src/datos/1.json')).toBe(true);

  // Se ven los puntos: con azul de TypeScript o gris de JSON sobre blanco.
  await animation.getByLabel('Nombres').uncheck();
  const { pixels } = await readImage(
    page,
    await canvas.screenshot(),
    'image/png'
  );
  let drawn = 0;
  for (let i = 0; i < pixels.length; i += 4) if (pixels[i] < 200) drawn++;
  expect(drawn).toBeGreaterThan(300);

  // Los tipos de archivo son los de ese momento.
  await expect(animation.getByRole('listitem')).toHaveText([
    '.json 40',
    '.ts 1'
  ]);
  await animation.getByLabel('Seguir la acción').check();
  await animation.getByLabel('Velocidad').selectOption('8');
  await animation.getByRole('button', { name: 'Reproducir' }).click();
  await expect(animation.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await expect(current).toHaveText('Ana Presenta');
  await expect(
    animation.getByRole('button', { name: 'Reproducir' })
  ).toBeVisible();
  await expect(animation.getByRole('listitem')).toHaveText([
    '.json 39',
    '.md 1',
    '.ts 1'
  ]);

  // Al acabar deja de dibujar, para no gastar batería.
  const draws = () =>
    page.evaluate(() => (window as unknown as { draws: number }).draws);
  await expect
    .poll(
      async () => {
        const before = await draws();
        await page.waitForTimeout(400);
        return (await draws()) - before;
      },
      // El último autor aún se queda unos segundos.
      { timeout: 20_000 }
    )
    .toBe(0);
});

test('visualizador de Git: pantalla completa y gestos en el móvil', async ({
  browser
}, info) => {
  const folder = info.outputPath('demo');
  createRepo(folder);
  const context = await browser.newContext({
    ...devices['Pixel 7'],
    baseURL: info.project.use.baseURL,
    reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  await withoutPicker(page);
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Rechazar' }).click();
  await pickFolder(page, folder);
  const animation = page.getByRole('region', { name: 'Animación' });
  const canvas = animation.getByRole('img');
  await expect(animation.locator('.commit')).toHaveText('Ana Presenta');
  await animation.getByLabel('Nombres').uncheck();
  await canvas.scrollIntoViewIfNeeded();

  const client = await context.newCDPSession(page);
  type Finger_t = [x: number, y: number];
  const touch = (type: string, ...fingers: Finger_t[]) =>
    client.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints: fingers.map(([x, y], id) => ({ x, y, id }))
    });
  /** Separa los dedos en vertical, que es también como se desplaza la página. */
  const pinch = async () => {
    const box = (await canvas.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await touch('touchStart', [x, y - 20]);
    await touch('touchStart', [x, y - 20], [x, y + 20]);
    for (let by = 30; by <= 120; by += 10)
      await touch('touchMove', [x, y - by], [x, y + by]);
    await touch('touchEnd');
  };
  /** Cuánto se ha pintado: al acercar, los puntos son más grandes. */
  const drawn = async () => {
    await page.waitForTimeout(300);
    const { pixels } = await readImage(
      page,
      await canvas.screenshot(),
      'image/png'
    );
    let count = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i] < 200) count++;
    return count;
  };
  const view = () =>
    page.evaluate(() => [scrollY, visualViewport?.scale].join());

  // Con dos dedos se acerca el dibujo, y no la página.
  const before = await view();
  const far = await drawn();
  await pinch();
  expect(await drawn()).toBeGreaterThan(far * 1.5);
  expect(await view()).toBe(before);

  await animation.getByRole('button', { name: 'Ver todo' }).click();
  await animation
    .getByRole('button', { name: 'Pantalla completa', exact: true })
    .click();
  const exit = animation.getByRole('button', {
    name: 'Salir de pantalla completa'
  });
  await expect(exit).toBeVisible();
  // El dibujo llena la pantalla.
  await expect
    .poll(async () => {
      const box = (await canvas.boundingBox())!;
      const size = await page.evaluate(() => [innerWidth, innerHeight]);
      return box.width === size[0] && box.height === size[1];
    })
    .toBe(true);
  const wide = await drawn();
  await pinch();
  expect(await drawn()).toBeGreaterThan(wide * 1.5);
  // Al reproducir se quitan los controles, y vuelven al tocar.
  await animation.getByLabel('Momento de la historia').fill('0');
  await animation.getByRole('button', { name: 'Reproducir' }).click();
  const box = animation.locator('.box');
  await expect(box).toHaveClass(/is-idle/);
  await touch('touchStart', [200, 300]);
  await touch('touchEnd');
  await expect(box).not.toHaveClass(/is-idle/);
  await exit.click();
  await expect(exit).toHaveCount(0);
  expect((await canvas.boundingBox())!.width).toBeLessThan(400);
  await context.close();
});

test('visualizador de Git: sin WebGL2, lo demás funciona', async ({
  page
}, info) => {
  const folder = info.outputPath('demo');
  createRepo(folder);
  await withoutPicker(page);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: unknown[]
    ) {
      return args[0] === 'webgl2' ? null : Reflect.apply(original, this, args);
    } as typeof original;
  });
  await page.goto(PAGE);
  await pickFolder(page, folder);
  await expect(
    page.getByRole('alert').filter({ hasText: 'hace falta WebGL2' })
  ).toBeVisible();
  await expect(fact(page, 'Commits')).toHaveText('9');
});
