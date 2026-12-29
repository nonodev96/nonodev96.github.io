/**
 * Vulnerabilidades de OSV.dev, que junta los avisos de GitHub, PyPA, RustSec, Go y
 * los de paquetes maliciosos. https://google.github.io/osv.dev/api/
 */
import {
  type Dependency_t,
  SEVERITIES,
  type Severity_t,
  type Vulnerability_t
} from './audit.types';
import { chunks, each, fetchJson } from './http';
import { cvss3, fromLabel, fromScore } from './severity';
import { compareVersions } from './versions';

const API = 'https://api.osv.dev/v1';
/** Lo que admite cada consulta. */
const MAX_QUERIES = 1000;

interface Event_t {
  introduced?: string;
  fixed?: string;
  last_affected?: string;
}

interface Affected_t {
  package?: { name: string; ecosystem: string };
  ranges?: { type: string; events: Event_t[] }[];
  severity?: { score: string }[];
  database_specific?: { informational?: string | null };
}

export interface Advisory_t {
  id: string;
  summary?: string;
  details?: string;
  aliases?: string[];
  withdrawn?: string;
  severity?: { score: string }[];
  database_specific?: { severity?: string };
  affected?: Affected_t[];
}

interface Batch_t {
  results: { vulns?: { id: string }[]; next_page_token?: string }[];
}

/** Los avisos ya leídos, para la siguiente vez que se audite. */
const read = new Map<string, Advisory_t>();

/** Los identificadores de los avisos de cada paquete, en el mismo orden. */
export async function findAdvisories(
  dependencies: Dependency_t[],
  signal: AbortSignal
): Promise<string[][]> {
  const found = dependencies.map((): string[] => []);
  let pending = dependencies.map(({ ecosystem, name, version }, index) => ({
    index,
    query: { package: { ecosystem, name }, version } as Record<string, unknown>
  }));
  // Lo que no cabe en una respuesta llega en la siguiente.
  while (pending.length) {
    const next: typeof pending = [];
    for (const part of chunks(pending, MAX_QUERIES)) {
      const answer = await fetchJson<Batch_t>(`${API}/querybatch`, signal, {
        queries: part.map(({ query }) => query)
      });
      if (answer?.results?.length !== part.length)
        throw new Error('osv: respuesta incompleta');
      answer.results.forEach((result, i) => {
        const { index, query } = part[i];
        found[index].push(...(result.vulns ?? []).map(({ id }) => id));
        if (result.next_page_token)
          next.push({
            index,
            query: { ...query, page_token: result.next_page_token }
          });
      });
    }
    pending = next;
  }
  return found;
}

/** Lee los avisos. Devuelve los que tiene y cuántos no se han podido leer. */
export async function readAdvisories(
  ids: Set<string>,
  signal: AbortSignal,
  onProgress: (done: number) => void
): Promise<{ advisories: Map<string, Advisory_t>; failed: number }> {
  let failed = 0;
  let done = 0;
  await each(ids, async (id) => {
    if (!read.has(id))
      try {
        const advisory = await fetchJson<Advisory_t>(
          `${API}/vulns/${encodeURIComponent(id)}`,
          signal
        );
        if (advisory) read.set(id, advisory);
        else failed++;
      } catch {
        signal.throwIfAborted();
        failed++;
      }
    onProgress(++done);
  });
  return { advisories: read, failed };
}

const sameName = (a: string, b: string, ecosystem: string) => {
  const clean = (name: string) =>
    ecosystem === 'PyPI'
      ? name.toLowerCase().replace(/[-_.]+/g, '-')
      : ecosystem === 'NuGet' || ecosystem === 'Packagist'
        ? name.toLowerCase()
        : name;
  return clean(a) === clean(b);
};

const affectedOf = (advisory: Advisory_t, { ecosystem, name }: Dependency_t) =>
  (advisory.affected ?? []).filter(
    ({ package: p }) =>
      p &&
      p.ecosystem.split(':')[0] === ecosystem &&
      sameName(p.name, name, ecosystem)
  );

/** Los tramos con el fallo: desde una versión hasta la que lo corrige, si la hay. */
function spans(advisories: Advisory_t[], dependency: Dependency_t) {
  const result: { from: string; to: string | null; last: string | null }[] = [];
  for (const advisory of advisories)
    for (const { ranges } of affectedOf(advisory, dependency))
      for (const { type, events } of ranges ?? []) {
        if (type === 'GIT') continue;
        let from: string | null = null;
        for (const event of events) {
          if (event.introduced !== undefined) {
            if (from !== null) result.push({ from, to: null, last: null });
            from = event.introduced;
          } else if (from !== null) {
            result.push({
              from,
              to: event.fixed ?? null,
              last: event.last_affected ?? null
            });
            from = null;
          }
        }
        if (from !== null) result.push({ from, to: null, last: null });
      }
  return result;
}

type Span_t = ReturnType<typeof spans>[number];

const isInside = (version: string, { from, to, last }: Span_t) =>
  (from === '0' || compareVersions(version, from) >= 0) &&
  (to === null || compareVersions(version, to) < 0) &&
  (last === null || compareVersions(version, last) <= 0);

/** La primera versión posterior a la dada que está fuera de todos los tramos. */
function firstFixed(version: string, list: Span_t[]): string | null {
  let current = version;
  // Al salir de un tramo se puede caer en otro.
  for (let i = 0; i <= list.length; i++) {
    const inside = list.filter((span) => isInside(current, span));
    if (!inside.length) return current === version ? null : current;
    const exits = inside.map(({ to }) => to);
    if (exits.includes(null)) return null;
    // Guava tiene cada versión dos veces, -jre y -android: mejor la del mismo tipo.
    const kind = /-[a-z]+$/.exec(version)?.[0] ?? '';
    current = (exits as string[]).reduce((a, b) => {
      const order = compareVersions(a, b);
      return order > 0 || (!order && a.endsWith(kind)) ? a : b;
    });
  }
  return null;
}

const rank = (severity: Severity_t) => SEVERITIES.indexOf(severity);

export const worst = (list: Severity_t[]): Severity_t | null =>
  list.length ? list.reduce((a, b) => (rank(a) <= rank(b) ? a : b)) : null;

function severityOf(advisory: Advisory_t, dependency: Dependency_t) {
  if (advisory.id.startsWith('MAL-')) return 'critical';
  const label = fromLabel(advisory.database_specific?.severity);
  if (label) return label;
  const vectors = [
    ...(advisory.severity ?? []),
    ...affectedOf(advisory, dependency).flatMap((a) => a.severity ?? [])
  ];
  const scores = vectors
    .map(({ score }) => cvss3(score))
    .filter((score) => score !== null);
  return scores.length ? fromScore(Math.max(...scores)) : 'unknown';
}

/** Los de GitHub primero, que son los que más cuentan. */
const ORDER = [/^MAL-/, /^GHSA-/, /^CVE-/];
const orderOf = (id: string) => {
  const index = ORDER.findIndex((prefix) => prefix.test(id));
  return index < 0 ? ORDER.length : index;
};

/** Junta los avisos que hablan de lo mismo, que se citan unos a otros. */
function groupAliases(advisories: Advisory_t[]): Advisory_t[][] {
  let groups: { ids: Set<string>; items: Advisory_t[] }[] = [];
  for (const advisory of advisories) {
    const ids = new Set([advisory.id, ...(advisory.aliases ?? [])]);
    const same = groups.filter((group) =>
      [...ids].some((id) => group.ids.has(id))
    );
    groups = groups.filter((group) => !same.includes(group));
    for (const group of same) for (const id of group.ids) ids.add(id);
    groups.push({
      ids,
      items: [...same.flatMap((group) => group.items), advisory]
    });
  }
  return groups.map(({ items }) => items);
}

const summaryOf = ({ summary, details }: Advisory_t) =>
  summary || (details ?? '').split(/\n\s*\n/)[0].slice(0, 300);

export interface Findings_t {
  vulnerabilities: Vulnerability_t[];
  severity: Severity_t | null;
  fix: string | null;
  /** Un aviso de que ya nadie lo mantiene, que no es una vulnerabilidad. */
  notice: string | null;
}

export function summarize(
  dependency: Dependency_t,
  ids: string[],
  advisories: Map<string, Advisory_t>
): Findings_t {
  const known = ids
    .map((id) => advisories.get(id))
    .filter((advisory) => advisory && !advisory.withdrawn) as Advisory_t[];
  const isNotice = (advisory: Advisory_t) =>
    affectedOf(advisory, dependency).some(
      ({ database_specific: d }) => d?.informational === 'unmaintained'
    );
  const flaws = known.filter((advisory) => !isNotice(advisory));
  const vulnerabilities = groupAliases(flaws)
    .map((group): Vulnerability_t => {
      const sorted = [...group].sort((a, b) => orderOf(a.id) - orderOf(b.id));
      const aliases = sorted.flatMap(({ id, aliases: a }) => [
        id,
        ...(a ?? []).filter((alias) => alias.startsWith('CVE-'))
      ]);
      // La mejor puntuación conocida: no todos los avisos la traen.
      const severity =
        sorted
          .map((advisory) => severityOf(advisory, dependency))
          .find((value) => value !== 'unknown') ?? 'unknown';
      return {
        ids: [...new Set(aliases)],
        summary: summaryOf(sorted[0]),
        severity,
        fix: firstFixed(dependency.version, spans(sorted, dependency)),
        malicious: sorted[0].id.startsWith('MAL-')
      };
    })
    .sort((a, b) => rank(a.severity) - rank(b.severity));
  return {
    vulnerabilities,
    severity: worst(vulnerabilities.map(({ severity }) => severity)),
    // Con una sin corregir, ninguna versión las quita todas.
    fix: vulnerabilities.every(({ fix }) => fix)
      ? firstFixed(dependency.version, spans(flaws, dependency))
      : null,
    notice: summaryOf(known.find(isNotice) ?? { id: '' }) || null
  };
}

export const advisoryUrl = (id: string) =>
  id.startsWith('CVE-')
    ? `https://nvd.nist.gov/vuln/detail/${id}`
    : `https://osv.dev/vulnerability/${id}`;
