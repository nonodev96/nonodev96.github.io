/**
 * Pasa Lighthouse a una página de cada tipo, sobre la web ya compilada, y falla
 * si alguna no llega a los mínimos de LIMITS.
 *
 * Lighthouse no es una dependencia del proyecto: se descarga al usarlo.
 *
 * Uso: node scripts/lighthouse.mjs [carpeta] [--desktop] [--runs=3] [--out=informes] [/ruta/ ...]
 */
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { serve } from './serve.mjs';

const run = promisify(execFile);

const VERSION = '13.9.1';

/** Una página de cada plantilla. */
const PAGES = [
  '/',
  '/en/',
  '/proyectos/',
  '/charlas/',
  '/blog/',
  '/blog/introduccion-ataques-defensas-ia/',
  '/cv/',
  '/herramientas/',
  '/herramientas/editor-pdf/unir/'
];

/**
 * Mínimos (0-100) y máximos de cada página. El rendimiento va holgado porque
 * depende de lo cargado que esté el equipo; lo demás no varía entre pruebas.
 */
const LIMITS = {
  seo: 100,
  accessibility: 95,
  'best-practices': 95,
  performance: 70,
  cls: 0.1
};

async function lighthouse(url, desktop, dir) {
  const out = join(dir, `${Date.now()}.json`);
  const args = [
    url,
    '--quiet',
    '--output=json',
    `--output-path=${out}`,
    '--only-categories=performance,accessibility,best-practices,seo',
    // Sin Google Tag Manager: se mide la web, no un servicio externo.
    '--blocked-url-patterns=*googletagmanager.com*',
    '--chrome-flags=--headless=new --no-sandbox',
    ...(desktop ? ['--preset=desktop'] : [])
  ];
  const [command, ...prefix] = process.env.LIGHTHOUSE
    ? [process.env.LIGHTHOUSE]
    : ['pnpm', 'dlx', `lighthouse@${VERSION}`];
  await run(command, [...prefix, ...args], { maxBuffer: 1e8 });
  return JSON.parse(await readFile(out, 'utf8'));
}

function summary(report) {
  const score = (key) => Math.round((report.categories[key].score ?? 0) * 100);
  const value = (key) => report.audits[key]?.numericValue ?? 0;
  return {
    performance: score('performance'),
    accessibility: score('accessibility'),
    'best-practices': score('best-practices'),
    seo: score('seo'),
    lcp: Math.round(value('largest-contentful-paint')),
    tbt: Math.round(value('total-blocking-time')),
    cls: Number(value('cumulative-layout-shift').toFixed(3)),
    kb: Math.round(value('total-byte-weight') / 1024),
    failed: Object.values(report.audits)
      .filter((a) => a.score === 0 && a.scoreDisplayMode === 'binary')
      .map((a) => a.id)
  };
}

const args = process.argv.slice(2);
const option = (name) =>
  args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const paths = args.filter((a) => /^\/.*\/$|^\/$/.test(a));
const root =
  args.find((a) => !a.startsWith('--') && !paths.includes(a)) ??
  'dist/nonodev96/browser';
const desktop = args.includes('--desktop');
const runs = Number(option('runs') ?? 1);

const server = await serve(root);
const origin = `http://127.0.0.1:${server.address().port}`;
const temp = await mkdtemp(join(tmpdir(), 'lighthouse-'));
const results = {};
const errors = [];
for (const path of paths.length ? paths : PAGES) {
  const reports = [];
  for (let i = 0; i < runs; i++) {
    reports.push(
      summary(await lighthouse(encodeURI(origin + path), desktop, temp))
    );
  }
  // De varias pruebas cuenta la del medio, para que una lenta no decida.
  reports.sort((a, b) => a.performance - b.performance);
  const result = reports[Math.floor((runs - 1) / 2)];
  results[path] = result;
  for (const [key, limit] of Object.entries(LIMITS)) {
    const ok = key === 'cls' ? result.cls <= limit : result[key] >= limit;
    if (!ok) errors.push(`${path}: ${key} ${result[key]} (límite ${limit})`);
  }
  console.log(path, JSON.stringify(result));
}
server.close();

const out = option('out');
if (out) {
  await mkdir(out, { recursive: true });
  const name = desktop ? 'escritorio' : 'movil';
  await writeFile(
    join(out, `lighthouse-${name}.json`),
    JSON.stringify(results, null, 2)
  );
}
if (errors.length) {
  console.error(
    `\nLighthouse: ${errors.length} por debajo del límite\n- ${errors.join('\n- ')}`
  );
  process.exitCode = 1;
} else {
  console.log('\nLighthouse: todas las páginas cumplen');
}
