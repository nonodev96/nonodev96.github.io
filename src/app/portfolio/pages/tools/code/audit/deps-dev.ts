/**
 * Licencias, fechas y repositorio de cada versión, y la nota de OpenSSF Scorecard
 * de cada proyecto, de deps.dev (Google). Se piden muchos a la vez con la versión
 * v3alpha de su API, que puede cambiar: https://docs.deps.dev/api/v3alpha/
 */
import type { Dependency_t, Ecosystem_t, Health_t } from './audit.types';
import { chunks, fetchJson } from './http';
import { compareVersions, isStable } from './versions';

const API = 'https://api.deps.dev';
const MAX_VERSIONS = 1000;
/** Cada proyecto trae todo su informe, así que van menos. */
const MAX_PROJECTS = 50;

const SYSTEMS: Partial<Record<Ecosystem_t, string>> = {
  npm: 'NPM',
  PyPI: 'PYPI',
  'crates.io': 'CARGO',
  Go: 'GO',
  Maven: 'MAVEN',
  NuGet: 'NUGET',
  RubyGems: 'RUBYGEMS'
};

export const isInDepsDev = ({ ecosystem }: Dependency_t) =>
  ecosystem in SYSTEMS;

export interface VersionInfo_t {
  licenses: string[];
  deprecated: string | null;
  published: string | null;
  repository: string | null;
}

interface Page_t<T> {
  responses?: T[];
  nextPageToken?: string;
}

/** Pide un lote, con todas sus páginas. */
async function batch<T>(
  path: string,
  requests: unknown[],
  signal: AbortSignal
): Promise<T[]> {
  const result: T[] = [];
  let pageToken = '';
  do {
    const page: Page_t<T> | null = await fetchJson(
      `${API}/v3alpha/${path}`,
      signal,
      { requests, ...(pageToken ? { pageToken } : {}) }
    );
    result.push(...(page?.responses ?? []));
    pageToken = page?.nextPageToken ?? '';
  } while (pageToken);
  return result;
}

interface VersionAnswer_t {
  version?: {
    licenses?: string[];
    isDeprecated?: boolean;
    deprecatedReason?: string;
    publishedAt?: string;
    links?: { label: string; url: string }[];
    relatedProjects?: { projectKey: { id: string }; relationType: string }[];
  };
}

/** Lo que se sabe de cada versión, en el mismo orden. Null si no la conoce. */
export async function readVersions(
  dependencies: Dependency_t[],
  signal: AbortSignal
): Promise<(VersionInfo_t | null)[]> {
  const result: (VersionInfo_t | null)[] = [];
  for (const part of chunks(dependencies, MAX_VERSIONS)) {
    const answers = await batch<VersionAnswer_t>(
      'versionbatch',
      part.map(({ ecosystem, name, version }) => ({
        versionKey: { system: SYSTEMS[ecosystem], name, version }
      })),
      signal
    );
    if (answers.length !== part.length)
      throw new Error('deps.dev: respuesta incompleta');
    for (const { version } of answers)
      result.push(
        version
          ? {
              licenses: version.licenses ?? [],
              deprecated: version.isDeprecated
                ? (version.deprecatedReason ?? '')
                : null,
              published: version.publishedAt ?? null,
              repository:
                version.relatedProjects?.find(
                  ({ relationType, projectKey }) =>
                    relationType === 'SOURCE_REPO' && projectKey.id
                )?.projectKey.id ?? null
            }
          : null
      );
  }
  return result;
}

interface ProjectAnswer_t {
  request?: { projectKey?: { id: string } };
  project?: {
    starsCount?: number;
    scorecard?: {
      overallScore: number;
      checks: { name: string; score: number }[];
    };
  };
}

export async function readProjects(
  repositories: string[],
  signal: AbortSignal
): Promise<Map<string, Health_t>> {
  const result = new Map<string, Health_t>();
  for (const part of chunks(repositories, MAX_PROJECTS)) {
    const answers = await batch<ProjectAnswer_t>(
      'projectbatch',
      part.map((id) => ({ projectKey: { id } })),
      signal
    );
    for (const { request, project } of answers) {
      if (!project || !request?.projectKey) continue;
      const card = project.scorecard;
      result.set(request.projectKey.id, {
        score: card?.overallScore ?? null,
        stars: project.starsCount ?? null,
        inactive:
          card?.checks.find(({ name }) => name === 'Maintained')?.score === 0
      });
    }
  }
  return result;
}

/** La última versión estable de un paquete. */
export async function readDefault(
  { ecosystem, name }: Dependency_t,
  signal: AbortSignal
): Promise<string | null> {
  const found = await fetchJson<{
    versions?: { isDefault?: boolean; versionKey: { version: string } }[];
  }>(
    `${API}/v3/systems/${SYSTEMS[ecosystem]}/packages/${encodeURIComponent(name)}`,
    signal
  );
  const versions = found?.versions ?? [];
  const main = versions.find(({ isDefault }) => isDefault)?.versionKey.version;
  if (main && isStable(main)) return main;
  // En Maven puede ser una versión previa.
  const stable = versions
    .map(({ versionKey }) => versionKey.version)
    .filter(isStable)
    .sort(compareVersions);
  return stable.at(-1) ?? main ?? null;
}

export const depsDevUrl = ({ ecosystem, name, version }: Dependency_t) =>
  ecosystem in SYSTEMS
    ? `https://deps.dev/${SYSTEMS[ecosystem]?.toLowerCase()}/${encodeURIComponent(name)}/${encodeURIComponent(version)}`
    : null;
