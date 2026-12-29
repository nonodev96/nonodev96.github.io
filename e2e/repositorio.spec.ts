import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';

import { expect, readImage, test } from './test';

const PAGE = '/herramientas/code-studio/visualizador-git/';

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
    parents: sha === 'c3' ? [{}, {}] : [{}]
  }));
  const seen: string[] = [];
  await page.route('https://api.github.com/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    seen.push(path);
    const answers: Record<string, unknown> = {
      '/repos/ana/demo': { default_branch: 'main' },
      '/repos/ana/demo/commits': commits,
      '/repos/ana/demo/git/trees/main': {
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

test('visualizador de Git: la animación recorre la historia', async ({
  page
}, info) => {
  // Buscar los archivos con el ratón tarda.
  test.slow();
  const folder = info.outputPath('demo');
  createRepo(folder);
  await withoutPicker(page);
  await page.setViewportSize({ width: 420, height: 420 });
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

  await animation.getByLabel('Velocidad').selectOption('8');
  await animation.getByRole('button', { name: 'Reproducir' }).click();
  await expect(animation.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await expect(current).toHaveText('Ana Presenta');
  await expect(
    animation.getByRole('button', { name: 'Reproducir' })
  ).toBeVisible();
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
