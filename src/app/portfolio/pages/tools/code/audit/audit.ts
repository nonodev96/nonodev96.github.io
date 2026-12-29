/** Junta lo que dice cada proveedor de cada paquete. */
import { type Audited_t, type Dependency_t, SEVERITIES } from './audit.types';
import { isInDepsDev, readProjects, readVersions } from './deps-dev';
import { each, type Provider_t } from './http';
import {
  type Advisory_t,
  findAdvisories,
  readAdvisories,
  summarize
} from './osv';
import { readPackage } from './registries';
import { updateKind } from './versions';

/** Con más paquetes que estos, solo se mira la última versión de los que importan. */
const FEW = 100;

/** `failed`, cuántas consultas han fallado; `all`, que no ha respondido a ninguna. */
export type Failures_t = Partial<Record<Provider_t, number | 'all'>>;

export type Step_t = 'vulnerabilities' | 'advisories' | 'versions' | 'packages';

export interface Progress_t {
  step: Step_t;
  done: number;
  total: number;
}

export interface Report_t {
  packages: Audited_t[];
  failures: Failures_t;
  /** Los que no se han mirado en su registro, para no hacer demasiadas peticiones. */
  pending: string[];
}

export interface File_t {
  name: string;
  dependencies: Dependency_t[];
}

/** Junta los paquetes repetidos entre varios archivos. */
export function mergeFiles(files: File_t[]): Audited_t[] {
  const merged = new Map<string, Audited_t>();
  for (const file of files)
    for (const dependency of file.dependencies) {
      const { ecosystem, name, version, direct, dev, approx } = dependency;
      const key = `${ecosystem} ${name} ${version}`;
      const same = merged.get(key);
      if (!same) {
        merged.set(key, {
          ...dependency,
          key,
          files: [file.name],
          vulnerabilities: [],
          severity: null,
          fix: null,
          licenses: null,
          deprecated: null,
          published: null,
          repository: null,
          latest: null,
          update: null,
          health: null
        });
        continue;
      }
      if (!same.files.includes(file.name)) same.files.push(file.name);
      same.direct ||= direct;
      same.approx &&= approx;
      // Solo es de desarrollo si lo es en todos.
      same.dev &&= dev;
    }
  return [...merged.values()];
}

/** Primero lo más grave; después, lo abandonado y lo atrasado. */
export function sortPackages(packages: Audited_t[]): Audited_t[] {
  const weight = (p: Audited_t) =>
    p.severity
      ? SEVERITIES.indexOf(p.severity)
      : p.deprecated !== null
        ? 10
        : p.update
          ? 11
          : 12;
  return [...packages].sort(
    (a, b) => weight(a) - weight(b) || a.name.localeCompare(b.name)
  );
}

export async function audit(
  files: File_t[],
  signal: AbortSignal,
  onProgress: (progress: Progress_t) => void
): Promise<Report_t> {
  const packages = mergeFiles(files);
  const failures: Failures_t = {};
  const total = packages.length;
  onProgress({ step: 'vulnerabilities', done: 0, total });

  const advisories = async () => {
    try {
      const ids = await findAdvisories(packages, signal);
      const unique = new Set(ids.flat());
      const progress = (done: number) =>
        onProgress({ step: 'advisories', done, total: unique.size });
      const { advisories: known, failed } = unique.size
        ? await readAdvisories(unique, signal, progress)
        : { advisories: new Map<string, Advisory_t>(), failed: 0 };
      if (failed) failures.osv = failed;
      packages.forEach((item, i) => {
        // Un aviso que no se ha podido leer cuenta igual, aunque no se sepa más de él.
        const missing = ids[i].filter((id) => !known.has(id));
        const { notice, ...found } = summarize(item, ids[i], known);
        Object.assign(item, found);
        if (notice) item.deprecated = notice;
        for (const id of missing) {
          item.vulnerabilities.push({
            ids: [id],
            summary: '',
            severity: 'unknown',
            fix: null,
            malicious: id.startsWith('MAL-')
          });
          item.severity ??= 'unknown';
          item.fix = null;
        }
      });
    } catch {
      signal.throwIfAborted();
      failures.osv = 'all';
    }
  };

  const versions = async () => {
    const known = packages.filter(isInDepsDev);
    if (!known.length) return;
    try {
      const found = await readVersions(known, signal);
      known.forEach((item, i) => {
        const info = found[i];
        if (!info) return;
        const { deprecated, ...rest } = info;
        Object.assign(item, rest);
        if (deprecated !== null) item.deprecated ||= deprecated;
      });
    } catch {
      signal.throwIfAborted();
      failures.depsDev = 'all';
    }
  };

  await Promise.all([advisories(), versions()]);

  const isFew = packages.length <= FEW;
  const report: Report_t = { packages, failures, pending: [] };
  const first = packages.filter(
    (p) => isFew || p.direct || p.vulnerabilities.length
  );
  const chosen = new Set(first);
  report.pending = packages.filter((p) => !chosen.has(p)).map((p) => p.key);
  await inspect(report, first, signal, onProgress);
  return report;
}

/** Mira en su registro la última versión de cada paquete y cómo va su proyecto. */
export async function inspect(
  { failures }: Report_t,
  packages: Audited_t[],
  signal: AbortSignal,
  onProgress: (progress: Progress_t) => void
): Promise<void> {
  let failed = 0;
  let done = 0;
  const total = packages.length;
  onProgress({ step: 'packages', done, total });
  // El mismo paquete puede estar con varias versiones, y cada una se pide aparte
  // porque algunos registros dan también lo suyo. El navegador guarda lo repetido.
  await each(packages, async (item) => {
    try {
      const info = await readPackage(item, signal);
      if (info) {
        const { deprecated, latest, ...rest } = info;
        Object.assign(item, rest);
        if (deprecated !== undefined && deprecated !== null)
          item.deprecated ||= deprecated;
        item.latest = latest;
        item.update = latest ? updateKind(item.version, latest) : null;
      }
    } catch {
      signal.throwIfAborted();
      failed++;
    }
    onProgress({ step: 'packages', done: ++done, total });
  });
  if (failed)
    failures.registries =
      failed === total ? 'all' : failed + (Number(failures.registries) || 0);

  const repositories = new Set(
    packages.map((p) => p.repository).filter((r) => r !== null)
  );
  try {
    const projects = await readProjects([...repositories], signal);
    for (const item of packages)
      if (item.repository) item.health = projects.get(item.repository) ?? null;
  } catch {
    signal.throwIfAborted();
    failures.depsDev ??= repositories.size;
  }
}

/** Licencias que obligan a publicar el código propio en algunos casos. */
const COPYLEFT = /\b(A?GPL|SSPL|OSL|EUPL|CC-BY-SA|CC-BY-NC)/i;

/** Si hay que mirarla: es copyleft fuerte, no tiene o no es de las conocidas. */
export function needsReview(licenses: string[] | null): boolean {
  if (!licenses) return false;
  if (!licenses.length) return true;
  return licenses.some(
    (license) =>
      /^non-standard$/i.test(license) ||
      // Con «OR» se puede elegir otra.
      license.split(/\s+OR\s+/).every((option) => COPYLEFT.test(option))
  );
}
