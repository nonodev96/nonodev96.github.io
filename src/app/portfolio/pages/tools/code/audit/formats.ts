/**
 * Lee los archivos de dependencias de cada gestor de paquetes. Los de bloqueo
 * (package-lock.json, Cargo.lock…) dicen la versión exacta de todo lo instalado; los
 * demás (package.json, Cargo.toml…), solo lo que pide el proyecto y desde qué versión.
 */
import type {
  Dependency_t,
  Ecosystem_t,
  FileErrorCode_t,
  Parsed_t
} from './audit.types';
import { fromRange } from './versions';

export class DependencyFileError extends Error {
  constructor(readonly code: FileErrorCode_t) {
    super(code);
  }
}

type Json_t = Record<string, any>;

/** Apunta los paquetes de un archivo y cuenta los que no se pueden consultar. */
class Collector {
  readonly dependencies: Dependency_t[] = [];
  skipped = 0;
  unversioned = 0;

  /** Con la versión exacta. */
  add(
    ecosystem: Ecosystem_t,
    name: string,
    version: unknown,
    more: Partial<Dependency_t> = {}
  ): void {
    if (typeof version !== 'string' || !/\d/.test(version)) this.unversioned++;
    else this.dependencies.push({ ecosystem, name, version, ...more });
  }

  /** Con un rango de versiones: se queda con la mínima. */
  range(
    ecosystem: Ecosystem_t,
    name: string,
    range: unknown,
    more: Partial<Dependency_t> = {}
  ): void {
    const found = typeof range === 'string' ? fromRange(range) : null;
    if (!found) {
      this.unversioned++;
      return;
    }
    let { version } = found;
    // npm y Cargo necesitan los tres números: 1.2 es 1.2.0.
    if (ecosystem === 'npm' || ecosystem === 'crates.io')
      while (/^\d+(\.\d+)?$/.test(version)) version += '.0';
    // En Cargo, 1.2.0 es lo mismo que ^1.2.0; la exacta lleva un igual.
    const exact =
      found.exact &&
      (ecosystem !== 'crates.io' || String(range).trim().startsWith('='));
    this.add(ecosystem, name, version, {
      ...more,
      ...(exact ? {} : { approx: true })
    });
  }
}

/** Dependencias que no están en un registro: carpetas, repositorios, archivos. */
const LOCAL =
  /^(file|link|portal|workspace|patch|exec|git|git\+\w+|github|gitlab|bitbucket|https?|ssh):|^[\w-]+\/[\w.-]+(#|$)|^\.{0,2}\//;

/** Los registros públicos de npm. En otro, el nombre puede ser privado. */
const isPublicNpm = (url: unknown) =>
  typeof url !== 'string' ||
  /^https?:\/\/(registry\.npmjs\.org|registry\.yarnpkg\.com|registry\.npmmirror\.com)\//.test(
    url
  );

/** @ana/demo@1.2.0 → @ana/demo y 1.2.0. */
const splitAt = (text: string): [name: string, version: string] => {
  const at = text.indexOf('@', 1);
  return at < 0 ? [text, ''] : [text.slice(0, at), text.slice(at + 1)];
};

const pypiName = (name: string) => name.toLowerCase().replace(/[-_.]+/g, '-');

const keysOf = (...groups: (Json_t | undefined)[]) =>
  groups.flatMap((group) => Object.keys(group ?? {}));

// ---------------------------------------------------------------- JavaScript

function packageLock(text: string, out: Collector): void {
  const lock: Json_t = JSON.parse(text);
  const packages: Json_t | undefined = lock['packages'];
  if (!packages) {
    // La versión 1, de npm 6 y anteriores: unas dentro de otras.
    const walk = (list: Json_t) => {
      for (const [name, item] of Object.entries<Json_t>(list)) {
        if (LOCAL.test(item['version']) || !isPublicNpm(item['resolved']))
          out.skipped++;
        else {
          const [realName, version] = String(item['version']).startsWith('npm:')
            ? splitAt(item['version'].slice(4))
            : [name, item['version']];
          out.add('npm', realName, version, { dev: !!item['dev'] });
        }
        if (item['dependencies']) walk(item['dependencies']);
      }
    };
    walk(lock['dependencies'] ?? {});
    return;
  }
  /** Dónde queda instalado lo que pide el proyecto y cada uno de sus paquetes. */
  const direct = new Set<string>();
  for (const [path, item] of Object.entries<Json_t>(packages)) {
    if (path.includes('node_modules/')) continue;
    for (const name of keysOf(
      item['dependencies'],
      item['devDependencies'],
      item['optionalDependencies']
    )) {
      const own = `${path}/node_modules/${name}`;
      direct.add(path && packages[own] ? own : `node_modules/${name}`);
    }
  }
  for (const [path, item] of Object.entries<Json_t>(packages)) {
    if (!path.includes('node_modules/')) continue;
    if (item['link'] || !isPublicNpm(item['resolved'])) {
      out.skipped++;
      continue;
    }
    const name = item['name'] ?? path.split('node_modules/').at(-1);
    out.add('npm', name, item['version'], {
      direct: direct.has(path),
      dev: !!item['dev']
    });
  }
}

async function pnpmLock(text: string, out: Collector): Promise<void> {
  const { parse } = await import('yaml');
  const lock: Json_t = parse(text, { maxAliasCount: 0 });
  /** Quita lo de después de la versión: 1.2.0(react@19.0.0) o 1.2.0_react@19.0.0. */
  const clean = (version: string) => version.replace(/[(_].*$/, '');
  const direct = new Map<string, boolean>();
  for (const project of Object.values<Json_t>(
    lock['importers'] ?? { '': lock }
  ))
    for (const [group, dev] of [
      ['devDependencies', true],
      ['dependencies', false],
      ['optionalDependencies', false]
    ] as const)
      for (const [name, item] of Object.entries<any>(project[group] ?? {})) {
        const version = clean(String(item?.version ?? item));
        // Con otro nombre: alias: nombre@1.2.0
        const key = /^@?[a-z].*@\d/i.test(version)
          ? version.replace(/^\//, '')
          : `${name}@${version}`;
        direct.set(key, dev && direct.get(key) !== false);
      }
  for (const [path, item] of Object.entries<Json_t>(lock['packages'] ?? {})) {
    // /nombre/1.2.0 en las versiones antiguas y /nombre@1.2.0 o nombre@1.2.0 después.
    const id = path.replace(/^\//, '').replace(/\(.*$/, '');
    let [name, version] = splitAt(id);
    if (!/^\d/.test(version)) {
      const old = /^((?:@[^/]+\/)?[^/@]+)\/(\d[^/_]*)/.exec(id);
      if (!old) {
        out.skipped++;
        continue;
      }
      [, name, version] = old;
    }
    if (!isPublicNpm(item?.['resolution']?.tarball)) {
      out.skipped++;
      continue;
    }
    const key = `${name}@${clean(version)}`;
    const dev = item?.['dev'] ?? direct.get(key);
    out.add('npm', name, clean(version), {
      direct: direct.has(key),
      ...(dev === undefined ? {} : { dev })
    });
  }
}

function yarnLock(text: string, out: Collector): void {
  for (const block of text.split(/\n(?=\S)/)) {
    const field = (name: string) =>
      new RegExp(`^ {2}${name}:? "?([^"\\n]+)"?`, 'm').exec(block)?.[1];
    const version = field('version');
    const head =
      /^"?((?:@[^/"]+\/)?[^@"\s]+)@(?:npm:((?:@[^/"]+\/)?[^@"\s]+)@)?/.exec(
        block
      );
    if (!version || !head || block.startsWith('__metadata')) continue;
    const resolution = field('resolution');
    if (
      resolution
        ? !resolution.includes('@npm:') || resolution.startsWith('@patch')
        : !isPublicNpm(field('resolved'))
    ) {
      // Los propios del proyecto van como 0.0.0-use.local: no son dependencias.
      if (!version.includes('use.local')) out.skipped++;
      continue;
    }
    const name = resolution ? splitAt(resolution)[0] : (head[2] ?? head[1]);
    out.add('npm', name, version);
  }
}

function bunLock(text: string, out: Collector): void {
  const lock: Json_t = JSON.parse(text.replace(/,(\s*[}\]])/g, '$1'));
  const projects = Object.values<Json_t>(lock['workspaces'] ?? {});
  const main = new Set(
    projects.flatMap((p) =>
      keysOf(p['dependencies'], p['optionalDependencies'])
    )
  );
  const dev = new Set(projects.flatMap((p) => keysOf(p['devDependencies'])));
  for (const [path, item] of Object.entries<any[]>(lock['packages'] ?? {})) {
    const [name, version] = splitAt(String(item[0]));
    if (!/^\d/.test(version) || (item[1] && !isPublicNpm(item[1]))) {
      out.skipped++;
      continue;
    }
    const direct = main.has(path) || dev.has(path);
    out.add('npm', name, version, {
      direct,
      ...(direct ? { dev: !main.has(path) } : {})
    });
  }
}

function packageJson(text: string, out: Collector): void {
  const project: Json_t = JSON.parse(text);
  for (const [group, dev] of [
    ['dependencies', false],
    ['optionalDependencies', false],
    ['devDependencies', true]
  ] as const)
    for (const [name, value] of Object.entries<string>(project[group] ?? {})) {
      const range = String(value);
      const more = { direct: true, dev };
      if (range.startsWith('npm:')) {
        const [real, version] = splitAt(range.slice(4));
        out.range('npm', real, version, more);
      } else if (LOCAL.test(range)) out.skipped++;
      else out.range('npm', name, range, more);
    }
}

// -------------------------------------------------------------------- Python

/** Una línea como requests[socks]>=2.0,<3; python_version > "3.8" */
function requirement(
  line: string,
  out: Collector,
  more: Partial<Dependency_t> = {}
): void {
  const found = /^([A-Za-z0-9][\w.-]*)\s*(?:\[[^\]]*\])?\s*(.*)$/.exec(
    line.split(';')[0].trim()
  );
  if (!found) return;
  const [, name, rest] = found;
  if (rest.startsWith('@') || /^[:/\\]/.test(rest)) {
    out.skipped++;
    return;
  }
  // De >=2.0,<3 vale el trozo que dice desde cuál, esté donde esté.
  const pieces = rest.replace(/^\(|\)$/g, '').split(',');
  const from = pieces.find((p) => /^\s*(===?|~=|>=?)/.test(p)) ?? '';
  out.range('PyPI', pypiName(name), from, { direct: true, ...more });
}

function requirements(text: string, out: Collector): void {
  for (const raw of text.replace(/\\\r?\n/g, ' ').split(/\r?\n/)) {
    const line = raw
      .replace(/(^|\s)#.*$/, '')
      .replace(/\s--hash=.*$/, '')
      .trim();
    if (!line) continue;
    if (/^(-e|--editable)\b|^\w+(\+\w+)?:\/\/|^\.{0,2}\//.test(line))
      out.skipped++;
    else if (!line.startsWith('-')) requirement(line, out);
  }
}

function pipfileLock(text: string, out: Collector): void {
  const lock: Json_t = JSON.parse(text);
  for (const [group, dev] of [
    ['default', false],
    ['develop', true]
  ] as const)
    for (const [name, item] of Object.entries<Json_t>(lock[group] ?? {}))
      if (item['git'] || item['path'] || item['file']) out.skipped++;
      else
        out.add('PyPI', pypiName(name), item['version']?.replace(/^=+/, ''), {
          dev
        });
}

async function toml(text: string): Promise<Json_t> {
  const { parse } = await import('smol-toml');
  return parse(text) as Json_t;
}

const list = (value: unknown): any[] => (Array.isArray(value) ? value : []);

/** poetry.lock, uv.lock, pdm.lock y pylock.toml. */
async function pythonLock(text: string, out: Collector): Promise<void> {
  const lock = await toml(text);
  const packages = list(lock['package'] ?? lock['packages']);
  const isOwn = (item: Json_t) =>
    ['virtual', 'editable', 'directory'].some((key) => item['source']?.[key]);
  // Solo uv apunta el propio proyecto, y con él qué pide.
  const own = packages.filter(isOwn);
  const main = new Set<string>(
    own.flatMap((p) => list(p['dependencies']).map((d) => d.name))
  );
  const dev = new Set<string>(
    own.flatMap((p) =>
      Object.values(p['dev-dependencies'] ?? {})
        .flatMap(list)
        .map((d) => d.name)
    )
  );
  for (const item of packages) {
    if (isOwn(item)) continue;
    const source = item['source'];
    const registry = source?.registry ?? item['index'];
    if (
      item['vcs'] ||
      item['directory'] ||
      item['archive'] ||
      source?.git ||
      source?.url ||
      source?.path ||
      ['git', 'directory', 'file', 'url', 'legacy'].includes(source?.type) ||
      (registry && !/^https:\/\/pypi\.org\//.test(registry))
    ) {
      out.skipped++;
      continue;
    }
    const isDirect = main.has(item['name']) || dev.has(item['name']);
    const isDev =
      item['category'] === 'dev' ||
      (item['groups'] &&
        !item['groups'].some((g: string) => /^(main|default)$/.test(g))) ||
      (dev.has(item['name']) && !main.has(item['name']));
    out.add('PyPI', pypiName(item['name']), item['version'], {
      ...(own.length ? { direct: isDirect } : {}),
      ...(isDev ? { dev: true } : {})
    });
  }
}

async function pyproject(text: string, out: Collector): Promise<void> {
  const project = await toml(text);
  const add = (lines: unknown, dev: boolean) => {
    for (const line of list(lines))
      if (typeof line === 'string') requirement(line, out, { dev });
  };
  add(project['project']?.dependencies, false);
  for (const group of Object.values(
    project['project']?.['optional-dependencies'] ?? {}
  ))
    add(group, false);
  for (const group of Object.values(project['dependency-groups'] ?? {}))
    add(group, true);
  const poetry = project['tool']?.poetry ?? {};
  const table = (items: Json_t | undefined, dev: boolean) => {
    for (const [name, value] of Object.entries<any>(items ?? {})) {
      if (name === 'python') continue;
      if (value?.git || value?.path || value?.url) out.skipped++;
      else
        out.range('PyPI', pypiName(name), value?.version ?? value, {
          direct: true,
          dev
        });
    }
  };
  table(poetry.dependencies, false);
  table(poetry['dev-dependencies'], true);
  for (const group of Object.values<Json_t>(poetry.group ?? {}))
    table(group['dependencies'], true);
}

// ---------------------------------------------------------------------- Rust

async function cargoLock(text: string, out: Collector): Promise<void> {
  const packages = list((await toml(text))['package']);
  // Los del propio proyecto no llevan origen. Lo que piden va con su versión si hay varias.
  const own = packages.filter((p) => !p['source']);
  const direct = new Set<string>(own.flatMap((p) => list(p['dependencies'])));
  for (const { name, version, source } of packages) {
    if (!source) continue;
    if (!/crates\.io/.test(source)) out.skipped++;
    else
      out.add('crates.io', name, version, {
        direct: direct.has(name) || direct.has(`${name} ${version}`)
      });
  }
}

async function cargoToml(text: string, out: Collector): Promise<void> {
  const manifest = await toml(text);
  const table = (items: Json_t | undefined, dev = false) => {
    for (const [name, value] of Object.entries<any>(items ?? {})) {
      // Con workspace, la versión está en el Cargo.toml de la raíz.
      if (value?.workspace) out.unversioned++;
      else if (
        value?.registry ||
        ((value?.path || value?.git) && !value.version)
      )
        out.skipped++;
      else
        out.range(
          'crates.io',
          value?.package ?? name,
          value?.version ?? value,
          {
            direct: true,
            dev
          }
        );
    }
  };
  for (const part of [
    manifest,
    manifest['workspace'] ?? {},
    ...Object.values<Json_t>(manifest['target'] ?? {})
  ]) {
    table(part['dependencies']);
    table(part['build-dependencies'], true);
    table(part['dev-dependencies'], true);
  }
}

// ------------------------------------------------------------------------ Go

function goMod(text: string, out: Collector): void {
  /** Lo que se cambia por otra cosa, con lo nuevo; null si es una carpeta. */
  const replaced = new Map<string, [string, string] | null>();
  const body = text.replace(/^\s*\/\/.*$/gm, '');
  for (const [, name, target, version] of body.matchAll(
    /^\s*(?:replace\s+)?(\S+)(?:\s+v\S+)?\s+=>\s+(\S+)(?:\s+(v\S+))?/gm
  ))
    replaced.set(name, version ? [target, version] : null);
  const required = body.replace(
    /^\s*(exclude|retract|replace)\s*\([^)]*\)/gm,
    ''
  );
  for (const [, name, version, comment] of required.matchAll(
    /^[ \t]*(?:require[ \t]+)?([\w-]+(?:\.[\w-]+)+(?:\/\S+)?)[ \t]+(v\d\S*)[ \t]*(\/\/.*)?$/gm
  )) {
    const target = replaced.has(name) ? replaced.get(name) : [name, version];
    if (!target) out.skipped++;
    else
      out.add('Go', target[0], target[1].replace(/\/\/.*$/, ''), {
        direct: !comment?.includes('indirect')
      });
  }
}

// --------------------------------------------------------------- Java, Kotlin

function pom(text: string, out: Collector): void {
  const xml = text.replace(/<!--[\s\S]*?-->/g, '');
  const tag = (from: string, name: string) =>
    new RegExp(`<${name}>\\s*([^<]*?)\\s*</${name}>`).exec(from)?.[1];
  const values = new Map<string, string>();
  for (const [, block] of xml.matchAll(/<properties>([\s\S]*?)<\/properties>/g))
    for (const [, name, value] of block.matchAll(
      /<([\w.-]+)>\s*([^<]*?)\s*<\/\1>/g
    ))
      values.set(name, value);
  const bare = xml
    .replace(/<parent>[\s\S]*?<\/parent>/g, '')
    .replace(
      /<(dependencies|dependencyManagement|build|profiles|properties)>[\s\S]*<\/\1>/g,
      ''
    );
  const parent = /<parent>([\s\S]*?)<\/parent>/.exec(xml)?.[1] ?? '';
  for (const name of ['groupId', 'version']) {
    const value = tag(bare, name) ?? tag(parent, name);
    if (value) values.set(`project.${name}`, value);
  }
  const fill = (value: string | undefined) => {
    let result = value;
    // Una propiedad puede llevar a otra.
    for (let i = 0; i < 5 && result?.includes('${'); i++)
      result = result.replace(
        /\$\{([^}]+)\}/g,
        (all, name) => values.get(name) ?? all
      );
    return result?.includes('${') ? undefined : result;
  };
  const read = (block: string) => {
    const clean = block.replace(/<exclusions>[\s\S]*?<\/exclusions>/g, '');
    const [group, artifact, version] = ['groupId', 'artifactId', 'version'].map(
      (name) => fill(tag(clean, name))
    );
    return {
      name: group && artifact ? `${group}:${artifact}` : null,
      version,
      scope: tag(clean, 'scope')
    };
  };
  const blocks = [...xml.matchAll(/<dependency>([\s\S]*?)<\/dependency>/g)].map(
    ([, block]) => read(block)
  );
  // Las que van sin versión la toman de dependencyManagement.
  const managed = new Map(
    blocks.filter((b) => b.version).map((b) => [b.name, b.version])
  );
  for (const { name, version = managed.get(name), scope } of blocks) {
    if (scope === 'system' || !name) out.skipped++;
    else
      out.range('Maven', name, version, {
        direct: true,
        dev: scope === 'test'
      });
  }
}

function gradleLock(text: string, out: Collector): void {
  for (const [, name, version, uses] of text.matchAll(
    /^([\w.-]+:[\w.-]+):([^=\s]+)=(.*)$/gm
  ))
    out.add('Maven', name, version, {
      dev: uses.split(',').every((use) => /test/i.test(use))
    });
}

const gradleCode = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** Las versiones con nombre: coreVersion = '1.2.0', también en gradle.properties. */
function gradleVariables(text: string): Map<string, string> {
  const found = gradleCode(text).matchAll(
    /([\w.-]+)["'\])]*[ \t]*[=:][ \t]*["']?(\d[\w.+-]*)["']?[ \t]*(?=[,;\])}\r\n]|\/\/|$)/g
  );
  return new Map(
    [...found].map(([, name, version]) => [lastPart(name), version])
  );
}

/** rootProject.ext.coreVersion → coreVersion */
const lastPart = (name: string) => name.split('.').at(-1) ?? name;

/** Las versiones pueden estar en otro archivo del proyecto, como variables.gradle. */
function gradleBuild(text: string, out: Collector, others: string[]): void {
  const code = gradleCode(text);
  const variables = gradleVariables([...others, text].join('\n'));
  const fill = (version: string | undefined) => {
    const name = /^\$\{?([\w.]+)\}?$/.exec(version ?? '')?.[1];
    return name ? variables.get(lastPart(name)) : version;
  };
  for (const [, use, name, version] of code.matchAll(
    /\b(\w+)[ \t]*\(?[ \t]*(?:(?:platform|enforcedPlatform)[ \t]*\([ \t]*)?["']([\w.-]+:[\w.-]+)(?::([^"':@]+))?[^"']*["']/g
  ))
    out.range('Maven', name, fill(version), {
      direct: true,
      dev: /^test|^androidTest/.test(use)
    });
}

/** El catálogo de versiones de Gradle: gradle/libs.versions.toml. */
async function gradleCatalog(text: string, out: Collector): Promise<void> {
  const catalog = await toml(text);
  const rich = (value: any): unknown =>
    value?.strictly ?? value?.require ?? value?.prefer ?? value;
  for (const item of Object.values<any>(catalog['libraries'] ?? {})) {
    const [group, name, short] = (
      typeof item === 'string' ? item : (item.module ?? '')
    ).split(':');
    const version = item.version?.ref
      ? catalog['versions']?.[item.version.ref]
      : (item.version ?? short);
    out.range(
      'Maven',
      `${group || item.group}:${name ?? item.name}`,
      rich(version),
      { direct: true }
    );
  }
}

// ---------------------------------------------------------------------- .NET

function nugetLock(text: string, out: Collector): void {
  const lock: Json_t = JSON.parse(text);
  for (const target of Object.values<Json_t>(lock['dependencies'] ?? {}))
    for (const [name, item] of Object.entries<Json_t>(target))
      if (item['type'] === 'Project') out.skipped++;
      else
        out.add('NuGet', name, item['resolved'], {
          direct: item['type'] === 'Direct'
        });
}

/** .csproj, Directory.Packages.props y packages.config. */
function nugetXml(text: string, out: Collector): void {
  const xml = text.replace(/<!--[\s\S]*?-->/g, '');
  for (const [, tag, attributes, inside] of xml.matchAll(
    /<(PackageReference|PackageVersion|package)\s([^>]*?)(?:\/>|>([\s\S]*?)<\/\1>)/g
  )) {
    const attr = (name: string) =>
      new RegExp(`\\b${name}\\s*=\\s*"([^"]*)"`, 'i').exec(attributes)?.[1];
    const name = tag === 'package' ? attr('id') : attr('Include');
    const version =
      attr('Version') ??
      attr('VersionOverride') ??
      /<Version>\s*([^<]*?)\s*<\/Version>/.exec(inside ?? '')?.[1];
    // Con Update solo se cambia una referencia que ya está.
    if (!name) continue;
    out.range('NuGet', name, version, {
      direct: true,
      dev:
        /all/i.test(attr('PrivateAssets') ?? '') ||
        attr('developmentDependency') === 'true'
    });
  }
}

// ------------------------------------------------------ Ruby, PHP, Dart, Elixir

function gemfileLock(text: string, out: Collector): void {
  const sections = new Map<string, string[]>();
  for (const block of text.split(/\r?\n(?=[A-Z])/)) {
    const [title, ...lines] = block.split(/\r?\n/);
    const same = sections.get(title.trim());
    if (same) same.push(...lines);
    else sections.set(title.trim(), lines);
  }
  const direct = new Set(
    sections.get('DEPENDENCIES')?.map((line) => line.trim().split(/[ !]/)[0])
  );
  const isPublic = (line: string) =>
    !/remote:/.test(line) || /rubygems\.org/.test(line);
  for (const [title, lines] of sections)
    for (const line of lines) {
      const found = /^ {4}(\S+) \(([^)]+)\)$/.exec(line);
      if (!found) continue;
      if (title !== 'GEM' || !lines.every(isPublic)) {
        out.skipped++;
        continue;
      }
      // 1.16.0-x86_64-linux: la plataforma no es parte de la versión.
      out.add('RubyGems', found[1], found[2].replace(/-.*$/, ''), {
        direct: direct.has(found[1])
      });
    }
}

function composerLock(text: string, out: Collector): void {
  const lock: Json_t = JSON.parse(text);
  for (const [group, dev] of [
    ['packages', false],
    ['packages-dev', true]
  ] as const)
    for (const item of list(lock[group])) {
      const notify = item['notification-url'];
      if (
        item['dist']?.type === 'path' ||
        (notify && !/packagist\.org/.test(notify))
      )
        out.skipped++;
      else out.add('Packagist', item['name'], item['version'], { dev });
    }
}

function composerJson(text: string, out: Collector): void {
  const project: Json_t = JSON.parse(text);
  // php y ext-json son del sistema.
  for (const [group, dev] of [
    ['require', false],
    ['require-dev', true]
  ] as const)
    for (const [name, range] of Object.entries<string>(project[group] ?? {}))
      if (name.includes('/'))
        out.range('Packagist', name, range, { direct: true, dev });
}

async function pubspecLock(text: string, out: Collector): Promise<void> {
  const { parse } = await import('yaml');
  const lock: Json_t = parse(text, { maxAliasCount: 0 });
  for (const [name, item] of Object.entries<Json_t>(lock['packages'] ?? {})) {
    const url = item['description']?.url ?? 'https://pub.dev';
    if (item['source'] !== 'hosted' || !/pub\.dev|pub\.dartlang\.org/.test(url))
      out.skipped++;
    else {
      const kind = String(item['dependency'] ?? '');
      out.add('Pub', name, item['version'], {
        direct: kind.startsWith('direct'),
        ...(kind.startsWith('direct') ? { dev: kind === 'direct dev' } : {})
      });
    }
  }
}

function mixLock(text: string, out: Collector): void {
  for (const [, source, name, version] of text.matchAll(
    /^\s*"[^"]+":\s*\{:(\w+),\s*:?"?([\w./:@-]+)"?,\s*"([^"]+)"/gm
  ))
    if (source === 'hex') out.add('Hex', name, version);
    else out.skipped++;
}

/** Los que no tienen un formato de datos sino código: Gemfile y mix.exs. */
function gemfile(text: string, out: Collector): void {
  for (const [, name, rest] of text.matchAll(
    /^\s*gem[ (]+["']([\w.-]+)["']([^\n]*)/gm
  ))
    if (/\b(path|git|github):|:(path|git|github)\s*=>/.test(rest))
      out.skipped++;
    else
      out.range('RubyGems', name, /^\s*,\s*["']([^"']+)["']/.exec(rest)?.[1], {
        direct: true
      });
}

function mixExs(text: string, out: Collector): void {
  for (const [, name, rest] of text.matchAll(
    /^[^#\n]*?\{\s*:(\w+)\s*,\s*((?:"|path:|git:|github:)[^}]*)\}/gm
  )) {
    const range = /^"([^"]+)"/.exec(rest)?.[1];
    if (!range) out.skipped++;
    else
      out.range('Hex', name, range, {
        direct: true,
        dev: /only:\s*(\[\s*)?:(dev|test)/.test(rest)
      });
  }
}

async function pubspecYaml(text: string, out: Collector): Promise<void> {
  const { parse } = await import('yaml');
  const project: Json_t = parse(text, { maxAliasCount: 0 });
  for (const [group, dev] of [
    ['dependencies', false],
    ['dev_dependencies', true]
  ] as const)
    for (const [name, value] of Object.entries<any>(project[group] ?? {}))
      if (value?.sdk || value?.path || value?.git || value?.hosted)
        out.skipped++;
      else
        out.range('Pub', name, value?.version ?? value, { direct: true, dev });
}

async function pipfile(text: string, out: Collector): Promise<void> {
  const project = await toml(text);
  for (const [group, dev] of [
    ['packages', false],
    ['dev-packages', true]
  ] as const)
    for (const [name, value] of Object.entries<any>(project[group] ?? {}))
      if (value?.git || value?.path || value?.file) out.skipped++;
      else
        out.range('PyPI', pypiName(name), value?.version ?? value, {
          direct: true,
          dev
        });
}

// ------------------------------------------------- Inventarios y listas sueltas

const PURL_TYPES: Record<string, Ecosystem_t> = {
  npm: 'npm',
  pypi: 'PyPI',
  cargo: 'crates.io',
  golang: 'Go',
  maven: 'Maven',
  nuget: 'NuGet',
  gem: 'RubyGems',
  composer: 'Packagist',
  pub: 'Pub',
  hex: 'Hex'
};

/** Un paquete escrito como pkg:npm/%40angular/core@22.0.0 */
function purl(text: string, out: Collector): void {
  const found = /^pkg:([a-z]+)\/+([^?#]+)/i.exec(text.trim());
  const ecosystem = found && PURL_TYPES[found[1].toLowerCase()];
  if (!ecosystem) {
    out.skipped++;
    return;
  }
  const at = found[2].lastIndexOf('@');
  // La arroba del principio es del nombre: pkg:npm/@angular/core
  const hasVersion = at > 0 && found[2][at - 1] !== '/';
  const path = decodeURIComponent(
    hasVersion ? found[2].slice(0, at) : found[2]
  );
  const version = hasVersion ? decodeURIComponent(found[2].slice(at + 1)) : '';
  const name =
    ecosystem === 'Maven'
      ? path.replace(/\/(?=[^/]*$)/, ':')
      : ecosystem === 'PyPI'
        ? pypiName(path)
        : path;
  out.add(ecosystem, name, version);
}

/** Un inventario (SBOM) en CycloneDX o SPDX, que puede mezclar lenguajes. */
function sbom(text: string, out: Collector): void {
  const bom: Json_t = JSON.parse(text);
  const walk = (components: unknown) => {
    for (const item of list(components)) {
      if (item.purl) purl(item.purl, out);
      walk(item.components);
    }
  };
  walk(bom['components']);
  for (const item of list(bom['packages'])) {
    const ref = list(item.externalRefs).find((r) => r.referenceType === 'purl');
    if (ref) purl(ref.referenceLocator, out);
  }
}

const PURL_LIST = /^\s*pkg:[a-z]+\//i;

function purlList(text: string, out: Collector): void {
  for (const line of text.split(/\r?\n/))
    if (PURL_LIST.test(line)) purl(line, out);
}

// ------------------------------------------------------------- Qué archivo es

interface Format_t {
  format: string;
  /** Los de una misma familia dicen lo mismo, y el de bloqueo es el más exacto. */
  family: string;
  isLock?: boolean;
  file: RegExp;
  /** Para lo que se pega, que no trae nombre. */
  text: RegExp | ((text: string) => boolean);
  /** `others` son los demás archivos de la misma familia, si se leen juntos. */
  read: (
    text: string,
    out: Collector,
    others: string[]
  ) => void | Promise<void>;
}

const hasKeys =
  (...keys: string[]) =>
  (text: string) =>
    /^\s*\{/.test(text) && keys.every((key) => text.includes(`"${key}"`));

/** En orden: el primero que encaja es el bueno. */
const FORMATS: Format_t[] = [
  {
    format: 'package-lock.json',
    family: 'js',
    isLock: true,
    file: /^(package-lock|npm-shrinkwrap)\.json$/,
    text: (t) =>
      hasKeys('lockfileVersion')(t) && !/"workspaces":\s*\{\s*"":/.test(t),
    read: packageLock
  },
  {
    format: 'bun.lock',
    family: 'js',
    isLock: true,
    file: /^bun\.lock$/,
    text: hasKeys('lockfileVersion', 'workspaces', 'packages'),
    read: bunLock
  },
  {
    format: 'pnpm-lock.yaml',
    family: 'js',
    isLock: true,
    file: /^pnpm-lock\.ya?ml$/,
    text: /^lockfileVersion:/m,
    read: pnpmLock
  },
  {
    format: 'yarn.lock',
    family: 'js',
    isLock: true,
    file: /^yarn\.lock$/,
    text: /^# yarn lockfile|^__metadata:/m,
    read: yarnLock
  },
  {
    format: 'SBOM',
    family: 'sbom',
    file: /(^|[.-])(bom|sbom|cdx|spdx|cyclonedx)([.-].*)?\.json$/,
    text: /"(bomFormat|spdxVersion)"\s*:/,
    read: sbom
  },
  {
    format: 'Pipfile.lock',
    family: 'python',
    isLock: true,
    file: /^Pipfile\.lock$/i,
    text: hasKeys('_meta', 'default'),
    read: pipfileLock
  },
  {
    format: 'packages.lock.json',
    family: 'dotnet',
    isLock: true,
    file: /^packages\.lock\.json$/,
    text: hasKeys('dependencies', 'resolved', 'contentHash'),
    read: nugetLock
  },
  {
    format: 'composer.lock',
    family: 'php',
    isLock: true,
    file: /^composer\.lock$/,
    text: hasKeys('content-hash', 'packages'),
    read: composerLock
  },
  {
    format: 'composer.json',
    family: 'php',
    file: /^composer\.json$/,
    text: (t) => hasKeys('require')(t) || hasKeys('require-dev')(t),
    read: composerJson
  },
  {
    format: 'package.json',
    family: 'js',
    file: /^package\.json$/,
    text: (t) => hasKeys('dependencies')(t) || hasKeys('devDependencies')(t),
    read: packageJson
  },
  {
    format: 'Cargo.lock',
    family: 'rust',
    isLock: true,
    file: /^Cargo\.lock$/i,
    text: (t) =>
      /^\[\[package\]\]/m.test(t) &&
      /@generated by Cargo|github\.com\/rust-lang\/crates\.io-index/.test(t),
    read: cargoLock
  },
  {
    format: 'poetry.lock, uv.lock',
    family: 'python',
    isLock: true,
    file: /^(poetry|uv|pdm)\.lock$|^pylock(\..+)?\.toml$/,
    text: /^\[\[packages?\]\]/m,
    read: pythonLock
  },
  {
    format: 'libs.versions.toml',
    family: 'jvm',
    file: /\.versions\.toml$/,
    text: /^\[libraries\]/m,
    read: gradleCatalog
  },
  {
    format: 'pyproject.toml',
    family: 'python',
    file: /^pyproject\.toml$/,
    text: /^\[(project|tool\.poetry[^\]]*|build-system)\]/m,
    read: pyproject
  },
  {
    format: 'Cargo.toml',
    family: 'rust',
    file: /^Cargo\.toml$/i,
    text: /^\[(workspace\.)?(package|dependencies|dev-dependencies)\]/m,
    read: cargoToml
  },
  {
    format: 'go.mod',
    family: 'go',
    file: /^go\.mod$/,
    text: /^module \S+/m,
    read: goMod
  },
  {
    format: 'pom.xml',
    family: 'jvm',
    file: /^pom\.xml$|\.pom$/,
    text: /<project[\s>][\s\S]*<(modelVersion|artifactId)>/,
    read: pom
  },
  {
    // No tiene dependencias, pero sí versiones que usa build.gradle.
    format: 'gradle.properties',
    family: 'jvm',
    file: /^gradle\.properties$/,
    text: () => false,
    read: () => {}
  },
  {
    format: 'gradle.lockfile',
    family: 'jvm',
    isLock: true,
    file: /^(buildscript-)?gradle\.lockfile$/,
    text: /^[\w.-]+:[\w.-]+:[^=\s]+=\w*Classpath/m,
    read: gradleLock
  },
  {
    format: 'build.gradle',
    family: 'jvm',
    file: /\.gradle(\.kts)?$/,
    text: /^\s*(implementation|api|testImplementation|compileOnly|runtimeOnly)\b/m,
    read: gradleBuild
  },
  {
    format: '.csproj',
    family: 'dotnet',
    file: /\.(cs|fs|vb)proj$|^Directory\.(Packages|Build)\.(props|targets)$|^packages\.config$/i,
    text: /<(PackageReference|PackageVersion|package)\s/,
    read: nugetXml
  },
  {
    format: 'Gemfile.lock',
    family: 'ruby',
    isLock: true,
    file: /^(Gemfile|gems)\.(lock|locked)$/,
    text: /^GEM\r?\n {2}remote:/m,
    read: gemfileLock
  },
  {
    format: 'pubspec.lock',
    family: 'dart',
    isLock: true,
    file: /^pubspec\.lock$/,
    text: /^packages:\r?\n[\s\S]*^sdks:/m,
    read: pubspecLock
  },
  {
    format: 'mix.lock',
    family: 'elixir',
    isLock: true,
    file: /^mix\.lock$/,
    text: /^\s*"[^"]+":\s*\{:hex,/m,
    read: mixLock
  },
  {
    format: 'Gemfile',
    family: 'ruby',
    file: /^(Gemfile|gems\.rb)$/,
    text: /^\s*gem[ (]+["']/m,
    read: gemfile
  },
  {
    format: 'pubspec.yaml',
    family: 'dart',
    file: /^pubspec\.ya?ml$/,
    text: /^environment:\r?\n\s+(sdk|flutter):/m,
    read: pubspecYaml
  },
  {
    format: 'mix.exs',
    family: 'elixir',
    file: /^mix\.exs$/,
    text: /^\s*use Mix\.Project/m,
    read: mixExs
  },
  {
    format: 'Pipfile',
    family: 'python',
    file: /^Pipfile$/i,
    text: /^\[(dev-)?packages\]/m,
    read: pipfile
  },
  {
    format: 'purl',
    family: 'purl',
    file: /\.purl$/,
    text: PURL_LIST,
    read: purlList
  },
  {
    format: 'requirements.txt',
    family: 'python',
    file: /requirements.*\.(txt|in)$|^constraints.*\.txt$/i,
    text: /^[A-Za-z0-9][\w.-]*(\[[^\]]*\])?\s*(===?|~=|>=)\s*\d/m,
    read: requirements
  }
];

/** Carpetas con código de otros o archivos de prueba. */
const IGNORED =
  /(^|\/)(node_modules|bower_components|vendor|third_party|\.yarn|(__)?fixtures(__)?|testdata)\//;

/**
 * De todos los archivos de un repositorio, los que hay que leer: los de bloqueo y,
 * donde no hay uno en su carpeta ni en las de encima, el que dice qué se pide.
 */
export function chooseFiles(paths: string[]): string[] {
  const found = paths
    .filter((path) => !IGNORED.test(path))
    .flatMap((path) => {
      const name = path.split('/').at(-1) ?? '';
      const format = FORMATS.find(({ file }) => file.test(name));
      const folder = path.slice(0, -name.length);
      return format ? [{ path, folder, format }] : [];
    });
  const locks = found.filter(({ format }) => format.isLock);
  const depth = (path: string) => path.split('/').length;
  return found
    .filter(
      ({ folder, format }) =>
        format.isLock ||
        !locks.some(
          (lock) =>
            lock.format.family === format.family &&
            folder.startsWith(lock.folder)
        )
    )
    .map(({ path }) => path)
    .sort((a, b) => depth(a) - depth(b) || a.localeCompare(b));
}

/** Para el selector de archivos: los que no tienen una extensión corriente. */
export const ACCEPT =
  '.json,.lock,.locked,.lockfile,.yaml,.yml,.toml,.txt,.in,.mod,.xml,.pom,.gradle,.kts,.csproj,.fsproj,.vbproj,.props,.targets,.config,.purl,.exs,.rb';

const familyOf = (path: string) => {
  const name = path.split('/').at(-1) ?? '';
  return FORMATS.find(({ file }) => file.test(name))?.family;
};

/** De los archivos de un proyecto, los que completan a otro. */
export const relatedTo = (
  path: string,
  files: { path: string; text: string }[]
): string[] =>
  files
    .filter((f) => f.path !== path && familyOf(f.path) === familyOf(path))
    .map((f) => f.text);

/** Los paquetes de un archivo. Sin nombre, se mira qué tiene dentro. */
export async function readDependencies(
  text: string,
  file = '',
  others: string[] = []
): Promise<Parsed_t> {
  const content = text.replace(/^\uFEFF/, '');
  const found =
    (file && FORMATS.find((format) => format.file.test(file))) ||
    FORMATS.find(({ text: test }) =>
      typeof test === 'function' ? test(content) : test.test(content)
    );
  if (!found) throw new DependencyFileError('unknown');
  const out = new Collector();
  try {
    await found.read(content, out, others);
  } catch {
    throw new DependencyFileError('invalid');
  }
  const { dependencies, skipped, unversioned } = out;
  if (!dependencies.length && !skipped && !unversioned)
    throw new DependencyFileError('empty');
  return { format: found.format, dependencies, skipped, unversioned };
}
