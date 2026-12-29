import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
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

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { ThemeService } from '@app/services/theme/theme.service';
import { answerAgent } from '@app/services/webmcp/form-answer';
import { CopyButtonComponent } from '../../shared/copy-button.component';
import { ToolShellComponent } from '../../shared/tool-shell.component';
import { CODE_UI } from '../code.i18n';
import { THEMES } from '../image/themes';
import {
  colorize,
  type Language_t,
  languageOf,
  type Piece_t
} from '../image/tokens';
import { codeSection } from '../shared/code-section';
import { fullscreen } from '../shared/fullscreen';
import {
  GithubTokenComponent,
  savedToken
} from '../shared/github-token.component';
import { MAX_EDITABLE } from '../shared/text-file';
import { buildRows, onlyChanges, type Row_t } from './diff';
import {
  type ChangedFile_t,
  type Commit_t,
  type CommitFiles_t,
  type FileHistory,
  type FileRef_t,
  fetchCommitFiles,
  fileUrl,
  GithubError,
  type GithubErrorCode_t,
  openHistory,
  parseFileUrl,
  type Quota_t
} from './github';

/** Con qué empieza un enlace a un historial. También está en src/index.html. */
const LINK = '#archivo=';

/** Con más líneas que estas no se anima: sería lento y no se seguiría. */
const MAX_ANIMATED = 200;

/** Lo que duran juntas las animaciones de history.page.scss. */
const MOVE_MS = 500;

/** Los commits que salen cada vez, y a cuántos píxeles del borde salen más. */
const STEP = 10;
const NEAR = 200;

/** Con más archivos que estos se puede filtrar la lista. */
const MANY_FILES = 10;

interface View_t {
  rows: Row_t[];
  text: string;
  added: number;
  removed: number;
  /** No hay versión anterior. */
  first: boolean;
  /** Este commit borró el archivo. */
  gone: boolean;
}

@Component({
  selector: 'nn-tool-history',
  imports: [
    NgTemplateOutlet,
    ToolShellComponent,
    CopyButtonComponent,
    GithubTokenComponent
  ],
  templateUrl: './history.page.html',
  styleUrls: [
    '../../shared/tools.scss',
    '../shared/code.scss',
    './history.page.scss'
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HistoryPage {
  private readonly i18n = inject(I18nService);
  private readonly theme = inject(ThemeService);
  private readonly injector = inject(Injector);
  private readonly viewer = viewChild<ElementRef<HTMLElement>>('viewer');
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');
  private readonly code = viewChild<ElementRef<HTMLElement>>('code');
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].history);
  readonly section = codeSection('history');
  readonly colors = computed(
    () => THEMES[this.theme.dark() ? 'dark' : 'light']
  );

  readonly address = signal(
    'https://github.com/nonodev96/nonodev96.github.io/blob/main/src/app/app.routes.ts'
  );
  readonly token = signal('');
  readonly opening = signal(false);
  readonly error = signal('');
  /** Por qué ha fallado GitHub, si ha fallado. */
  readonly failure = signal<GithubErrorCode_t | null>(null);

  readonly file = signal<FileRef_t | null>(null);
  /** Del más nuevo al más antiguo. */
  readonly commits = signal<Commit_t[]>([]);
  readonly hasMore = signal(false);
  readonly loadingMore = signal(false);
  readonly quota = signal<Quota_t | null>(null);
  readonly timeline = computed(() => [...this.commits()].reverse());

  readonly index = signal(0);
  readonly commit = computed(() => this.commits().at(this.index()) ?? null);
  readonly canGoOlder = computed(
    () => this.index() < this.commits().length - 1 || this.hasMore()
  );
  readonly view = signal<View_t | null>(null);
  readonly loading = signal(false);
  readonly versionError = signal('');
  readonly changesOnly = signal(false);
  readonly items = computed(() => {
    const rows = this.view()?.rows ?? [];
    return this.changesOnly() ? onlyChanges(rows) : rows;
  });
  /** Las líneas que entran y salen se animan. */
  readonly moving = signal(false);
  readonly linkCopied = signal(false);

  /** Los archivos del commit que se está viendo, si se han pedido. */
  readonly files = signal<CommitFiles_t | null>(null);
  readonly filesOpen = signal(false);
  readonly filesError = signal('');
  readonly filter = signal('');
  readonly canFilter = computed(
    () => (this.files()?.files.length ?? 0) > MANY_FILES
  );
  readonly shownFiles = computed(() => {
    const text = this.filter().trim().toLowerCase();
    return (this.files()?.files ?? []).filter(({ path }) =>
      path.toLowerCase().includes(text)
    );
  });

  /** A pantalla completa. */
  readonly full = fullscreen(this.viewer);

  private history: FileHistory | null = null;
  /** Los commits que se enseñan de los que ya han llegado, que vienen de cien en cien. */
  private visible = STEP;
  private readonly filesOf = new Map<string, CommitFiles_t>();
  private language: Language_t | null = null;
  /** Lo último pedido: lo anterior, si llega tarde, se descarta. */
  private opened = 0;
  private shown = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private settle?: ReturnType<typeof setTimeout>;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      this.token.set(savedToken());
      const fromLink = () => {
        const hash = window.nnShareHash ?? location.hash;
        delete window.nnShareHash;
        if (!hash.startsWith(LINK)) return;
        try {
          const path = decodeURIComponent(hash.slice(LINK.length));
          this.address.set(`https://github.com/${path}`);
        } catch {
          return;
        }
        void this.open();
      };
      window.addEventListener('hashchange', fromLink);
      destroyRef.onDestroy(() =>
        window.removeEventListener('hashchange', fromLink)
      );
      fromLink();
    });
    destroyRef.onDestroy(() => {
      this.opened++;
      this.shown++;
      clearTimeout(this.timer);
      clearTimeout(this.settle);
    });
  }

  async toggleFull(): Promise<void> {
    await this.full.toggle();
    // El cambio de tamaño corta el desplazamiento que haya en marcha.
    this.centerCommit();
    this.scrollToChange();
  }

  setChangesOnly(value: boolean): void {
    this.moving.set(false);
    this.changesOnly.set(value);
  }

  /** Con un token nuevo se reintenta lo que ha fallado. */
  retry(): void {
    if (this.failure()) void this.open();
  }

  submit(event: Event): void {
    event.preventDefault();
    answerAgent(
      event,
      this.open().then(() =>
        this.error()
          ? { error: this.error() }
          : {
              file: this.file(),
              commits: this.commits()
                .slice(0, 20)
                .map(({ sha, title, author, date, url }) => ({
                  sha,
                  title,
                  author,
                  date,
                  url
                }))
            }
      )
    );
  }

  async open(): Promise<void> {
    const turn = ++this.opened;
    this.shown++;
    void this.full.leave();
    this.error.set('');
    this.failure.set(null);
    this.versionError.set('');
    this.linkCopied.set(false);
    this.history = null;
    this.commits.set([]);
    this.view.set(null);
    this.quota.set(null);
    this.filesOf.clear();
    this.opening.set(true);
    try {
      const file = parseFileUrl(this.address());
      if (!file) throw new GithubError('url');
      const history = await openHistory(file, this.token());
      if (turn !== this.opened) return;
      this.use(history, 0);
    } catch (error) {
      if (turn === this.opened) {
        this.error.set(this.message(error));
        if (error instanceof GithubError) this.failure.set(error.code);
      }
      return;
    } finally {
      if (turn === this.opened) this.opening.set(false);
    }
    await this.show();
  }

  /** Al desplegar la lista se piden los archivos. Cada commit gasta una petición. */
  async toggleFiles(open: boolean): Promise<void> {
    this.filesOpen.set(open);
    const file = this.file();
    const commit = this.commit();
    if (!open || this.files() || !file || !commit || !this.history) return;
    this.filesError.set('');
    try {
      const files = await fetchCommitFiles(
        file.repo,
        commit.sha,
        this.token(),
        this.history.isPrivate
      );
      this.filesOf.set(commit.sha, files);
      if (files.quota) this.quota.set(files.quota);
      if (this.commit()?.sha === commit.sha) this.files.set(files);
    } catch (error) {
      if (this.commit()?.sha === commit.sha)
        this.filesError.set(this.message(error));
    }
  }

  /** Pasa al historial de otro archivo sin moverse del commit. */
  async openFile({ path }: ChangedFile_t): Promise<void> {
    const file = this.file();
    const commit = this.commit();
    if (!file || !commit || path === file.path) return;
    const turn = ++this.opened;
    this.shown++;
    this.filesError.set('');
    this.linkCopied.set(false);
    this.opening.set(true);
    try {
      const target = { ...file, path };
      let history = await openHistory(target, this.token());
      let index = findCommit(history, commit);
      // Está más atrás de lo que cabe en una página: se empieza en él.
      if (index < 0) {
        history = await openHistory(
          { ...target, ref: commit.sha },
          this.token()
        );
        index = 0;
      }
      if (turn !== this.opened) return;
      this.view.set(null);
      this.address.set(fileUrl(history.file));
      this.use(history, index);
    } catch (error) {
      if (turn !== this.opened) return;
      this.filesError.set(this.message(error));
      this.loading.set(false);
      return;
    } finally {
      if (turn === this.opened) this.opening.set(false);
    }
    await this.show();
  }

  select(commit: Commit_t): void {
    this.index.set(this.commits().indexOf(commit));
    void this.show();
  }

  /** Pasa a otra versión: 1 es la anterior en el tiempo; -1, la siguiente. */
  async step(by: 1 | -1): Promise<void> {
    if (this.index() + by >= this.commits().length && !(await this.more()))
      return;
    const last = this.commits().length - 1;
    this.index.update((i) => Math.min(Math.max(i + by, 0), last));
    await this.show();
  }

  /** Al acercarse al principio de la lista salen más. */
  onScroll({ scrollLeft }: HTMLElement): void {
    if (scrollLeft < NEAR && this.hasMore() && !this.loadingMore())
      void this.more();
  }

  /** Enseña commits más antiguos, y los pide si no han llegado. Devuelve si ha podido. */
  async more(): Promise<boolean> {
    const history = this.history;
    if (!history) return false;
    const strip = this.strip()?.nativeElement;
    const right = strip ? strip.scrollWidth - strip.scrollLeft : 0;
    this.loadingMore.set(true);
    this.versionError.set('');
    try {
      if (this.visible >= history.commits.length) await history.loadMore();
      if (history !== this.history) return false;
      this.visible = Math.min(this.visible, this.commits().length) + STEP;
      this.sync();
      // Los nuevos entran por la izquierda: que no se mueva lo que se está viendo.
      afterNextRender(
        () => {
          if (strip) strip.scrollLeft = strip.scrollWidth - right;
        },
        { injector: this.injector }
      );
      return true;
    } catch (error) {
      if (history === this.history) this.versionError.set(this.message(error));
      return false;
    } finally {
      this.loadingMore.set(false);
    }
  }

  async copyLink(): Promise<void> {
    const file = this.file();
    if (!file) return;
    const path = new URL(fileUrl(file)).pathname.slice(1);
    const page = `${location.origin}${this.i18n.codeTaskPath('history')}/`;
    try {
      await navigator.clipboard.writeText(`${page}${LINK}${path}`);
      this.linkCopied.set(true);
    } catch {
      return;
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.linkCopied.set(false), 2000);
  }

  day(date: Date): string {
    return date.toLocaleDateString(this.i18n.lang(), { dateStyle: 'medium' });
  }

  moment(date: Date): string {
    return date.toLocaleString(this.i18n.lang(), {
      dateStyle: 'long',
      timeStyle: 'short'
    });
  }

  private use(history: FileHistory, index: number): void {
    this.history = history;
    this.language = languageOf(history.file.path.split('/').at(-1) ?? '');
    this.file.set(history.file);
    this.index.set(index);
    this.visible = index + STEP;
    this.sync();
  }

  /** La lista se cierra en los commits cuyos archivos no se han pedido. */
  private syncFiles(commit: Commit_t): void {
    if (this.files()?.sha === commit.sha) return;
    const files = this.filesOf.get(commit.sha) ?? null;
    this.files.set(files);
    this.filesError.set('');
    this.filter.set('');
    if (!files) this.filesOpen.set(false);
  }

  private sync(): void {
    if (!this.history) return;
    const { commits, hasMore } = this.history;
    this.commits.set(commits.slice(0, this.visible));
    this.hasMore.set(hasMore || commits.length > this.visible);
    this.quota.set(this.history.quota);
  }

  /** Enseña la versión elegida, comparada con la anterior. */
  private async show(): Promise<void> {
    const history = this.history;
    const commit = this.commit();
    if (!history || !commit) return;
    const turn = ++this.shown;
    this.loading.set(true);
    this.versionError.set('');
    this.syncFiles(commit);
    this.centerCommit();
    try {
      // La anterior a la última de la lista está en la página siguiente.
      if (this.index() === history.commits.length - 1 && history.hasMore) {
        await this.more();
        if (turn !== this.shown) return;
        if (this.versionError()) {
          this.view.set(null);
          return;
        }
      }
      const at = history.commits.indexOf(commit);
      const older = history.commits.at(at + 1);
      const [text, previous] = await Promise.all([
        history.version(commit.sha),
        older ? history.version(older.sha) : null
      ]);
      const [newLines, oldLines] = await Promise.all([
        this.paint(text),
        this.paint(previous)
      ]);
      if (turn !== this.shown) return;
      const rows = buildRows(oldLines, newLines, this.view()?.rows ?? []);
      const count = (kind: Row_t['kind']) =>
        rows.filter((row) => row.kind === kind).length;
      const before = this.items();
      this.view.set({
        rows,
        text: text ?? '',
        added: count('added'),
        removed: count('removed'),
        first: !older,
        gone: text === null
      });
      this.moving.set(isFewChanges(before, this.items()));
      this.scrollToChange();
      // Al terminar de moverse, por si con las líneas cerradas no se llegaba.
      clearTimeout(this.settle);
      if (this.moving())
        this.settle = setTimeout(() => this.scrollToChange(), MOVE_MS);
      // Las de al lado, para que el siguiente paso sea inmediato. En un repositorio
      // privado gastarían peticiones.
      if (!history.isPrivate) {
        for (const next of [history.commits[at + 2], history.commits[at - 1]])
          if (next) history.version(next.sha).catch(() => {});
      }
    } catch (error) {
      if (turn !== this.shown) return;
      this.view.set(null);
      this.versionError.set(this.message(error));
    } finally {
      if (turn === this.shown) this.loading.set(false);
    }
  }

  private async paint(text: string | null): Promise<Piece_t[][]> {
    if (!text?.trim()) return [];
    const language = text.length > MAX_EDITABLE ? null : this.language;
    try {
      return await colorize(text, language);
    } catch {
      return colorize(text, null);
    }
  }

  private centerCommit(): void {
    afterNextRender(
      () => {
        const strip = this.strip()?.nativeElement;
        const card = strip?.querySelector<HTMLElement>('.is-active');
        if (!strip || !card) return;
        strip.scrollLeft =
          card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2;
      },
      { injector: this.injector }
    );
  }

  /** Baja o sube hasta el primer cambio, si no está ya a la vista. */
  private scrollToChange(): void {
    afterNextRender(
      () => {
        const box = this.code()?.nativeElement;
        const row = box?.querySelector<HTMLElement>('.row');
        const first = this.items().findIndex(
          (item) => !('hidden' in item) && item.kind !== 'same'
        );
        if (!box || !row || first < 0) return;
        // Todas las filas miden lo mismo, salvo las que se están animando.
        const height = Number.parseFloat(getComputedStyle(box).lineHeight);
        const top = first * height;
        const visible =
          top >= box.scrollTop &&
          top + height <= box.scrollTop + box.clientHeight;
        if (visible) return;
        const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
        box.scrollTo({
          top: top - box.clientHeight / 4,
          behavior: calm ? 'auto' : 'smooth'
        });
      },
      { injector: this.injector }
    );
  }

  private message(error: unknown): string {
    if (!(error instanceof GithubError)) throw error;
    const { errors, limitUntil } = this.ui();
    if (error.code !== 'limit' || !error.reset) return errors[error.code];
    const time = error.reset.toLocaleTimeString(this.i18n.lang(), {
      timeStyle: 'short'
    });
    return `${errors.limit} ${limitUntil(time)}`;
  }
}

/**
 * Dónde está un commit en el historial de otro archivo, o -1 si queda más atrás de
 * lo cargado. Una fusión puede no estar: vale el último cambio anterior a ella.
 */
function findCommit(
  { commits, hasMore }: FileHistory,
  { sha, date }: Commit_t
) {
  const same = commits.findIndex((commit) => commit.sha === sha);
  if (same >= 0) return same;
  const before = commits.findIndex((commit) => commit.date <= date);
  return before < 0 && !hasMore ? commits.length - 1 : before;
}

/** Si entre dos vistas entran y salen pocas líneas. La primera no se anima. */
function isFewChanges(before: { id: number }[], after: { id: number }[]) {
  if (!before.length) return false;
  const old = new Set(before.map(({ id }) => id));
  const kept = after.filter(({ id }) => old.has(id)).length;
  return Math.max(before.length, after.length) - kept <= MAX_ANIMATED;
}
