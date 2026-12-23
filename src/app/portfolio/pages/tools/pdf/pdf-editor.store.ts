import { Injectable, computed, signal } from '@angular/core';

import { readImage } from './images';
import {
  type FormValues_t,
  type PdfImage_t,
  type PdfPage_t,
  type PdfSource_t,
  PdfToolError,
  type Stamp_t
} from './pdf.types';

interface Edit_t {
  pages: PdfPage_t[];
  stamps: Stamp_t[];
}

const EMPTY: Edit_t = { pages: [], stamps: [] };
const MAX_HISTORY = 100;

/**
 * Documento que se está montando. Vive fuera de la página para que no se pierda
 * al cambiar de idioma o de sección. pdf-lib y pdf.js se descargan al abrir el
 * primer archivo, no al entrar en la página.
 */
@Injectable({ providedIn: 'root' })
export class PdfEditorStore {
  private readonly edit = signal<Edit_t>(EMPTY);
  private readonly history = signal<Edit_t[]>([]);
  /** Etiqueta del último cambio, para agrupar los seguidos (teclear, arrastrar). */
  private lastTag = '';

  readonly sources = signal<ReadonlyMap<string, PdfSource_t>>(new Map());
  readonly images = signal<ReadonlyMap<string, PdfImage_t>>(new Map());
  readonly forms = signal<FormValues_t>({});

  readonly pages = computed(() => this.edit().pages);
  readonly stamps = computed(() => this.edit().stamps);
  readonly canUndo = computed(() => this.history().length > 0);

  /* ------------------------------------------------------------ abrir */

  async addFile(file: File): Promise<void> {
    if (file.type.startsWith('image/')) {
      const { imagePdf } = await import('./pdf-export');
      const image = await readImage(file);
      URL.revokeObjectURL(image.url);
      await this.addSource(file.name, 'image', await imagePdf(image));
      return;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    await this.addSource(file.name, 'pdf', bytes);
  }

  async addBlankPage(size?: [number, number]): Promise<void> {
    const { blankPdf } = await import('./pdf-export');
    await this.addSource('', 'blank', await blankPdf(size));
  }

  private async addSource(
    name: string,
    kind: PdfSource_t['kind'],
    bytes: Uint8Array
  ): Promise<void> {
    const [{ openPdf }, { checkPdf }] = await Promise.all([
      import('./pdf-view'),
      import('./pdf-export')
    ]);
    const count = await checkPdf(bytes);
    const doc = await openPdf(bytes);
    if (!count || doc.numPages !== count) {
      void doc.loadingTask.destroy();
      throw new PdfToolError('unreadable');
    }
    const id = crypto.randomUUID();
    this.sources.update((map) =>
      new Map(map).set(id, { id, name, kind, bytes, doc })
    );
    const added = Array.from({ length: count }, (_, index) => ({
      id: `${id}:${index}`,
      sourceId: id,
      index,
      rotation: 0
    }));
    this.change((s) => ({ ...s, pages: [...s.pages, ...added] }));
  }

  /** Guarda una imagen para ponerla en las páginas y devuelve su id. */
  async addImage(file: Blob): Promise<string> {
    const image = await readImage(file);
    const id = crypto.randomUUID();
    this.images.update((map) => new Map(map).set(id, image));
    return id;
  }

  /* ----------------------------------------------------------- editar */

  movePage(from: number, to: number): void {
    if (from === to || to < 0 || to >= this.pages().length) return;
    this.change((s) => {
      const pages = [...s.pages];
      pages.splice(to, 0, ...pages.splice(from, 1));
      return { ...s, pages };
    });
  }

  rotatePages(ids: ReadonlySet<string>, by: 90 | 270): void {
    this.change((s) => ({
      ...s,
      pages: s.pages.map((page) =>
        ids.has(page.id)
          ? { ...page, rotation: (page.rotation + by) % 360 }
          : page
      )
    }));
  }

  deletePages(ids: ReadonlySet<string>): void {
    this.change((s) => ({
      pages: s.pages.filter((page) => !ids.has(page.id)),
      stamps: s.stamps.filter((stamp) => !ids.has(stamp.pageId))
    }));
  }

  addStamp(stamp: Stamp_t): void {
    this.change((s) => ({ ...s, stamps: [...s.stamps, stamp] }));
  }

  /** Los cambios seguidos con la misma etiqueta se deshacen de una vez. */
  updateStamp(id: string, patch: Partial<Stamp_t>, tag: string): void {
    this.change(
      (s) => ({
        ...s,
        stamps: s.stamps.map((stamp) =>
          stamp.id === id ? ({ ...stamp, ...patch } as Stamp_t) : stamp
        )
      }),
      `${id}:${tag}`
    );
  }

  deleteStamp(id: string): void {
    this.change((s) => ({
      ...s,
      stamps: s.stamps.filter((stamp) => stamp.id !== id)
    }));
  }

  setField(sourceId: string, name: string, value: string): void {
    this.forms.update((forms) => ({
      ...forms,
      [sourceId]: { ...forms[sourceId], [name]: value }
    }));
  }

  undo(): void {
    const previous = this.history().at(-1);
    if (!previous) return;
    this.history.update((list) => list.slice(0, -1));
    this.edit.set(previous);
    this.lastTag = '';
  }

  clear(): void {
    for (const { doc } of this.sources().values()) {
      void doc.loadingTask.destroy();
    }
    for (const { url } of this.images().values()) URL.revokeObjectURL(url);
    this.edit.set(EMPTY);
    this.history.set([]);
    this.lastTag = '';
    this.sources.set(new Map());
    this.images.set(new Map());
    this.forms.set({});
  }

  private change(next: (state: Edit_t) => Edit_t, tag = ''): void {
    if (!tag || tag !== this.lastTag) {
      const current = this.edit();
      this.history.update((list) => [...list, current].slice(-MAX_HISTORY));
    }
    this.lastTag = tag;
    this.edit.update(next);
  }

  /* --------------------------------------------------------- exportar */

  async build(pages: PdfPage_t[], flatten: boolean): Promise<Uint8Array> {
    const { buildPdf } = await import('./pdf-export');
    return buildPdf({
      pages,
      flatten,
      sources: this.sources(),
      stamps: this.stamps(),
      images: this.images(),
      forms: this.forms()
    });
  }

  /** Un PDF por grupo de páginas, juntos en un ZIP. */
  async buildZip(
    groups: number[][],
    flatten: boolean,
    fileName: (group: number[]) => string
  ): Promise<Uint8Array> {
    const { zipSync } = await import('fflate');
    const files: Record<string, Uint8Array> = {};
    for (const [i, group] of groups.entries()) {
      const pages = group.map((index) => this.pages()[index]);
      const order = String(i + 1).padStart(String(groups.length).length, '0');
      files[`${order}-${fileName(group)}`] = await this.build(pages, flatten);
    }
    // Los PDF ya van comprimidos: el ZIP solo los agrupa.
    return zipSync(files, { level: 0 });
  }

  async text(): Promise<string> {
    const { pageText } = await import('./pdf-view');
    const texts: string[] = [];
    for (const page of this.pages()) {
      const source = this.sources().get(page.sourceId);
      if (source) texts.push(await pageText(source.doc, page.index));
    }
    return texts.join('\n\n');
  }
}
