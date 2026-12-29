import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type ElementRef,
  Injector,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { Router } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { answerAgent } from '@app/services/webmcp/form-answer';
import { ToolShellComponent } from '../../shared/tool-shell.component';
import { GithubError, type GithubErrorCode_t } from '../history/github';
import { codeSection } from '../shared/code-section';
import {
  GithubTokenComponent,
  savedToken
} from '../shared/github-token.component';
import { authorCss, hexOf, initialsOf } from './animation/colors';
import { RepoAnimationComponent } from './animation/repo-animation.component';
import { fetchRepo } from './github-repo';
import { REPOSITORY_UI } from './repository.i18n';
import {
  type Repo_t,
  RepoError,
  type RepoMessage_t,
  type RepoSource_t
} from './repository.types';
import { calendar, fileTypes, topAuthors, topFiles, yearOf } from './stats';

/** Filas de cada lista, y las que salen al pedir más. */
const FEW = 8;
const MANY = 50;

/** Aún no está en los tipos de TypeScript: solo la tienen los de Chromium. */
type PickFolder_t = (options: {
  id: string;
  mode: 'read';
}) => Promise<FileSystemDirectoryHandle>;

@Component({
  selector: 'nn-tool-repository',
  imports: [ToolShellComponent, RepoAnimationComponent, GithubTokenComponent],
  templateUrl: './repository.page.html',
  styleUrls: [
    '../../shared/tools.scss',
    '../shared/code.scss',
    './repository.page.scss'
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RepositoryPage {
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  readonly ui = computed(() => REPOSITORY_UI[this.i18n.lang()]);
  readonly section = codeSection('repository');

  readonly address = signal('https://github.com/nonodev96/nonodev96.github.io');
  readonly token = signal('');
  readonly reading = signal(false);
  readonly progress = signal<{ done: number; total: number } | null>(null);
  readonly error = signal('');
  /** Por qué ha fallado GitHub, si ha fallado. */
  readonly failure = signal<GithubErrorCode_t | null>(null);

  readonly repo = signal<Repo_t | null>(null);
  readonly author = signal('');
  readonly chosenYear = signal<number | null>(null);
  /** Con uno ya abierto, el formulario se recoge hasta que se pide otro. */
  readonly choosing = signal(true);
  /** Si se están pidiendo commits más antiguos, y por qué no se ha podido. */
  readonly readingOlder = signal(false);
  readonly olderError = signal('');
  readonly allAuthors = signal(false);
  readonly allFiles = signal(false);

  /** Lo que enseña la animación. */
  readonly animated = computed(() => {
    const repo = this.repo();
    return repo?.isOutlined ? repo.commits : this.detailed();
  });
  /** Si la animación aún espera a que llegue la historia. */
  readonly outlining = signal(false);
  /** Si se están pidiendo todos los commits que faltan, y cuántos van. */
  readonly completing = signal(false);
  readonly growth = signal<{ done: number; total: number } | null>(null);
  readonly busy = computed(() => this.outlining() || this.completing());
  /** Por qué la animación no lo tiene todo, o por dónde va. */
  readonly state = computed(() => {
    const t = this.ui();
    const repo = this.repo();
    const growth = this.growth();
    if (this.completing() && growth)
      return t.completing(this.number(growth.done), this.number(growth.total));
    if (this.busy()) return t.outlining;
    const count = this.number(this.detailed().length);
    const known = repo?.isOutlined ? t.outlined(count) : t.latest(count);
    return this.token() ? known : `${known} ${t.whole}`;
  });
  /** De los que se sabe qué archivos cambian. */
  readonly detailed = computed(() => {
    const repo = this.repo();
    return repo?.commits.slice(repo.filesFrom) ?? [];
  });
  readonly until = computed(() =>
    (this.repo()?.commits ?? []).reduce(
      (max, { time }) => Math.max(max, time),
      0
    )
  );
  readonly commits = computed(() => {
    const commits = this.repo()?.commits ?? [];
    const author = this.author();
    return author ? commits.filter((c) => c.author === author) : commits;
  });
  readonly authors = computed(() => topAuthors(this.repo()?.commits ?? []));
  readonly shownAuthors = computed(() =>
    this.authors().slice(0, this.allAuthors() ? MANY : FEW)
  );
  readonly files = computed(() => topFiles(this.commits()));
  readonly shownFiles = computed(() =>
    this.files().slice(0, this.allFiles() ? MANY : FEW)
  );
  /** Los tipos con más archivos, y el resto juntos. */
  readonly types = computed(() => {
    const all = fileTypes(this.repo()?.files ?? []);
    const shown = all.slice(0, FEW).map((type) => ({
      ...type,
      color: hexOf(type.name)
    }));
    const others = all.slice(FEW).reduce((sum, { count }) => sum + count, 0);
    return others
      ? [
          ...shown,
          { name: this.ui().others, count: others, color: 'var(--swiss-line)' }
        ]
      : shown;
  });
  readonly years = computed(() =>
    [...new Set(this.commits().map(yearOf))].sort((a, b) => b - a)
  );
  readonly year = computed(() => {
    const chosen = this.chosenYear();
    const years = this.years();
    return chosen !== null && years.includes(chosen) ? chosen : years[0];
  });
  readonly days = computed(() => calendar(this.commits(), this.year()));
  readonly yearTotal = computed(() =>
    this.days().reduce((sum, { count }) => sum + count, 0)
  );
  /** En qué columna del calendario empieza cada mes. */
  readonly months = computed(() =>
    this.days().flatMap(({ date }, i) =>
      date.getDate() === 1
        ? [
            {
              name: date.toLocaleDateString(this.i18n.lang(), {
                month: 'short'
              }),
              column: Math.floor((i + this.firstRow() - 1) / 7) + 1
            }
          ]
        : []
    )
  );
  /** Lunes, miércoles y viernes. El 1 de enero de 2024 fue lunes. */
  readonly weekdays = computed(() =>
    [1, 3, 5].map((day) => ({
      row: day + 1,
      name: new Date(2024, 0, day).toLocaleDateString(this.i18n.lang(), {
        weekday: 'short'
      })
    }))
  );
  /** En qué fila empieza el año: la semana empieza en lunes. */
  readonly firstRow = computed(
    () => ((new Date(this.year(), 0, 1).getDay() + 6) % 7) + 1
  );
  readonly few = FEW;
  readonly authorCss = authorCss;
  readonly initialsOf = initialsOf;
  private readonly current = computed(() => new Set(this.repo()?.files));

  private readonly calendarBox = viewChild<ElementRef<HTMLElement>>('calendar');
  private readonly title = viewChild<ElementRef<HTMLElement>>('title');
  private readonly injector = inject(Injector);

  private readonly end = viewChild<ElementRef<HTMLElement>>('end');

  private worker?: Worker;
  private turn = 0;

  constructor() {
    afterNextRender(() => this.token.set(savedToken()));
    inject(DestroyRef).onDestroy(() => this.cancel());
    // Cada vez que se llega al final de los archivos se pide otra tanda.
    afterRenderEffect((onCleanup) => {
      const end = this.end()?.nativeElement;
      if (!end || this.busy()) return;
      const watcher = new IntersectionObserver(([entry]) => {
        // Tras un fallo, solo con el botón: no se gastan más peticiones.
        if (entry.isIntersecting && !this.olderError()) void this.readOlder();
      });
      watcher.observe(end);
      onCleanup(() => watcher.disconnect());
    });
    // Donde no cabe el año entero, se ve lo último que hubo.
    afterRenderEffect(() => {
      const box = this.calendarBox()?.nativeElement;
      const days = this.days();
      if (!box) return;
      const last = days.reduce((at, { count }, i) => (count ? i : at), 0);
      const part = (last + 1) / days.length;
      box.scrollLeft = box.scrollWidth * part - box.clientWidth * 0.9;
    });
  }

  /** Con un token nuevo se reintenta lo que ha fallado. */
  retry(): void {
    if (this.failure()) void this.openGithub();
  }

  /**
   * Donde se puede, con el selector que da la carpeta sin abrir lo que lleva dentro.
   * El otro recorre antes todos los archivos, también node_modules.
   */
  async pick(input: HTMLInputElement): Promise<void> {
    const { showDirectoryPicker } = window as unknown as {
      showDirectoryPicker?: PickFolder_t;
    };
    if (!showDirectoryPicker) {
      input.click();
      return;
    }
    let folder: FileSystemDirectoryHandle;
    try {
      folder = await showDirectoryPicker({ id: 'repo', mode: 'read' });
    } catch (error) {
      if ((error as DOMException).name !== 'AbortError')
        this.error.set(this.ui().errors.unreadable);
      return;
    }
    await this.open(() => this.readFolder(folder.name, folder));
  }

  async pickFiles(input: HTMLInputElement): Promise<void> {
    const files = [...(input.files ?? [])];
    // Para que elegir otra vez la misma carpeta también avise.
    input.value = '';
    if (!files.length) return;
    const [name] = files[0].webkitRelativePath.split('/');
    const all = files.map((file): [string, File] => [
      file.webkitRelativePath.slice(name.length + 1),
      file
    ]);
    // El resto de la carpeta no hace falta, salvo que ya sea la propia .git.
    const git = all.filter(([path]) => path.startsWith('.git/'));
    const source = git.length ? git : all;
    await this.open(() => this.readFolder(name, source));
  }

  submit(event: Event): void {
    event.preventDefault();
    const work = this.openGithub();
    answerAgent(
      event,
      work.then(() => {
        const repo = this.repo();
        if (!repo) return { error: this.error() };
        return {
          repository: repo.name,
          commits: repo.total ?? repo.commits.length,
          commitsRead: repo.commits.length,
          commitsWithFiles: this.detailed().length,
          files: repo.files.length,
          authors: this.authors().slice(0, 10),
          mostChangedFiles: this.files().slice(0, 10)
        };
      })
    );
  }

  /** Con lo demás ya en pantalla, busca el resto de la historia para la animación. */
  private async complete(): Promise<void> {
    const repo = this.repo();
    if (!repo?.outline) return;
    const turn = this.turn;
    const show = (repo: Repo_t) => {
      if (turn === this.turn) this.repo.set(repo);
    };
    const onProgress = (done: number, total: number) => {
      if (turn === this.turn) this.growth.set({ done, total });
    };
    this.outlining.set(true);
    this.completing.set(!!repo.rest);
    try {
      if (!repo.rest || repo.isLong) {
        show(await repo.outline());
        if (turn === this.turn) this.outlining.set(false);
      }
      if (repo.rest) show(await repo.rest(onProgress));
    } catch (error) {
      // La animación se queda con lo que ya hay, y la página lo dice.
      if (turn === this.turn) this.olderError.set(this.message(error));
    } finally {
      if (turn === this.turn) {
        this.outlining.set(false);
        this.completing.set(false);
        this.growth.set(null);
      }
    }
  }

  /** Mira qué archivos cambian en otra tanda de commits más antiguos. */
  async readOlder(): Promise<void> {
    const older = this.repo()?.older;
    if (!older || this.readingOlder() || this.busy()) return;
    const turn = this.turn;
    this.readingOlder.set(true);
    this.olderError.set('');
    try {
      const repo = await older(() => {});
      if (turn === this.turn) this.repo.set(repo);
    } catch (error) {
      if (turn === this.turn) this.olderError.set(this.message(error));
    } finally {
      if (turn === this.turn) this.readingOlder.set(false);
    }
  }

  private openGithub(): Promise<void> {
    return this.open((onProgress) =>
      fetchRepo(this.address(), this.token(), onProgress)
    );
  }

  cancel(): void {
    this.turn++;
    this.worker?.terminate();
    this.worker = undefined;
    this.reading.set(false);
    this.progress.set(null);
  }

  toggleAuthor(name: string): void {
    this.author.update((author) => (author === name ? '' : name));
  }

  /** Si se puede ver en «Historial de Git»: está en GitHub y no se ha borrado. */
  canOpen(path: string): boolean {
    const repo = this.repo();
    return !!repo?.github && !!repo.branch && this.current().has(path);
  }

  openFile(path: string): void {
    const repo = this.repo();
    if (!repo) return;
    const file = `${repo.github}/blob/${repo.branch}/${path}`;
    // No va en la dirección para que Tag Manager no vea el nombre del archivo.
    window.nnShareHash = `#archivo=${encodeURIComponent(file)}`;
    void this.router.navigateByUrl(this.i18n.codeTaskPath('history'));
  }

  /** La carpeta y el nombre de un archivo, para que se lea antes lo que importa. */
  split(path: string): [folder: string, name: string] {
    const at = path.lastIndexOf('/') + 1;
    return [path.slice(0, at), path.slice(at)];
  }

  percent(count: number, total: number): string {
    return (count / total).toLocaleString(this.i18n.lang(), {
      style: 'percent',
      maximumFractionDigits: 1
    });
  }

  number(value: number): string {
    return value.toLocaleString(this.i18n.lang());
  }

  toDate(seconds: number): Date {
    return new Date(seconds * 1000);
  }

  day(date: Date): string {
    return date.toLocaleDateString(this.i18n.lang(), { dateStyle: 'medium' });
  }

  /** Lee un repositorio y lo enseña. Si mientras tanto se pide otro, se descarta. */
  private async open(
    read: (onProgress: (done: number, total: number) => void) => Promise<Repo_t>
  ): Promise<void> {
    this.cancel();
    const turn = this.turn;
    this.error.set('');
    this.failure.set(null);
    this.outlining.set(false);
    this.completing.set(false);
    this.growth.set(null);
    this.readingOlder.set(false);
    this.olderError.set('');
    this.repo.set(null);
    this.author.set('');
    this.chosenYear.set(null);
    this.allAuthors.set(false);
    this.allFiles.set(false);
    this.reading.set(true);
    try {
      const repo = await read((done, total) => {
        if (turn === this.turn) this.progress.set({ done, total });
      });
      if (turn === this.turn) {
        this.repo.set(repo);
        this.choosing.set(false);
        afterNextRender(() => this.title()?.nativeElement.focus(), {
          injector: this.injector
        });
      }
    } catch (error) {
      if (turn === this.turn) {
        this.error.set(this.message(error));
        if (error instanceof GithubError) this.failure.set(error.code);
      }
    } finally {
      if (turn === this.turn) {
        this.cancel();
        // Después de cancel(), que da por acabado lo que hubiera en marcha.
        void this.complete();
      }
    }
  }

  private readFolder(name: string, source: RepoSource_t): Promise<Repo_t> {
    const worker = new Worker(new URL('./repository.worker', import.meta.url), {
      type: 'module'
    });
    this.worker = worker;
    return new Promise((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<RepoMessage_t>) => {
        if (data.kind === 'progress') this.progress.set(data);
        else if (data.kind === 'done') resolve(data.repo);
        else reject(new RepoError(data.code));
      };
      worker.onerror = () => reject(new RepoError('unreadable'));
      worker.postMessage({ name, source });
    });
  }

  private message(error: unknown): string {
    const { errors, limitUntil } = this.ui();
    if (error instanceof RepoError) return errors[error.code];
    if (!(error instanceof GithubError)) throw error;
    if (error.code !== 'limit' || !error.reset) return errors[error.code];
    const time = error.reset.toLocaleTimeString(this.i18n.lang(), {
      timeStyle: 'short'
    });
    return `${errors.limit} ${limitUntil(time)}`;
  }
}
