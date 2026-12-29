/**
 * La última versión de cada paquete, del registro de su lenguaje. Los de PHP, Dart
 * y Elixir dan además lo que deps.dev no tiene. Maven, crates.io y PyPI no dejan
 * consultarlos desde otra web o responden con demasiado, así que ahí se usa deps.dev.
 */
import type { Dependency_t } from './audit.types';
import { readDefault, type VersionInfo_t } from './deps-dev';
import { fetchJson } from './http';
import { compareVersions } from './versions';

export interface PackageInfo_t extends Partial<VersionInfo_t> {
  latest: string | null;
}

/** github.com/ana/demo, a partir de la dirección que da cada registro. */
const repositoryOf = (url: unknown): string | null => {
  const found =
    /(github\.com|gitlab\.com|bitbucket\.org)[/:]([\w.-]+\/[\w.-]+)/i.exec(
      String(url ?? '')
    );
  return found
    ? `${found[1]}/${found[2].replace(/\.git$/, '')}`.toLowerCase()
    : null;
};

type Json_t = Record<string, any>;

async function packagist(
  { name, version }: Dependency_t,
  signal: AbortSignal
): Promise<PackageInfo_t | null> {
  const found = await fetchJson<Json_t>(
    `https://packagist.org/packages/${name}.json`,
    signal
  );
  const info = found?.['package'];
  if (!info) return null;
  const versions = Object.keys(info.versions ?? {});
  const current =
    info.versions?.[version] ??
    info.versions?.[
      versions.find((v) => !/dev/.test(v) && !compareVersions(v, version)) ?? ''
    ];
  return {
    latest:
      versions
        .filter((v) => /^v?\d+(\.\d+)*$/.test(v))
        .sort(compareVersions)
        .at(-1) ?? null,
    licenses: current?.license ?? [],
    published: current?.time ?? null,
    // Es true o el nombre del que lo sustituye.
    deprecated: info.abandoned
      ? typeof info.abandoned === 'string'
        ? `→ ${info.abandoned}`
        : ''
      : null,
    repository: repositoryOf(info.repository)
  };
}

async function pub(
  { name, version }: Dependency_t,
  signal: AbortSignal
): Promise<PackageInfo_t | null> {
  const info = await fetchJson<Json_t>(
    `https://pub.dev/api/packages/${name}`,
    signal
  );
  if (!info) return null;
  const { pubspec } = info['latest'];
  return {
    latest: info['latest'].version,
    published:
      info['versions']?.find((v: Json_t) => v['version'] === version)
        ?.published ?? null,
    deprecated: info['isDiscontinued']
      ? info['replacedBy']
        ? `→ ${info['replacedBy']}`
        : ''
      : null,
    repository: repositoryOf(pubspec?.repository ?? pubspec?.homepage)
  };
}

async function hex(
  { name, version }: Dependency_t,
  signal: AbortSignal
): Promise<PackageInfo_t | null> {
  const info = await fetchJson<Json_t>(
    `https://hex.pm/api/packages/${name}`,
    signal
  );
  if (!info) return null;
  const retired = info['retirements']?.[version];
  return {
    latest: info['latest_stable_version'] ?? info['latest_version'] ?? null,
    licenses: info['meta']?.licenses ?? [],
    published:
      info['releases']?.find((r: Json_t) => r['version'] === version)
        ?.inserted_at ?? null,
    deprecated: retired ? (retired.message ?? '') : null,
    repository:
      Object.values(info['meta']?.links ?? {})
        .map(repositoryOf)
        .find(Boolean) ?? null
  };
}

export async function readPackage(
  dependency: Dependency_t,
  signal: AbortSignal
): Promise<PackageInfo_t | null> {
  const { ecosystem, name } = dependency;
  switch (ecosystem) {
    case 'Packagist':
      return packagist(dependency, signal);
    case 'Pub':
      return pub(dependency, signal);
    case 'Hex':
      return hex(dependency, signal);
    case 'npm': {
      const found = await fetchJson<{ version: string }>(
        `https://registry.npmjs.org/${name.replace('/', '%2f')}/latest`,
        signal
      );
      return found && { latest: found.version };
    }
    case 'Go': {
      // Las mayúsculas van como !minúscula.
      const path = name.replace(/[A-Z]/g, (c) => `!${c.toLowerCase()}`);
      const found = await fetchJson<{ Version: string }>(
        `https://proxy.golang.org/${path}/@latest`,
        signal
      );
      return found && { latest: found.Version };
    }
    default: {
      const latest = await readDefault(dependency, signal);
      return latest ? { latest } : null;
    }
  }
}
