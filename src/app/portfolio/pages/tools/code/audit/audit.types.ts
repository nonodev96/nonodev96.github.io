/** Los ecosistemas, con el nombre que les da OSV. */
export const ECOSYSTEMS = [
  'npm',
  'PyPI',
  'crates.io',
  'Go',
  'Maven',
  'NuGet',
  'RubyGems',
  'Packagist',
  'Pub',
  'Hex'
] as const;

export type Ecosystem_t = (typeof ECOSYSTEMS)[number];

/** Un paquete de un archivo de dependencias. */
export interface Dependency_t {
  ecosystem: Ecosystem_t;
  name: string;
  version: string;
  /** El archivo no dice la versión exacta, y esta es la mínima que admite. */
  approx?: boolean;
  /** Lo pide el proyecto, no otro paquete. Sin valor, el archivo no lo dice. */
  direct?: boolean;
  /** Solo se usa para desarrollar. */
  dev?: boolean;
}

export type FileErrorCode_t = 'unknown' | 'invalid' | 'empty';

/** Lo que se saca de un archivo. */
export interface Parsed_t {
  /** El nombre del formato: package-lock.json, Cargo.lock… */
  format: string;
  dependencies: Dependency_t[];
  /** Los que no se consultan: locales, de Git o de un registro privado. */
  skipped: number;
  /** Los que no dicen qué versión usan. */
  unversioned: number;
}

export const SEVERITIES = [
  'critical',
  'high',
  'medium',
  'low',
  'unknown'
] as const;

export type Severity_t = (typeof SEVERITIES)[number];

/** Una vulnerabilidad, con los avisos que hablan de ella. */
export interface Vulnerability_t {
  ids: string[];
  summary: string;
  severity: Severity_t;
  /** La primera versión que la corrige, si la hay. */
  fix: string | null;
  /** Es un paquete hecho para atacar, no un fallo. */
  malicious: boolean;
}

export type Update_t = 'major' | 'minor' | 'patch';

export interface Health_t {
  /** Nota de OpenSSF Scorecard, de 0 a 10. */
  score: number | null;
  stars: number | null;
  /** Sin actividad en los últimos 90 días, según Scorecard. */
  inactive: boolean;
}

export interface Audited_t extends Dependency_t {
  key: string;
  files: string[];
  vulnerabilities: Vulnerability_t[];
  severity: Severity_t | null;
  /** La versión que las corrige todas, si la hay. */
  fix: string | null;
  licenses: string[] | null;
  /** Por qué no conviene seguir con él. Vacío, sin motivo; null, no lo está. */
  deprecated: string | null;
  published: string | null;
  /** Dirección del repositorio, sin https://. */
  repository: string | null;
  latest: string | null;
  update: Update_t | null;
  health: Health_t | null;
}
