import { Injectable, computed, signal } from '@angular/core';
import type { PDFDocumentProxy } from 'pdfjs-dist';

import { readImage } from './images';
import type { Decor_t } from './marks';
import {
  type BoxStamp_t,
  type FormValues_t,
  type PdfImage_t,
  type PdfMetadata_t,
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
  /** Numeración, marca de agua o recorte de la tarea abierta. */
  readonly decor = signal<Decor_t>({});

  readonly pages = computed(() => this.edit().pages);
  readonly stamps = computed(() => this.edit().stamps);
  /** Nombre del primer archivo, sin extensión. */
  readonly name = computed(() => {
    for (const { sourceId } of this.pages()) {
      const name = this.sources().get(sourceId)?.name;
      if (name) return name.replace(/\.[^.]+$/, '');
    }
    return '';
  });
  readonly hasFields = computed(() =>
    this.pages().some(({ sourceId }) => this.sources().get(sourceId)?.fields)
  );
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
    const fields = !!(await doc.getFieldObjects());
    const id = crypto.randomUUID();
    this.sources.update((map) =>
      new Map(map).set(id, { id, name, kind, bytes, doc, fields })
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

  /** Deja abierto solo este PDF, para seguir trabajando con un resultado. */
  async replaceWith(name: string, bytes: Uint8Array): Promise<void> {
    this.clear();
    await this.addSource(name, 'pdf', bytes);
    this.history.set([]);
  }

  /* --------------------------------------------------------- exportar */

  async build(
    pages: PdfPage_t[],
    options: { flatten?: boolean; metadata?: PdfMetadata_t } = {}
  ): Promise<Uint8Array> {
    const { buildPdf, replacePages } = await import('./pdf-export');
    const boxes = pages.map((page) =>
      this.stamps().filter(
        (stamp): stamp is BoxStamp_t =>
          stamp.type === 'box' && stamp.pageId === page.id
      )
    );
    const redacted = boxes.some((list) => list.length);
    const bytes = await buildPdf({
      pages,
      flatten: redacted || !!options.flatten,
      fresh: redacted,
      sources: this.sources(),
      stamps: this.stamps(),
      images: this.images(),
      forms: this.forms(),
      decor: this.decor(),
      metadata: options.metadata ?? null
    });
    if (!redacted) return bytes;

    // Tapar no basta: el texto seguiría dentro. Cada página censurada pasa a ser
    // una imagen, ya sin lo que había debajo, y el documento se crea de nuevo.
    const { openPdf, pageCanvas, canvasBytes } = await import('./pdf-view');
    const doc = await openPdf(bytes);
    try {
      const images = new Map();
      for (const [i, list] of boxes.entries()) {
        if (!list.length) continue;
        const { canvas, width, height } = await pageCanvas(doc, i, 200, list);
        const jpeg = await canvasBytes(canvas, 'jpeg');
        images.set(i, { jpeg, width, height });
      }
      return await replacePages(bytes, images);
    } finally {
      void doc.loadingTask.destroy();
    }
  }

  /** Cada página del resultado como imagen. */
  async exportImages(
    format: 'png' | 'jpeg',
    dpi: number
  ): Promise<Uint8Array[]> {
    const { pageCanvas, canvasBytes } = await import('./pdf-view');
    return this.eachPage(async (doc, i) =>
      canvasBytes((await pageCanvas(doc, i, dpi)).canvas, format)
    );
  }

  async exportText(): Promise<string> {
    const { pageText } = await import('./pdf-view');
    return (await this.eachPage(pageText)).join('\n\n');
  }

  async metadata(): Promise<PdfMetadata_t | null> {
    const { readMetadata } = await import('./pdf-export');
    const page = this.pages().find(
      ({ sourceId }) => this.sources().get(sourceId)?.kind === 'pdf'
    );
    const source = page && this.sources().get(page.sourceId);
    return source ? readMetadata(source.bytes) : null;
  }

  /** Parte del PDF ya montado, para que cuenten los cambios y lo censurado. */
  private async eachPage<T>(
    read: (doc: PDFDocumentProxy, index: number) => Promise<T>
  ): Promise<T[]> {
    const { openPdf } = await import('./pdf-view');
    const doc = await openPdf(await this.build(this.pages()));
    try {
      const results: T[] = [];
      for (let i = 0; i < doc.numPages; i++) results.push(await read(doc, i));
      return results;
    } finally {
      void doc.loadingTask.destroy();
    }
  }
}

/** Junta archivos en un ZIP, numerados para que conserven el orden. */
export async function zipFiles(
  files: { name: string; bytes: Uint8Array }[]
): Promise<Uint8Array> {
  const { zipSync } = await import('fflate');
  const digits = String(files.length).length;
  // Los PDF y las imágenes ya van comprimidos: el ZIP solo los agrupa.
  return zipSync(
    Object.fromEntries(
      files.map(({ name, bytes }, i) => [
        `${String(i + 1).padStart(digits, '0')}-${name}`,
        bytes
      ])
    ),
    { level: 0 }
  );
}
