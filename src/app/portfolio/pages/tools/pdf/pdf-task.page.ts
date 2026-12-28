import { CdkDrag, type CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { PdfTask_t } from '@app/portfolio/i18n/lang';
import { downloadBlob } from '../shared/download';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { zipFiles } from '../shared/zip';
import { PDF_UI } from './pdf.i18n';
import { type ImageStamp_t, PdfToolError } from './pdf.types';
import { initialDecor, PdfDecorComponent } from './pdf-decor.component';
import { PdfEditorStore } from './pdf-editor.store';
import { PdfFieldsComponent } from './pdf-fields.component';
import { NO_METADATA, PdfMetadataComponent } from './pdf-metadata.component';
import {
  type DrawnArea_t,
  type PagePoint_t,
  PdfPageComponent
} from './pdf-page.component';
import { PdfSignatureComponent } from './pdf-signature.component';
import { chunkPages, parseRanges } from './ranges';
import { PDF_TASK_SETUP } from './tasks';

const TEXT_SIZE = 16;
/** Ancho inicial de una imagen añadida, en puntos (unos 6 cm). */
const IMAGE_WIDTH = 170;
/** Zona censurada que se añade sin dibujar, en puntos. */
const BOX_SIZE = [150, 20];

/** Una tarea del editor de PDF. Todas trabajan sobre el mismo documento abierto. */
@Component({
  selector: 'nn-tool-pdf-task',
  imports: [
    CdkDrag,
    CdkDropList,
    ToolShellComponent,
    PdfPageComponent,
    PdfFieldsComponent,
    PdfDecorComponent,
    PdfMetadataComponent,
    PdfSignatureComponent
  ],
  templateUrl: './pdf-task.page.html',
  styleUrls: [
    '../shared/tools.scss',
    '../shared/editor.scss',
    './pdf-task.page.scss'
  ],
  host: { '(window:beforeunload)': 'onUnload($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PdfTaskPage {
  private readonly i18n = inject(I18nService);
  readonly store = inject(PdfEditorStore);
  private readonly router = inject(Router);
  private readonly view = viewChild<PdfPageComponent>('view');

  readonly ui = computed(() => PDF_UI[this.i18n.lang()]);
  readonly task: PdfTask_t = inject(ActivatedRoute).snapshot.data['task'];
  readonly setup = PDF_TASK_SETUP[this.task];
  readonly section = computed(() => ({
    ...this.ui().tasks[this.task],
    path: this.i18n.pdfTaskPath(this.task),
    back: this.ui().allTasks,
    guide: `pdf-${this.task}` as const
  }));
  readonly accept = this.setup.images
    ? 'image/*'
    : '.pdf,application/pdf,image/*';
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
  /** Zonas censuradas en todo el documento. */
  readonly boxes = computed(
    () => this.store.stamps().filter(({ type }) => type === 'box').length
  );
  readonly originalMetadata = signal(NO_METADATA);
  readonly metadata = signal(NO_METADATA);
  readonly imageFormats = ['jpeg', 'png'] as const;
  readonly imageFormat = signal<'jpeg' | 'png'>('jpeg');
  readonly imageDpis = [96, 150, 300] as const;
  readonly imageDpi = signal(150);
  /** Último PDF descargado, para poder seguir trabajando con él. */
  readonly result = signal<{ name: string; bytes: Uint8Array } | null>(null);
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

  constructor() {
    this.store.decor.set(initialDecor(this.task, this.ui().watermark.sample));
    inject(DestroyRef).onDestroy(() => this.store.decor.set({}));
    if (this.task === 'metadata' && this.pages().length) {
      void this.readMetadata();
    }
    // Un resultado anterior deja de valer en cuanto se cambia algo.
    effect(() => {
      this.pages();
      this.store.stamps();
      this.store.forms();
      this.store.decor();
      this.metadata();
      this.flatten();
      this.result.set(null);
    });
  }

  private async readMetadata(): Promise<void> {
    const data = (await this.store.metadata().catch(() => null)) ?? NO_METADATA;
    this.originalMetadata.set(data);
    this.metadata.set(data);
  }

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
    if (this.task === 'metadata') await this.readMetadata();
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

  rotateAll(by: 90 | 270): void {
    this.store.rotatePages(new Set(this.pages().map(({ id }) => id)), by);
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

  onPicture(input: HTMLInputElement): void {
    const file = input.files?.[0];
    input.value = '';
    if (file) void this.addPicture(file);
  }

  async addPicture(file: Blob): Promise<void> {
    this.errors.set([]);
    try {
      this.pending.set({
        type: 'image',
        imageId: await this.store.addImage(file)
      });
    } catch (error) {
      this.fail(error, 'image', file instanceof File ? file.name : '');
    }
  }

  onDrawn(area: DrawnArea_t): void {
    const { anchor, width, height, page } = area;
    if (this.task === 'redact') {
      this.addBox(anchor, width, height);
      return;
    }
    // Lo dibujado es sobre la página entera, así que sustituye al recorte anterior.
    this.store.decor.update(({ crop }) => ({
      crop: {
        pageId: crop?.pageId ? (this.current()?.id ?? null) : null,
        margins: {
          top: area.y,
          left: area.x,
          right: page.width - area.x - width,
          bottom: page.height - area.y - height
        }
      }
    }));
  }

  addCenterBox(): void {
    const center = this.view()?.center();
    if (!center) return;
    const [width, height] = BOX_SIZE;
    const { x, y } = shift(center, -width / 2, -height / 2);
    this.addBox({ x, y, angle: center.angle }, width, height);
  }

  private addBox(at: PagePoint_t, width: number, height: number): void {
    const page = this.current();
    if (!page) return;
    const id = crypto.randomUUID();
    this.store.addStamp({
      ...at,
      id,
      pageId: page.id,
      type: 'box',
      width,
      height
    });
    this.selectedStamp.set(id);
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
      const bytes = await this.store.build(pages, {
        flatten: this.flatten(),
        metadata: this.task === 'metadata' ? this.metadata() : undefined
      });
      const name = `${this.baseName()}-${this.ui().suffix}.pdf`;
      save(bytes, name, 'application/pdf');
      this.result.set({ name, bytes });
    });
  }

  downloadSplit(): Promise<void> {
    return this.run(async () => {
      const name = this.baseName();
      const files: { name: string; bytes: Uint8Array }[] = [];
      for (const group of this.groups() ?? []) {
        const [first, last] = [group[0] + 1, group[group.length - 1] + 1];
        files.push({
          name: `${name}-p${first === last ? first : `${first}-${last}`}.pdf`,
          bytes: await this.store.build(group.map((i) => this.pages()[i]))
        });
      }
      save(await zipFiles(files), `${name}.zip`, 'application/zip');
    });
  }

  downloadImages(): Promise<void> {
    return this.run(async () => {
      const name = this.baseName();
      const format = this.imageFormat();
      const extension = format === 'jpeg' ? 'jpg' : 'png';
      const images = await this.store.exportImages(format, this.imageDpi());
      if (images.length === 1) {
        save(images[0], `${name}.${extension}`, `image/${format}`);
        return;
      }
      const files = images.map((bytes) => ({
        name: `${name}.${extension}`,
        bytes
      }));
      save(await zipFiles(files), `${name}.zip`, 'application/zip');
    });
  }

  downloadText(): Promise<void> {
    return this.run(async () => {
      const text = await this.store.exportText();
      if (!text.trim()) return this.ui().noText;
      const bytes = new TextEncoder().encode(text);
      save(bytes, `${this.baseName()}.txt`, 'text/plain');
      return undefined;
    });
  }

  /** Abre el resultado como documento y vuelve a la lista de tareas. */
  async carryOn(): Promise<void> {
    const result = this.result();
    if (!result) return;
    this.start('loading');
    try {
      await this.store.replaceWith(result.name, result.bytes);
      await this.router.navigateByUrl(this.i18n.toolPath('pdf'));
    } catch (error) {
      this.fail(error, 'export');
    }
    this.busy.set(null);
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

  private baseName(): string {
    return this.store.name() || this.ui().document;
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
  downloadBlob(new Blob([bytes as BlobPart], { type }), name);
}
