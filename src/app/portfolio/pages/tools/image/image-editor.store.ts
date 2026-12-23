import { Injectable, computed, signal } from '@angular/core';

import { createCanvas, decode, fitWithin, toPng } from './canvas';
import {
  type ImageItem_t,
  OUTPUT_TYPES,
  type OutputType_t
} from './image.types';

const THUMB_SIDE = 240;

/** Lo que sale de una tarea para una imagen. */
export interface Result_t {
  blob: Blob;
  width: number;
  height: number;
  type: OutputType_t;
}

/**
 * Imágenes abiertas. Viven fuera de la página para que no se pierdan al pasar de
 * una tarea a otra. Se guardan comprimidas y se abren de una en una: muchas
 * fotos a la vez en píxeles no caben en la memoria de un móvil.
 */
@Injectable({ providedIn: 'root' })
export class ImageEditorStore {
  readonly items = signal<ImageItem_t[]>([]);
  private readonly currentId = signal('');
  /** Imagen que se está viendo; si se quita, la primera. */
  readonly current = computed(
    () =>
      this.items().find(({ id }) => id === this.currentId()) ?? this.items()[0]
  );
  /** Alguna ya ha pasado por una tarea. */
  readonly edited = computed(() =>
    this.items().some(({ blob, original }) => blob !== original)
  );

  open(id: string): void {
    this.currentId.set(id);
  }

  async addFile(file: File): Promise<void> {
    const item: ImageItem_t = {
      id: crypto.randomUUID(),
      name: file.name.replace(/\.[^.]+$/, ''),
      original: file,
      blob: file,
      type: outputTypeOf(file),
      ...(await inspect(file))
    };
    this.items.update((items) => [...items, item]);
  }

  remove(id: string): void {
    const item = this.items().find((candidate) => candidate.id === id);
    if (item) URL.revokeObjectURL(item.thumb);
    this.items.update((items) => items.filter((other) => other !== item));
  }

  clear(): void {
    for (const { thumb } of this.items()) URL.revokeObjectURL(thumb);
    this.items.set([]);
  }

  /** Deja los resultados de una tarea como punto de partida de la siguiente. */
  async replace(results: ReadonlyMap<string, Result_t>): Promise<void> {
    await this.update(async (item) => {
      const result = results.get(item.id);
      if (!result) return item;
      const { blob, type } = result;
      return { ...item, blob, type, ...(await inspect(blob)) };
    });
  }

  /** Vuelve a las imágenes tal y como se abrieron. */
  async restore(): Promise<void> {
    await this.update(async (item) => {
      const { original } = item;
      if (item.blob === original) return item;
      const type = outputTypeOf(original);
      return { ...item, blob: original, type, ...(await inspect(original)) };
    });
  }

  private async update(
    change: (item: ImageItem_t) => Promise<ImageItem_t>
  ): Promise<void> {
    const before = this.items();
    const after: ImageItem_t[] = [];
    for (const item of before) after.push(await change(item));
    this.items.set(after);
    before.forEach(({ thumb }, i) => {
      if (after[i].thumb !== thumb) URL.revokeObjectURL(thumb);
    });
  }
}

/** Medidas y miniatura. */
async function inspect(blob: Blob) {
  const canvas = await decode(blob);
  const { width, height } = canvas;
  const [thumb, context] = createCanvas(THUMB_SIDE, THUMB_SIDE);
  const small = fitWithin(canvas, THUMB_SIDE);
  context.drawImage(
    small,
    (THUMB_SIDE - small.width) / 2,
    (THUMB_SIDE - small.height) / 2
  );
  const image = await toPng(thumb);
  return { width, height, thumb: URL.createObjectURL(image) };
}

function outputTypeOf({ type }: Blob): OutputType_t {
  const same = OUTPUT_TYPES.find((candidate) => candidate === type);
  if (same) return same;
  // Los HEIC, que en Windows no traen tipo, son fotos. El resto puede tener
  // transparencia.
  return !type || /hei[cf]/.test(type) ? 'image/jpeg' : 'image/png';
}
