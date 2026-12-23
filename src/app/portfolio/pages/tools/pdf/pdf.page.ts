import { CdkDrag, type CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { downloadBlob } from '../shared/download';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { PdfEditorStore } from './pdf-editor.store';
import { PdfFieldsComponent } from './pdf-fields.component';
import { type PagePoint_t, PdfPageComponent } from './pdf-page.component';
import { PDF_UI } from './pdf.i18n';
import { type ImageStamp_t, PdfToolError } from './pdf.types';
import { chunkPages, parseRanges } from './ranges';

const TEXT_SIZE = 16;
/** Ancho inicial de una imagen añadida, en puntos (unos 6 cm). */
const IMAGE_WIDTH = 170;

@Component({
  selector: 'nn-tool-pdf',
  imports: [
    CdkDrag,
    CdkDropList,
    ToolShellComponent,
    PdfPageComponent,
    PdfFieldsComponent
  ],
  templateUrl: './pdf.page.html',
  styleUrls: ['../shared/tools.scss', './pdf.page.scss'],
  host: { '(window:beforeunload)': 'onUnload($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PdfPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(PdfEditorStore);
  private readonly view = viewChild<PdfPageComponent>('view');

  readonly ui = computed(() => PDF_UI[this.i18n.lang()]);
  readonly accept = '.pdf,application/pdf,image/*';
  readonly pages = this.store.pages;

  readonly busy = signal<'loading' | 'working' | null>(null);
  readonly notice = signal('');
  readonly errors = signal<string[]>([]);
  readonly dragOver = signal(false);

  /** Página abierta en grande; si se borra, la primera. */
  private readonly currentId = signal('');
  readonly position = computed(() =>
    Math.max(
      0,
      this.pages().findIndex((page) => page.id === this.currentId())
    )
  );
  readonly current = computed(() => this.pages().at(this.position()));

  private readonly marked = signal<ReadonlySet<string>>(new Set());
  readonly selection = computed(
    () =>
      new Set(
        this.pages()
          .map((page) => page.id)
          .filter((id) => this.marked().has(id))
      )
  );

  /** Lo que se pondrá en la página con el próximo clic. */
  readonly pending = signal<
    { type: 'text' } | { type: 'image'; imageId: string } | null
  >(null);
  readonly selectedStamp = signal('');
  readonly stamp = computed(() =>
    this.store
      .stamps()
      .find(
        (stamp) =>
          stamp.id === this.selectedStamp() &&
          stamp.pageId === this.current()?.id
      )
  );

  readonly flatten = signal(false);
  readonly hasForms = computed(
    () => Object.keys(this.store.forms()).length > 0
  );
  readonly splitModes = ['every', 'ranges'] as const;
  readonly splitMode = signal<'every' | 'ranges'>('every');
  readonly splitEvery = signal(1);
  readonly splitRanges = signal('');
  readonly groups = computed(() => {
    const count = this.pages().length;
    if (this.splitMode() === 'ranges') {
      return parseRanges(this.splitRanges(), count);
    }
    const size = this.splitEvery();
    return Number.isInteger(size) && size > 0 ? chunkPages(count, size) : null;
  });

  /* ----------------------------------------------------------- archivos */

  onFiles(input: HTMLInputElement): void {
    const files = [...(input.files ?? [])];
    input.value = '';
    void this.addFiles(files);
  }

  onDragOver(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragOver.set(true);
  }

  onDrop(event: DragEvent): void {
    if (!event.dataTransfer?.types.includes('Files')) return;
    event.preventDefault();
    this.dragOver.set(false);
    void this.addFiles([...event.dataTransfer.files]);
  }

  private async addFiles(files: File[]): Promise<void> {
    if (!files.length || this.busy()) return;
    this.start('loading');
    for (const file of files) {
      try {
        await this.store.addFile(file);
      } catch (error) {
        this.fail(error, 'unreadable', file.name);
      }
    }
    this.busy.set(null);
  }

  async addBlank(): Promise<void> {
    const v = this.view()?.viewport();
    this.start('loading');
    try {
      await this.store.addBlankPage(v ? [v.width, v.height] : undefined);
      this.open(this.pages().at(-1)?.id ?? '');
    } catch (error) {
      this.fail(error, 'export');
    }
    this.busy.set(null);
  }

  clear(): void {
    if (!confirm(this.ui().confirmClear)) return;
    this.store.clear();
    this.marked.set(new Set());
    this.pending.set(null);
    this.flatten.set(false);
    this.notice.set('');
    this.errors.set([]);
  }

  onUnload(event: BeforeUnloadEvent): void {
    if (this.store.canUndo()) event.preventDefault();
  }

  /* ------------------------------------------------------------ páginas */

  open(id: string): void {
    this.currentId.set(id);
    this.selectedStamp.set('');
  }

  onReorder(event: CdkDragDrop<unknown>): void {
    // La página abierta no cambia aunque se mueva.
    this.currentId.set(this.current()?.id ?? '');
    this.store.movePage(event.previousIndex, event.currentIndex);
  }

  toggle(id: string): void {
    const next = new Set(this.selection());
    if (!next.delete(id)) next.add(id);
    this.marked.set(next);
  }

  toggleAll(): void {
    const pages = this.pages();
    this.marked.set(
      new Set(
        this.selection().size === pages.length ? [] : pages.map(({ id }) => id)
      )
    );
  }

  rotate(id: string, by: 90 | 270): void {
    this.store.rotatePages(new Set([id]), by);
  }

  rotateSelected(by: 90 | 270): void {
    this.store.rotatePages(this.selection(), by);
  }

  deleteSelected(): void {
    this.store.deletePages(this.selection());
  }

  /* ----------------------------------------------------- texto e imagen */

  armText(): void {
    this.pending.update((p) => (p?.type === 'text' ? null : { type: 'text' }));
  }

  async onPicture(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    this.errors.set([]);
    try {
      this.pending.set({
        type: 'image',
        imageId: await this.store.addImage(file)
      });
    } catch (error) {
      this.fail(error, 'image', file.name);
    }
  }

  placeAtCenter(): void {
    const point = this.view()?.center();
    if (point) this.placeAt(point);
  }

  placeAt(point: PagePoint_t): void {
    const pending = this.pending();
    const page = this.current();
    if (!pending || !page) return;
    const base = {
      id: crypto.randomUUID(),
      pageId: page.id,
      angle: point.angle
    };
    if (pending.type === 'text') {
      // El punto marcado queda a media altura del texto, donde empieza.
      this.store.addStamp({
        ...base,
        ...shift(point, 0, -TEXT_SIZE * 0.35),
        type: 'text',
        text: this.ui().newText,
        size: TEXT_SIZE,
        color: '#000000'
      });
    } else {
      const image = this.store.images().get(pending.imageId);
      if (!image) return;
      const width = IMAGE_WIDTH;
      const height = (width * image.height) / image.width;
      this.store.addStamp({
        ...base,
        ...shift(point, -width / 2, -height / 2),
        type: 'image',
        imageId: pending.imageId,
        width,
        height
      });
    }
    this.pending.set(null);
    this.selectedStamp.set(base.id);
  }

  setSize(id: string, size: number): void {
    if (size >= 4 && size <= 200) this.store.updateStamp(id, { size }, 'size');
  }

  setWidth(stamp: ImageStamp_t, width: number): void {
    const height = (width * stamp.height) / stamp.width;
    this.store.updateStamp(stamp.id, { width, height }, 'width');
  }

  /* ---------------------------------------------------------- descargar */

  download(onlySelected = false): Promise<void> {
    return this.run(async () => {
      const pages = this.pages().filter(
        ({ id }) => !onlySelected || this.selection().has(id)
      );
      const bytes = await this.store.build(pages, this.flatten());
      save(bytes, `${this.baseName()}-${this.ui().suffix}.pdf`, 'pdf');
    });
  }

  downloadSplit(): Promise<void> {
    return this.run(async () => {
      const groups = this.groups();
      if (!groups) return;
      const name = this.baseName();
      const zip = await this.store.buildZip(groups, this.flatten(), (group) => {
        const [first, last] = [group[0] + 1, group[group.length - 1] + 1];
        return `${name}-p${first === last ? first : `${first}-${last}`}.pdf`;
      });
      save(zip, `${name}.zip`, 'zip');
    });
  }

  downloadText(): Promise<void> {
    return this.run(async () => {
      const text = await this.store.text();
      if (!text.trim()) return this.ui().noText;
      save(new TextEncoder().encode(text), `${this.baseName()}.txt`, 'plain');
      return undefined;
    });
  }

  private async run(task: () => Promise<string | void>): Promise<void> {
    if (this.busy()) return;
    this.start('working');
    try {
      this.notice.set((await task()) ?? this.ui().done);
    } catch (error) {
      this.fail(error, 'export');
    }
    this.busy.set(null);
  }

  private start(what: 'loading' | 'working'): void {
    this.busy.set(what);
    this.notice.set('');
    this.errors.set([]);
  }

  private fail(
    error: unknown,
    fallback: PdfToolError['code'],
    fileName = ''
  ): void {
    const known = error instanceof PdfToolError ? error : null;
    const text = this.ui().errors[known?.code ?? fallback];
    const parts = [fileName && `«${fileName}»`, text, known?.detail];
    this.errors.update((list) => [...list, parts.filter(Boolean).join(' ')]);
  }

  /** Nombre del primer archivo, sin extensión. */
  private baseName(): string {
    const { sources } = this.store;
    for (const { sourceId } of this.pages()) {
      const name = sources().get(sourceId)?.name;
      if (name) return name.replace(/\.[^.]+$/, '');
    }
    return this.ui().document;
  }
}

/** Mueve un punto en los ejes de la página tal y como se ve. */
function shift({ x, y, angle }: PagePoint_t, dx: number, dy: number) {
  const a = (angle * Math.PI) / 180;
  return {
    x: x + dx * Math.cos(a) - dy * Math.sin(a),
    y: y + dx * Math.sin(a) + dy * Math.cos(a)
  };
}

function save(bytes: Uint8Array, name: string, type: string): void {
  const mime = type === 'plain' ? 'text/plain' : `application/${type}`;
  downloadBlob(new Blob([bytes as BlobPart], { type: mime }), name);
}
