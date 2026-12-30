import type { Page, Route } from '@playwright/test';

import { downloaded, expect, test } from './test';

const PAGE = '/herramientas/code-studio/auditor-paquetes/';
const CORS = { 'access-control-allow-origin': '*' };

/** Los avisos que conoce el OSV de mentira. */
const ADVISORIES: Record<string, object> = {
  'GHSA-aaaa': {
    id: 'GHSA-aaaa',
    summary: 'Ejecuta código ajeno',
    aliases: ['CVE-2026-1'],
    database_specific: { severity: 'HIGH' },
    affected: [
      {
        package: { name: 'lodash', ecosystem: 'npm' },
        ranges: [
          {
            type: 'SEMVER',
            events: [
              { introduced: '0' },
              { fixed: '4.17.21' },
              { introduced: '4.18.0' },
              { fixed: '4.18.2' }
            ]
          }
        ]
      }
    ]
  },
  // Dice lo mismo que el anterior, con otro nombre.
  'OTRO-1': {
    id: 'OTRO-1',
    aliases: ['CVE-2026-1'],
    affected: [
      {
        package: { name: 'lodash', ecosystem: 'npm' },
        ranges: [
          {
            type: 'SEMVER',
            events: [{ introduced: '0' }, { fixed: '4.17.21' }]
          }
        ]
      }
    ]
  },
  'GHSA-bbbb': {
    id: 'GHSA-bbbb',
    summary: 'Se queda colgado',
    severity: [
      { score: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:N/A:L', type: 'CVSS_V3' }
    ],
    affected: [
      {
        package: { name: 'lodash', ecosystem: 'npm' },
        // La que lo corrige tiene el fallo de antes: hay que ir a la 4.18.2.
        ranges: [
          {
            type: 'SEMVER',
            events: [{ introduced: '4.0.0' }, { fixed: '4.18.0' }]
          }
        ]
      }
    ]
  },
  'GHSA-cccc': {
    id: 'GHSA-cccc',
    summary: 'Lee archivos',
    severity: [
      { score: 'CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H', type: 'CVSS_V3' }
    ],
    affected: [
      {
        package: { name: 'Django', ecosystem: 'PyPI' },
        ranges: [
          { type: 'ECOSYSTEM', events: [{ introduced: '0' }, { fixed: '4.2' }] }
        ]
      }
    ]
  },
  'RUSTSEC-1': {
    id: 'RUSTSEC-1',
    summary: 'viejo is unmaintained',
    affected: [
      {
        package: { name: 'viejo', ecosystem: 'crates.io' },
        database_specific: { informational: 'unmaintained' },
        ranges: [{ type: 'SEMVER', events: [{ introduced: '0.0.0-0' }] }]
      }
    ]
  }
};
const AFFECTED: Record<string, string[]> = {
  lodash: ['GHSA-aaaa', 'OTRO-1', 'GHSA-bbbb'],
  django: ['GHSA-cccc'],
  viejo: ['RUSTSEC-1']
};
const LATEST: Record<string, string> = { lodash: '4.18.2', sano: '1.0.0' };

interface Query_t {
  package: { ecosystem: string; name: string };
  version: string;
  page_token?: string;
}

interface Seen_t {
  /** Los nombres de los paquetes que se han enviado. */
  names: Set<string>;
  bodies: string[];
}

/** Hace de OSV.dev, deps.dev y los registros. */
async function fakeProviders(page: Page): Promise<Seen_t> {
  const seen: Seen_t = { names: new Set(), bodies: [] };
  const answer = (route: Route, json: unknown) =>
    route.fulfill({ headers: CORS, json });
  await page.route('https://api.osv.dev/**', (route) => {
    const { pathname } = new URL(route.request().url());
    if (!pathname.endsWith('/querybatch'))
      return answer(route, ADVISORIES[pathname.split('/').at(-1)!]);
    const body = route.request().postData()!;
    seen.bodies.push(body);
    return answer(route, {
      results: JSON.parse(body).queries.map((query: Query_t) => {
        const { name } = query.package;
        seen.names.add(name);
        const ids = AFFECTED[name];
        if (!ids) return {};
        // El primero en una página y los demás en la siguiente.
        return query.page_token
          ? { vulns: ids.slice(1).map((id) => ({ id })) }
          : {
              vulns: [{ id: ids[0] }],
              ...(ids.length > 1 ? { next_page_token: 'sigue' } : {})
            };
      })
    });
  });
  await page.route('https://api.deps.dev/**', (route) => {
    // Rechaza las peticiones previas del navegador, como el de verdad.
    if (route.request().method() === 'OPTIONS')
      return route.fulfill({ status: 400, headers: CORS });
    const { pathname } = new URL(route.request().url());
    const requests = JSON.parse(route.request().postData() ?? '{}').requests;
    if (pathname.endsWith('/versionbatch'))
      return answer(route, {
        responses: requests.map(
          ({ versionKey }: { versionKey: { name: string } }) => ({
            version: {
              licenses: [versionKey.name === 'copia' ? 'GPL-3.0-only' : 'MIT'],
              isDeprecated: false,
              publishedAt: '2024-05-06T00:00:00Z',
              relatedProjects: [
                {
                  projectKey: { id: `github.com/ana/${versionKey.name}` },
                  relationType: 'SOURCE_REPO'
                }
              ]
            }
          })
        )
      });
    if (pathname.endsWith('/projectbatch'))
      return answer(route, {
        responses: requests.map((request: object) => ({
          request,
          project: {
            starsCount: 1234,
            scorecard: {
              overallScore: 6.5,
              checks: [{ name: 'Maintained', score: 0 }]
            }
          }
        }))
      });
    return answer(route, {
      versions: [
        { versionKey: { version: '6.0rc1' }, isDefault: true },
        { versionKey: { version: '5.2' } },
        { versionKey: { version: '3.2' } }
      ]
    });
  });
  await page.route('https://registry.npmjs.org/**', (route) => {
    const name = new URL(route.request().url()).pathname.split('/')[1];
    return answer(route, { version: LATEST[name] ?? '1.0.0' });
  });
  return seen;
}

const LOCK = JSON.stringify({
  lockfileVersion: 3,
  packages: {
    '': { dependencies: { lodash: '^4.0.0' }, devDependencies: { copia: '1' } },
    'node_modules/lodash': { version: '4.17.15' },
    'node_modules/copia': { version: '1.0.0', dev: true },
    'node_modules/sano': { version: '1.0.0' },
    'node_modules/@empresa/secreto': {
      version: '1.0.0',
      resolved: 'https://npm.empresa.example/secreto.tgz'
    }
  }
});

const file = (name: string, text: string) => ({
  name,
  mimeType: 'text/plain',
  buffer: Buffer.from(text)
});
const item = (page: Page, name: string) =>
  page.locator('.packages > li').filter({
    has: page.locator('.name', { hasText: new RegExp(`^${name}$`) })
  });

test('auditor de paquetes: mezcla archivos de varios lenguajes y proveedores', async ({
  page
}) => {
  const seen = await fakeProviders(page);
  await page.goto(PAGE);
  await page
    .locator('input[type=file]')
    .setInputFiles([
      file('package-lock.json', LOCK),
      file('requirements.txt', 'Django==3.2 # web\nsin-version\n-e .\n'),
      file(
        'Cargo.lock',
        '[[package]]\nname = "viejo"\nversion = "0.1.0"\nsource = "registry+https://github.com/rust-lang/crates.io-index"\n'
      ),
      file('notas.md', 'Nada que ver')
    ]);
  const files = page.locator('.files li');
  await expect(files).toHaveCount(4);
  await expect(files.nth(0)).toContainText('3 paquetes. 1 no se consulta');
  await expect(files.nth(1)).toContainText('1 no dice su versión');
  await expect(files.nth(3)).toContainText('no reconozco el formato');
  // Hasta que se pulsa el botón no se envía nada.
  expect(seen.bodies).toEqual([]);
  await page.getByRole('button', { name: 'Auditar', exact: true }).click();

  await expect(page.locator('.summary')).toHaveText(
    '2 de 5 paquetes con vulnerabilidades conocidas.'
  );
  // El de un registro privado no sale del navegador.
  expect([...seen.names].sort()).toEqual([
    'copia',
    'django',
    'lodash',
    'sano',
    'viejo'
  ]);
  expect(seen.bodies.join()).not.toContain('secreto');

  // Primero el más grave. Sin etiqueta, la gravedad sale del vector CVSS.
  await expect(page.locator('.packages .name')).toHaveText([
    'django',
    'lodash'
  ]);
  await expect(item(page, 'django')).toContainText('Crítica');
  await expect(item(page, 'django')).toContainText('Actualiza a 4.2');

  // Dos avisos de lo mismo cuentan como uno.
  const lodash = item(page, 'lodash');
  await expect(lodash.locator('summary')).toContainText('Alta · 2');
  await expect(lodash.locator('summary')).toContainText('Actualiza a 4.18.2');
  await lodash.locator('summary').click();
  await expect(lodash.locator('.flaws li')).toHaveCount(2);
  await expect(lodash.locator('.flaws li').first()).toContainText(
    'Corregida en 4.17.21. GHSA-aaaa CVE-2026-1 OTRO-1'
  );
  await expect(lodash.locator('.flaws li').last()).toContainText('Media');
  await expect(lodash.locator('.facts')).toContainText('6,5 de 10');
  await expect(lodash.locator('.facts')).toContainText('Lo pide tu proyecto');

  await page.getByRole('button', { name: 'Abandonados (1)' }).click();
  await expect(page.locator('.packages .name')).toHaveText(['viejo']);
  await page.getByRole('button', { name: 'Licencias a revisar (1)' }).click();
  await expect(page.locator('.packages .name')).toHaveText(['copia']);
  await page.getByLabel('Sin los de desarrollo').check();
  await expect(page.locator('.packages')).toContainText('No hay ninguno');
  // La última de Django es una versión previa: se propone la estable.
  await page.getByRole('button', { name: /^Con versión nueva/ }).click();
  await expect(item(page, 'django')).toHaveCount(1);
  await page.getByRole('button', { name: /^Todos/ }).click();
  await page.getByLabel('Buscar por nombre').fill('DJAN');
  await expect(page.locator('.packages .name')).toHaveText(['django']);
  await item(page, 'django').locator('summary').click();
  await expect(item(page, 'django')).toContainText('5.2 (cambio mayor)');

  const csv = await downloaded(page, () =>
    page.getByRole('button', { name: 'Descargar CSV' }).click()
  );
  expect(csv.name).toBe('auditoria.csv');
  expect(csv.data.toString()).toContain(
    'PyPI,django,3.2,Crítica,GHSA-cccc,4.2'
  );
});

test('auditor de paquetes: avisa si un proveedor no responde', async ({
  page,
  consoleErrors
}) => {
  await fakeProviders(page);
  await page.route('https://api.osv.dev/**', (route) =>
    route.fulfill({ status: 403, headers: CORS })
  );
  await page.goto(PAGE);
  await page.getByRole('button', { name: 'Auditar', exact: true }).click();
  await expect(page.locator('#audit-error')).toContainText('Abre o pega');

  await page.locator('#audit-text').fill('pkg:npm/lodash@4.17.15');
  await page.getByRole('button', { name: 'Auditar', exact: true }).click();
  // No debe parecer que no hay vulnerabilidades.
  await expect(page.locator('.failures')).toContainText('OSV.dev no responde');
  await expect(page.locator('.summary')).toContainText('No se han podido');
  await expect(item(page, 'lodash')).toContainText('Hay 4.18.2');
  expect(consoleErrors.splice(0).every((e) => e.includes('403'))).toBe(true);
});

/** Hace de GitHub con un repositorio de varios proyectos. Devuelve lo que se pide. */
async function fakeGithub(
  page: Page,
  isPrivate = false,
  texts: Record<string, string> = {
    'package-lock.json': LOCK,
    'api/requirements.txt': 'Django==3.2\n',
    'app/Gemfile': 'gem "rack", "~> 2.0"\n'
  }
) {
  const seen: { url: string; token?: string }[] = [];
  const headers = { ...CORS, 'access-control-allow-headers': 'authorization' };
  await page.route(
    /^https:\/\/(api\.github|raw\.githubusercontent)\.com\//,
    (route) => {
      const request = route.request();
      if (request.method() === 'OPTIONS')
        return route.fulfill({ status: 204, headers });
      const url = decodeURIComponent(request.url());
      seen.push({ url, token: request.headers()['authorization'] });
      if (url.endsWith('/repos/ana/demo'))
        return route.fulfill({ headers, json: { private: isPrivate } });
      if (/\/git\/trees\/(HEAD|mejora\/uno)\?/.test(url))
        return route.fulfill({
          headers,
          json: {
            truncated: false,
            tree: [
              ...Object.keys(texts),
              // Los cubre el de bloqueo de la raíz, o son de otros.
              ...(texts['package-lock.json']
                ? ['package.json', 'web/package.json']
                : []),
              'node_modules/x/package.json',
              'README.md'
            ].map((path) => ({ path, type: 'blob' }))
          }
        });
      const path = Object.keys(texts).find((name) =>
        url.replace(/\?.*$/, '').endsWith(`/${name}`)
      );
      return path
        ? route.fulfill({ headers, body: texts[path] })
        : route.fulfill({ status: 404, headers });
    }
  );
  return seen;
}

test('auditor de paquetes: lee los archivos de un repositorio con su enlace', async ({
  page,
  consoleErrors
}) => {
  await fakeProviders(page);
  const seen = await fakeGithub(page);
  await page.goto(PAGE);
  const address = page.locator('#audit-repo');
  const start = page.getByRole('button', { name: 'Auditar repositorio' });
  const names = page.locator('.files strong');
  await address.fill('https://github.com/ana/demo');
  await start.click();
  await expect(page.locator('.summary')).toHaveText(
    '2 de 5 paquetes con vulnerabilidades conocidas.'
  );
  await expect(names).toHaveText([
    'package-lock.json',
    'api/requirements.txt',
    'app/Gemfile'
  ]);
  // La lista gasta una petición de la API; los archivos, ninguna.
  expect(seen.filter(({ url }) => url.includes('//api.'))).toHaveLength(1);

  // Una carpeta de una rama con barras. Lo del repositorio anterior se quita.
  await address.fill('github.com/ana/demo/tree/mejora/uno/api');
  await start.click();
  await expect(names).toHaveText(['api/requirements.txt']);
  await expect(page.locator('.packages .name')).toHaveText(['django']);
  expect(seen.at(-1)?.url).toContain('/ana/demo/mejora/uno/api/');

  const error = page.locator('#audit-repo-error');
  await address.fill('https://gitlab.com/ana/demo');
  await start.click();
  await expect(error).toContainText('Escribe la dirección');
  await address.fill('ana/demo/tree/otra');
  await start.click();
  await expect(error).toContainText('no encuentra el repositorio');
  // Las ramas que no existen.
  expect(consoleErrors.splice(0).every((e) => e.includes('404'))).toBe(true);
});

test('auditor de paquetes: un proyecto de Android reparte las versiones en varios archivos', async ({
  page
}) => {
  await fakeProviders(page);
  await fakeGithub(page, false, {
    'android/settings.gradle': "include ':app'\n",
    'android/gradle.properties': 'org.gradle.daemon=true\nwebVersion=1.14.0\n',
    'android/variables.gradle':
      "ext {\n  minSdkVersion = 24\n  coreVersion = '1.17.0'\n  junitVersion = '4.13.2'\n}\n",
    'android/app/build.gradle':
      'dependencies {\n  implementation "androidx.core:core:$coreVersion"\n  implementation "androidx.webkit:webkit:${webVersion}"\n  testImplementation "junit:junit:${rootProject.ext.junitVersion}"\n  implementation project(\':otro\')\n}\n'
  });
  await page.goto(PAGE);
  await page.locator('#audit-repo').fill('ana/demo');
  await page.getByRole('button', { name: 'Auditar repositorio' }).click();
  await expect(page.locator('.packages .name')).toHaveText([
    'androidx.core:core',
    'androidx.webkit:webkit',
    'junit:junit'
  ]);
  await expect(page.locator('.packages .version')).toHaveText([
    '1.17.0',
    '1.14.0',
    '4.13.2'
  ]);
  // Los que no tienen dependencias no salen como si fallaran.
  await expect(page.locator('.files li')).toHaveText([
    /^android\/app\/build.gradle\s*3 paquetes\./
  ]);
});

test('auditor de paquetes: con token lee los repositorios privados', async ({
  page
}) => {
  await fakeProviders(page);
  const seen = await fakeGithub(page, true);
  await page.addInitScript(() =>
    localStorage.setItem('nn-github-token', 'secreto')
  );
  await page.goto(PAGE);
  await page.locator('#audit-repo').fill('ana/demo');
  await page.getByRole('button', { name: 'Auditar repositorio' }).click();
  await expect(page.locator('.files li')).toHaveCount(3);
  await expect(page.locator('.summary')).toBeVisible();
  expect(seen.every(({ token }) => token === 'Bearer secreto')).toBe(true);
  expect(seen.some(({ url }) => url.includes('//raw.'))).toBe(false);
});

/** El formato que se reconoce al pegarlo y los paquetes que se consultan. */
const PASTED: [format: string, text: string, packages: string[]][] = [
  [
    'pnpm-lock.yaml',
    "lockfileVersion: '9.0'\nimporters:\n  .:\n    dependencies:\n      a:\n        specifier: ^1\n        version: 1.2.0(b@2.0.0)\npackages:\n  a@1.2.0:\n    resolution: {integrity: x}\n  '@x/b@2.0.0':\n    resolution: {integrity: x}\n",
    ['npm @x/b 2.0.0', 'npm a 1.2.0']
  ],
  [
    'yarn.lock',
    '# yarn lockfile v1\n\n\n"@x/a@^1.0.0", "@x/a@^1.1.0":\n  version "1.2.0"\n  resolved "https://registry.yarnpkg.com/a.tgz"\n\nb@2:\n  version "2.0.0"\n',
    ['npm @x/a 1.2.0', 'npm b 2.0.0']
  ],
  [
    'bun.lock',
    '{\n"lockfileVersion": 1,\n"workspaces": {"": {"dependencies": {"a": "1"},},},\n"packages": {"a": ["a@1.0.0", "", {}, "sha"],}\n}',
    ['npm a 1.0.0']
  ],
  [
    'package.json',
    '{"dependencies":{"a":"^1.2","b":"file:../b","c":"npm:real@~2.0.0","d":"*"}}',
    ['npm a 1.2.0', 'npm real 2.0.0']
  ],
  [
    'pyproject.toml',
    '[project]\nname = "x"\ndependencies = ["Mi_Paquete[extra]<3,>=2.1", "otro"]\n',
    ['PyPI mi-paquete 2.1']
  ],
  [
    'poetry.lock, uv.lock',
    '[[package]]\nname = "x"\nversion = "1.0"\nsource = { virtual = "." }\n\n[[package]]\nname = "a"\nversion = "2.0"\nsource = { registry = "https://pypi.org/simple" }\n',
    ['PyPI a 2.0']
  ],
  [
    'Cargo.toml',
    '[package]\nname = "x"\n[dependencies]\na = "1.2"\nb = { path = "../b" }\n',
    ['crates.io a 1.2.0']
  ],
  [
    'go.mod',
    'module demo\n\ngo 1.21\n\nrequire (\n\tgithub.com/A/a v1.0.0\n\tgolang.org/x/b v0.1.0 // indirect\n)\n\nreplace golang.org/x/b => golang.org/x/b v0.2.0\n',
    ['Go github.com/A/a v1.0.0', 'Go golang.org/x/b v0.2.0']
  ],
  [
    'pom.xml',
    '<project><modelVersion>4.0.0</modelVersion><properties><v>1.5</v></properties><dependencies><dependency><groupId>org.a</groupId><artifactId>b</artifactId><version>${v}</version></dependency></dependencies></project>',
    ['Maven org.a:b 1.5']
  ],
  [
    'build.gradle',
    'dependencies {\n  implementation("org.a:b:1.0")\n  // implementation("org.a:c:1.0")\n}\n',
    ['Maven org.a:b 1.0']
  ],
  [
    '.csproj',
    '<Project><ItemGroup><PackageReference Include="A.B" Version="1.0.0" /></ItemGroup></Project>',
    ['NuGet A.B 1.0.0']
  ],
  [
    'Gemfile.lock',
    'GEM\n  remote: https://rubygems.org/\n  specs:\n    a (1.0-x86_64-linux)\n      b (>= 1)\n    b (2.0)\n\nDEPENDENCIES\n  a\n',
    ['RubyGems a 1.0', 'RubyGems b 2.0']
  ],
  [
    'composer.lock',
    '{"content-hash":"x","packages":[{"name":"a/b","version":"v1.0.0"}],"packages-dev":[]}',
    ['Packagist a/b v1.0.0']
  ],
  [
    'pubspec.lock',
    'packages:\n  a:\n    dependency: "direct main"\n    source: hosted\n    version: "1.0.0"\nsdks:\n  dart: ">=3.0.0"\n',
    ['Pub a 1.0.0']
  ],
  [
    'mix.lock',
    '%{\n  "a": {:hex, :a, "1.0.0", "x", [:mix], [], "hexpm", "y"},\n}\n',
    ['Hex a 1.0.0']
  ],
  [
    'Gemfile',
    'source "https://rubygems.org"\ngem "a", "~> 1.2"\ngem "b", path: "../b"\n',
    ['RubyGems a 1.2']
  ],
  [
    'pubspec.yaml',
    'name: x\nenvironment:\n  sdk: ^3.0.0\ndependencies:\n  a: ^1.0.0\n  flutter:\n    sdk: flutter\n',
    ['Pub a 1.0.0']
  ],
  [
    'mix.exs',
    'defmodule X do\n  use Mix.Project\n  defp deps do\n    [{:a, "~> 1.0", only: :dev}, {:b, path: "../b"}]\n  end\nend\n',
    ['Hex a 1.0']
  ],
  ['Pipfile', '[packages]\na = "==1.0"\nb = "*"\n', ['PyPI a 1.0']],
  [
    'SBOM',
    '{"bomFormat":"CycloneDX","components":[{"purl":"pkg:npm/%40x/a@1.0.0"},{"purl":"pkg:maven/org.a/b@2.0?type=jar"}]}',
    ['Maven org.a:b 2.0', 'npm @x/a 1.0.0']
  ]
];

test('auditor de paquetes: reconoce los archivos de cada gestor', async ({
  page
}) => {
  const bodies: string[] = [];
  // Aquí solo importa qué se consulta.
  await page.route(/^https:\/\/(?!127)/, (route) => {
    const body = route.request().postData();
    const url = route.request().url();
    if (!url.endsWith('/querybatch'))
      return url.endsWith('batch')
        ? route.fulfill({
            headers: CORS,
            json: { responses: JSON.parse(body!).requests.map(() => ({})) }
          })
        : route.fulfill({ headers: CORS, json: null });
    bodies.push(body!);
    return route.fulfill({
      headers: CORS,
      json: { results: JSON.parse(body!).queries.map(() => ({})) }
    });
  });
  await page.goto(PAGE);
  for (const [format, text, packages] of PASTED) {
    await page.locator('#audit-text').fill(text);
    await page.getByRole('button', { name: 'Auditar', exact: true }).click();
    await expect(page.locator('.paste .note')).toContainText(`${format}: `);
    await expect(page.locator('.summary')).toBeVisible();
    const queries = JSON.parse(bodies.pop()!).queries.map(
      (q: Query_t) => `${q.package.ecosystem} ${q.package.name} ${q.version}`
    );
    expect(queries.sort(), format).toEqual(packages);
  }
});
