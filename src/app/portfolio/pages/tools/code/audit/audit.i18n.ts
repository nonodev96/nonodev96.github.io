import type { Lang_t } from '@app/portfolio/i18n/lang';
import type { Step_t } from './audit';
import type { FileErrorCode_t, Severity_t, Update_t } from './audit.types';
import type { Provider_t } from './http';

export const VIEWS = [
  'vulnerable',
  'deprecated',
  'outdated',
  'licenses',
  'all'
] as const;

export type View_t = (typeof VIEWS)[number];

const es = {
  open: 'Abrir archivos',
  drop: 'o suéltalos aquí. Puedes mezclar varios, de lenguajes distintos.',
  formats:
    'JavaScript (package-lock.json, pnpm-lock.yaml, yarn.lock, bun.lock), Python (requirements.txt, poetry.lock, uv.lock, pyproject.toml), Rust, Go, Java y Kotlin (pom.xml, Gradle), .NET, Ruby, PHP, Dart, Elixir e inventarios SBOM.',
  paste: 'O pega aquí el contenido de uno',
  pasted: 'Texto pegado',
  sample: 'Probar con un ejemplo',
  files: 'Archivos',
  remove: (name: string) => `Quitar ${name}`,
  fileCount: (n: number) => (n === 1 ? '1 paquete' : `${n} paquetes`),
  skipped: (n: number) =>
    n === 1
      ? '1 no se consulta: es local, de Git o de un registro privado o no compatible'
      : `${n} no se consultan: son locales, de Git o de un registro privado o no compatible`,
  unversioned: (n: number) =>
    n === 1
      ? '1 no dice su versión y no se puede auditar'
      : `${n} no dicen su versión y no se pueden auditar`,
  fileErrors: {
    unknown:
      'no reconozco el formato. Si lo has pegado, prueba a abrir el archivo con su nombre original.',
    invalid: 'no se puede leer. Puede estar incompleto o mal escrito.',
    empty: 'no tiene ningún paquete.',
    tooLarge: 'ocupa más de 100 MB.',
    binary: 'no es un archivo de texto.'
  } satisfies Record<FileErrorCode_t | 'tooLarge' | 'binary', string>,
  nothing: 'Abre o pega un archivo de dependencias para auditarlo.',
  noPackages: 'No hay ningún paquete con versión que se pueda consultar.',
  privacy:
    'El archivo se lee en tu navegador. Al auditar se envían los nombres y las versiones de los paquetes a OSV.dev, deps.dev y el registro de cada lenguaje.',
  start: 'Auditar',
  cancel: 'Cancelar',
  steps: {
    vulnerabilities: 'Buscando vulnerabilidades…',
    advisories: 'Leyendo los avisos…',
    versions: 'Mirando licencias y fechas…',
    packages: 'Mirando versiones nuevas y la salud de los proyectos…'
  } satisfies Record<Step_t, string>,
  results: 'Resultado',
  summary: (vulnerable: number, total: number) =>
    vulnerable
      ? `${vulnerable} de ${total} ${total === 1 ? 'paquete' : 'paquetes'} con vulnerabilidades conocidas.`
      : total === 1
        ? 'El paquete no tiene vulnerabilidades conocidas.'
        : `Ninguno de los ${total} paquetes tiene vulnerabilidades conocidas.`,
  notChecked: (total: number) =>
    `No se han podido buscar vulnerabilidades en ${total === 1 ? 'el paquete' : `los ${total} paquetes`}.`,
  failures: {
    osv: (n: number | 'all') =>
      n === 'all'
        ? 'OSV.dev no responde: faltan las vulnerabilidades. Que no salga ninguna no quiere decir que no las haya.'
        : `No se ha podido leer el detalle de ${n} ${n === 1 ? 'aviso' : 'avisos'} de OSV.dev.`,
    depsDev: (n: number | 'all'): string =>
      n === 'all'
        ? 'deps.dev no responde: faltan licencias, fechas y la salud de los proyectos.'
        : 'deps.dev no ha dado la salud de los proyectos.',
    registries: (n: number | 'all') =>
      n === 'all'
        ? 'Los registros de paquetes no responden: no se sabe si hay versiones nuevas.'
        : `No se ha podido mirar la última versión de ${n} ${n === 1 ? 'paquete' : 'paquetes'}.`
  } satisfies Record<Provider_t, (n: number | 'all') => string>,
  retry: 'Volver a intentarlo',
  severities: {
    critical: 'Crítica',
    high: 'Alta',
    medium: 'Media',
    low: 'Baja',
    unknown: 'Sin puntuar'
  } satisfies Record<Severity_t, string>,
  bySeverity: 'Paquetes según su vulnerabilidad más grave',
  view: 'Qué ver',
  views: {
    vulnerable: 'Vulnerables',
    deprecated: 'Abandonados',
    outdated: 'Con versión nueva',
    licenses: 'Licencias a revisar',
    all: 'Todos'
  } satisfies Record<View_t, string>,
  licensesHelp:
    'Salen los que obligan a publicar tu código en algunos casos (como GPL o AGPL), los que no tienen licencia y los que tienen una poco corriente.',
  search: 'Buscar por nombre',
  noDev: 'Sin los de desarrollo',
  empty: 'No hay ninguno.',
  more: (n: number) => `Enseñar ${n} más`,
  pending: (n: number) =>
    `Para no hacer demasiadas peticiones, faltan por mirar las versiones nuevas y la salud de ${n} ${n === 1 ? 'paquete indirecto' : 'paquetes indirectos'}.`,
  inspect: 'Mirarlos también',
  malicious: 'Malicioso',
  deprecated: 'Abandonado',
  inactive: 'Sin actividad',
  dev: 'Desarrollo',
  updateTo: (version: string) => `Actualiza a ${version}`,
  noFix: 'Sin versión que lo corrija todo',
  newVersion: (version: string) => `Hay ${version}`,
  updates: {
    major: 'cambio mayor',
    minor: 'cambio menor',
    patch: 'corrección'
  } satisfies Record<Update_t, string>,
  vulnerabilities: 'Vulnerabilidades',
  fixedIn: (version: string) => `Corregida en ${version}`,
  notFixed: 'Sin corregir',
  noDetail: 'No se ha podido leer el detalle.',
  fields: {
    file: 'Archivo',
    use: 'Uso',
    license: 'Licencia',
    published: 'Publicada',
    latest: 'Última versión',
    repository: 'Repositorio',
    score: 'OpenSSF Scorecard',
    deprecated: 'Aviso'
  },
  direct: 'Lo pide tu proyecto',
  indirect: 'Lo pide otro paquete',
  approx: 'El archivo admite varias versiones: se ha mirado la mínima',
  noLicense: 'No indica ninguna',
  oddLicense: 'Poco corriente',
  unknown: 'No se sabe',
  isLatest: 'Es la última',
  stars: (n: string) => `${n} estrellas`,
  outOf: (score: string) => `${score} de 10`,
  noActivity: 'sin actividad en los últimos 90 días',
  noReason: 'Quien lo mantiene lo ha marcado como abandonado.',
  replacedBy: (name: string) => `Abandonado. Lo sustituye ${name}.`,
  seeOn: 'Ver en deps.dev',
  download: 'Descargar CSV',
  csvName: 'auditoria.csv',
  csv: [
    'Ecosistema',
    'Paquete',
    'Versión',
    'Gravedad',
    'Vulnerabilidades',
    'Corregido en',
    'Última versión',
    'Licencia',
    'Aviso',
    'Scorecard',
    'Archivos'
  ]
};

export type AuditUi_t = typeof es;

const en: AuditUi_t = {
  open: 'Open files',
  drop: 'or drop them here. You can mix several, from different languages.',
  formats:
    'JavaScript (package-lock.json, pnpm-lock.yaml, yarn.lock, bun.lock), Python (requirements.txt, poetry.lock, uv.lock, pyproject.toml), Rust, Go, Java and Kotlin (pom.xml, Gradle), .NET, Ruby, PHP, Dart, Elixir and SBOM inventories.',
  paste: 'Or paste the contents of one here',
  pasted: 'Pasted text',
  sample: 'Try an example',
  files: 'Files',
  remove: (name) => `Remove ${name}`,
  fileCount: (n) => (n === 1 ? '1 package' : `${n} packages`),
  skipped: (n) =>
    n === 1
      ? '1 is not checked: it is local, from Git, or from a private or unsupported registry'
      : `${n} are not checked: they are local, from Git, or from a private or unsupported registry`,
  unversioned: (n) =>
    n === 1
      ? '1 does not say its version and cannot be audited'
      : `${n} do not say their version and cannot be audited`,
  fileErrors: {
    unknown:
      'format not recognised. If you pasted it, try opening the file with its original name.',
    invalid: 'it cannot be read. It may be incomplete or malformed.',
    empty: 'it has no packages.',
    tooLarge: 'it is larger than 100 MB.',
    binary: 'it is not a text file.'
  },
  nothing: 'Open or paste a dependency file to audit it.',
  noPackages: 'There are no packages with a version that can be checked.',
  privacy:
    'The file is read in your browser. When you audit it, the names and versions of the packages are sent to OSV.dev, deps.dev and the registry of each language.',
  start: 'Audit',
  cancel: 'Cancel',
  steps: {
    vulnerabilities: 'Looking for vulnerabilities…',
    advisories: 'Reading the advisories…',
    versions: 'Checking licenses and dates…',
    packages: 'Checking for new versions and project health…'
  },
  results: 'Result',
  summary: (vulnerable, total) =>
    vulnerable
      ? `${vulnerable} of ${total} ${total === 1 ? 'package' : 'packages'} with known vulnerabilities.`
      : total === 1
        ? 'The package has no known vulnerabilities.'
        : `None of the ${total} packages has known vulnerabilities.`,
  notChecked: (total) =>
    `Vulnerabilities could not be checked for ${total === 1 ? 'the package' : `the ${total} packages`}.`,
  failures: {
    osv: (n) =>
      n === 'all'
        ? 'OSV.dev is not responding, so vulnerabilities are missing. Seeing none does not mean there are none.'
        : `The details of ${n} OSV.dev ${n === 1 ? 'advisory' : 'advisories'} could not be read.`,
    depsDev: (n) =>
      n === 'all'
        ? 'deps.dev is not responding: licenses, dates and project health are missing.'
        : 'deps.dev did not return the health of the projects.',
    registries: (n) =>
      n === 'all'
        ? 'The package registries are not responding: new versions are unknown.'
        : `The latest version of ${n} ${n === 1 ? 'package' : 'packages'} could not be checked.`
  },
  retry: 'Try again',
  severities: {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    unknown: 'Not scored'
  },
  bySeverity: 'Packages by their most serious vulnerability',
  view: 'What to show',
  views: {
    vulnerable: 'Vulnerable',
    deprecated: 'Abandoned',
    outdated: 'With a new version',
    licenses: 'Licenses to review',
    all: 'All'
  },
  licensesHelp:
    'These require you to publish your code in some cases (such as GPL or AGPL), have no license or have an uncommon one.',
  search: 'Search by name',
  noDev: 'Without development ones',
  empty: 'There are none.',
  more: (n) => `Show ${n} more`,
  pending: (n) =>
    `To avoid too many requests, new versions and project health have not been checked for ${n} indirect ${n === 1 ? 'package' : 'packages'}.`,
  inspect: 'Check them too',
  malicious: 'Malicious',
  deprecated: 'Abandoned',
  inactive: 'Inactive',
  dev: 'Development',
  updateTo: (version) => `Update to ${version}`,
  noFix: 'No version fixes everything',
  newVersion: (version) => `${version} available`,
  updates: { major: 'major', minor: 'minor', patch: 'patch' },
  vulnerabilities: 'Vulnerabilities',
  fixedIn: (version) => `Fixed in ${version}`,
  notFixed: 'Not fixed',
  noDetail: 'The details could not be read.',
  fields: {
    file: 'File',
    use: 'Use',
    license: 'License',
    published: 'Published',
    latest: 'Latest version',
    repository: 'Repository',
    score: 'OpenSSF Scorecard',
    deprecated: 'Notice'
  },
  direct: 'Required by your project',
  indirect: 'Required by another package',
  approx: 'The file allows several versions: the lowest was checked',
  noLicense: 'None stated',
  oddLicense: 'Uncommon',
  unknown: 'Unknown',
  isLatest: 'This is the latest',
  stars: (n) => `${n} stars`,
  outOf: (score) => `${score} out of 10`,
  noActivity: 'no activity in the last 90 days',
  noReason: 'Its maintainers have marked it as abandoned.',
  replacedBy: (name) => `Abandoned. Replaced by ${name}.`,
  seeOn: 'View on deps.dev',
  download: 'Download CSV',
  csvName: 'audit.csv',
  csv: [
    'Ecosystem',
    'Package',
    'Version',
    'Severity',
    'Vulnerabilities',
    'Fixed in',
    'Latest version',
    'License',
    'Notice',
    'Scorecard',
    'Files'
  ]
};

export const AUDIT_UI: Record<Lang_t, AuditUi_t> = { es, en };
