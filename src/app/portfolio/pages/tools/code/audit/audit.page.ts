import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { answerAgent } from '@app/services/webmcp/form-answer';
import { downloadBlob } from '../../shared/download';
import { ToolShellComponent } from '../../shared/tool-shell.component';
import { writeCsv } from '../csv/csv';
import { GithubError, type GithubErrorCode_t } from '../history/github';
import { codeSection } from '../shared/code-section';
import {
  GithubTokenComponent,
  savedToken
} from '../shared/github-token.component';
import { readTextFile, TextFileError } from '../shared/text-file';
import {
  audit,
  inspect,
  needsReview,
  type Progress_t,
  type Report_t,
  sortPackages
} from './audit';
import { AUDIT_UI, VIEWS, type View_t } from './audit.i18n';
import {
  type Audited_t,
  type FileErrorCode_t,
  type Parsed_t,
  SEVERITIES
} from './audit.types';
import { depsDevUrl } from './deps-dev';
import {
  ACCEPT,
  DependencyFileError,
  readDependencies,
  relatedTo
} from './formats';
import { parseRepoLink, readRepoFiles } from './github-files';
import { PROVIDERS } from './http';
import { advisoryUrl } from './osv';

interface OpenFile_t {
  id: number;
  name: string;
  /** Viene del repositorio, y se quita al leer otro. */
  isFromRepo: boolean;
  parsed: Parsed_t | null;
  error: FileErrorCode_t | 'tooLarge' | 'binary' | null;
}

/** Los paquetes que salen cada vez. */
const STEP = 50;

/** Uno de cada lenguaje, con algo que contar. */
const SAMPLE = `pkg:npm/lodash@4.17.15
pkg:npm/request@2.88.2
pkg:pypi/django@3.2.0
pkg:cargo/time@0.1.40
pkg:golang/github.com/gin-gonic/gin@v1.6.0
pkg:maven/org.apache.logging.log4j/log4j-core@2.14.1
pkg:nuget/Newtonsoft.Json@12.0.1
pkg:gem/rack@2.0.1
pkg:composer/swiftmailer/swiftmailer@6.2.0
pkg:pub/http@0.13.0
pkg:hex/phoenix@1.8.0`;

const IN_VIEW: Record<View_t, (item: Audited_t) => boolean> = {
  vulnerable: (item) => item.vulnerabilities.length > 0,
  deprecated: (item) => item.deprecated !== null,
  outdated: (item) => item.update !== null,
  licenses: (item) => needsReview(item.licenses),
  all: () => true
};

@Component({
  selector: 'nn-tool-audit',
  imports: [GithubTokenComponent, ToolShellComponent],
  templateUrl: './audit.page.html',
  styleUrls: [
    '../../shared/tools.scss',
    '../shared/code.scss',
    './audit.page.scss'
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AuditPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => AUDIT_UI[this.i18n.lang()]);
  readonly section = codeSection('audit');
  readonly accept = ACCEPT;
  readonly views = VIEWS;
  readonly severities = SEVERITIES;
  readonly advisoryUrl = advisoryUrl;
  readonly depsDevUrl = depsDevUrl;

  readonly address = signal('');
  readonly token = signal('');
  /** Se están leyendo los archivos del repositorio. */
  readonly reading = signal(false);
  readonly repoError = signal('');
  readonly repoNote = signal('');
  /** Por qué ha fallado GitHub, si ha fallado. */
  readonly failure = signal<GithubErrorCode_t | null>(null);

  readonly files = signal<OpenFile_t[]>([]);
  readonly text = signal('');
  readonly over = signal(false);
  readonly error = signal('');
  readonly progress = signal<Progress_t | null>(null);
  readonly report = signal<Report_t | null>(null);

  readonly view = signal<View_t>('vulnerable');
  readonly query = signal('');
  readonly noDev = signal(false);
  private readonly limit = signal(STEP);

  readonly hasDev = computed(
    () => this.report()?.packages.some(({ dev }) => dev) ?? false
  );
  /** Los que cuentan, antes de elegir qué ver. */
  private readonly scope = computed(() => {
    const packages = this.report()?.packages ?? [];
    return this.noDev() ? packages.filter(({ dev }) => !dev) : packages;
  });
  readonly total = computed(() => this.scope().length);
  readonly counts = computed(
    () =>
      Object.fromEntries(
        VIEWS.map((view) => [view, this.scope().filter(IN_VIEW[view]).length])
      ) as Record<View_t, number>
  );
  readonly bySeverity = computed(() =>
    SEVERITIES.map((severity) => ({
      severity,
      count: this.scope().filter((item) => item.severity === severity).length
    })).filter(({ count }) => count)
  );
  readonly found = computed(() => {
    const text = this.query().trim().toLowerCase();
    return sortPackages(
      this.scope().filter(
        (item) =>
          IN_VIEW[this.view()](item) && item.name.toLowerCase().includes(text)
      )
    );
  });
  readonly shown = computed(() => this.found().slice(0, this.limit()));
  readonly left = computed(() =>
    Math.min(this.found().length - this.shown().length, STEP)
  );
  readonly failures = computed(() => {
    const failures = this.report()?.failures ?? {};
    return PROVIDERS.flatMap((provider) => {
      const count = failures[provider];
      return count ? [this.ui().failures[provider](count)] : [];
    });
  });

  private nextId = 0;
  private running: AbortController | null = null;

  constructor() {
    afterNextRender(() => this.token.set(savedToken()));
    inject(DestroyRef).onDestroy(() => this.running?.abort());
  }

  pick(field: HTMLInputElement): void {
    const files = [...(field.files ?? [])];
    // Para poder volver a elegir el mismo archivo si ha cambiado.
    field.value = '';
    void this.add(files);
  }

  drop(event: DragEvent): void {
    this.over.set(false);
    const files = [...(event.dataTransfer?.files ?? [])];
    // Sin archivos es texto arrastrado: lo pone el propio campo.
    if (!files.length) return;
    event.preventDefault();
    void this.add(files);
  }

  private async add(files: File[]): Promise<void> {
    this.error.set('');
    for (const file of files) {
      const entry = await this.parse(file.name, () => readTextFile(file));
      this.files.update((list) => [...list, entry]);
    }
  }

  private async parse(
    path: string,
    read: () => Promise<string>,
    /** Los demás del repositorio que lo completan, si viene de uno. */
    others?: string[]
  ): Promise<OpenFile_t> {
    const entry = { id: this.nextId++, name: path, isFromRepo: !!others };
    try {
      const name = path.split('/').at(-1);
      const parsed = await readDependencies(await read(), name, others);
      return { ...entry, parsed, error: null };
    } catch (error) {
      const known =
        error instanceof DependencyFileError || error instanceof TextFileError;
      return { ...entry, parsed: null, error: known ? error.code : 'invalid' };
    }
  }

  /** Lee los archivos de dependencias del repositorio y los audita. */
  async openRepo(): Promise<void> {
    const t = this.ui();
    this.cancel();
    const run = new AbortController();
    this.running = run;
    this.repoError.set('');
    this.repoNote.set('');
    this.failure.set(null);
    this.error.set('');
    this.report.set(null);
    this.files.update((list) => list.filter(({ isFromRepo }) => !isFromRepo));
    if (this.text() === SAMPLE) this.text.set('');
    this.reading.set(true);
    try {
      const link = parseRepoLink(this.address());
      if (!link) throw new GithubError('url');
      const { files, left } = await readRepoFiles(link, this.token());
      const all = await Promise.all(
        files.map(({ path, text }) =>
          this.parse(path, async () => text, relatedTo(path, files))
        )
      );
      // Un proyecto tiene archivos sin dependencias, como settings.gradle: no es un fallo.
      const entries = all.filter(({ error }) => error !== 'empty');
      if (run.signal.aborted) return;
      if (!entries.length) {
        this.repoError.set(t.repoErrors.noFiles);
        return;
      }
      this.files.update((list) => [...list, ...entries]);
      if (left) this.repoNote.set(t.repoLeft(left));
    } catch (error) {
      if (run.signal.aborted) return;
      if (!(error instanceof GithubError)) {
        this.repoError.set(t.repoErrors.network);
        return;
      }
      this.failure.set(error.code);
      const time = error.reset?.toLocaleTimeString(this.i18n.lang(), {
        timeStyle: 'short'
      });
      this.repoError.set(
        `${t.repoErrors[error.code]}${time ? ` ${t.limitUntil(time)}` : ''}`
      );
      return;
    } finally {
      if (this.running === run) this.reading.set(false);
    }
    await this.start();
  }

  /** Con un token nuevo se reintenta lo que ha fallado. */
  retry(): void {
    if (this.failure()) void this.openRepo();
  }

  remove(id: number): void {
    this.files.update((list) => list.filter((file) => file.id !== id));
  }

  /** Lo que tiene un archivo y lo que no se va a mirar. */
  describe({ dependencies, skipped, unversioned }: Parsed_t): string {
    const t = this.ui();
    return [
      t.fileCount(dependencies.length),
      ...(skipped ? [t.skipped(skipped)] : []),
      ...(unversioned ? [t.unversioned(unversioned)] : [])
    ].join('. ');
  }

  readonly pastedNote = signal('');

  submit(event: Event): void {
    event.preventDefault();
    answerAgent(
      event,
      this.start().then(() => this.answer())
    );
  }

  submitRepo(event: Event): void {
    event.preventDefault();
    answerAgent(
      event,
      this.openRepo().then(() => this.answer())
    );
  }

  /** Lo que se responde a un agente de IA. */
  private answer(): unknown {
    const error = this.repoError() || this.error();
    if (error) return { error };
    return {
      failures: this.failures(),
      files: this.files().map(({ name }) => name),
      total: this.total(),
      vulnerable: this.report()
        ?.packages.filter(IN_VIEW.vulnerable)
        .map(({ ecosystem, name, version, severity, fix, ...rest }) => ({
          ecosystem,
          name,
          version,
          severity,
          fix,
          ids: rest.vulnerabilities.flatMap(({ ids }) => ids)
        }))
    };
  }

  trySample(): void {
    this.text.set(SAMPLE);
    void this.start();
  }

  async start(): Promise<void> {
    this.cancel();
    const run = new AbortController();
    this.running = run;
    const t = this.ui();
    this.error.set('');
    this.pastedNote.set('');
    this.report.set(null);
    this.progress.set(null);
    const files = this.files().flatMap(({ name, parsed }) =>
      parsed ? [{ name, dependencies: parsed.dependencies }] : []
    );
    if (this.text().trim())
      try {
        const parsed = await readDependencies(this.text());
        if (run.signal.aborted) return;
        files.push({ name: t.pasted, dependencies: parsed.dependencies });
        this.pastedNote.set(`${parsed.format}: ${this.describe(parsed)}.`);
      } catch (error) {
        const code =
          error instanceof DependencyFileError ? error.code : 'invalid';
        this.error.set(`${t.pasted}: ${t.fileErrors[code]}`);
        return;
      }
    if (!files.some(({ dependencies }) => dependencies.length)) {
      this.error.set(files.length ? t.noPackages : t.nothing);
      return;
    }
    try {
      const report = await audit(files, run.signal, (progress) =>
        this.progress.set(progress)
      );
      this.report.set(report);
      this.view.set(
        report.packages.some(IN_VIEW.vulnerable) ? 'vulnerable' : 'all'
      );
      this.noDev.set(false);
      this.query.set('');
      this.limit.set(STEP);
    } catch (error) {
      if (!run.signal.aborted) throw error;
    } finally {
      if (this.running === run) this.progress.set(null);
    }
  }

  cancel(): void {
    this.running?.abort();
    this.progress.set(null);
    this.reading.set(false);
  }

  /** Mira los paquetes indirectos que se habían dejado. */
  async inspectRest(): Promise<void> {
    const report = this.report();
    if (!report) return;
    this.running?.abort();
    const run = new AbortController();
    this.running = run;
    const pending = new Set(report.pending);
    try {
      await inspect(
        report,
        report.packages.filter(({ key }) => pending.has(key)),
        run.signal,
        (progress) => this.progress.set(progress)
      );
      this.report.set({
        ...report,
        packages: [...report.packages],
        pending: []
      });
    } catch (error) {
      if (!run.signal.aborted) throw error;
    } finally {
      if (this.running === run) this.progress.set(null);
    }
  }

  show(view: View_t): void {
    this.view.set(view);
    this.limit.set(STEP);
  }

  more(): void {
    this.limit.update((limit) => limit + STEP);
  }

  date(value: string): string {
    return new Date(value).toLocaleDateString(this.i18n.lang(), {
      dateStyle: 'medium'
    });
  }

  number(value: number): string {
    return value.toLocaleString(this.i18n.lang());
  }

  license(licenses: string[] | null): string {
    const t = this.ui();
    if (!licenses) return t.unknown;
    if (!licenses.length) return t.noLicense;
    return licenses
      .map((name) => (name === 'non-standard' ? t.oddLicense : name))
      .join(', ');
  }

  notice(text: string): string {
    const t = this.ui();
    if (!text) return t.noReason;
    return text.startsWith('→ ') ? t.replacedBy(text.slice(2)) : text;
  }

  download(): void {
    const t = this.ui();
    const rows = sortPackages(this.scope()).map((item) => [
      item.ecosystem,
      item.name,
      item.version,
      item.severity ? t.severities[item.severity] : '',
      item.vulnerabilities.flatMap(({ ids }) => ids).join(' '),
      item.fix ?? '',
      item.latest ?? '',
      this.license(item.licenses),
      item.deprecated === null ? '' : this.notice(item.deprecated),
      item.health?.score == null ? '' : String(item.health.score),
      item.files.join(' ')
    ]);
    // Con la marca del principio, Excel lee bien las tildes.
    const csv = `\uFEFF${writeCsv({ header: t.csv, rows }, ',')}`;
    downloadBlob(new Blob([csv], { type: 'text/csv' }), t.csvName);
  }
}
