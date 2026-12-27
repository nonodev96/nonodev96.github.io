import { Injectable, computed, signal } from '@angular/core';

import type { Job_t, VideoItem_t } from './video.types';

/**
 * El vídeo abierto. Vive fuera de la página para que no se pierda al pasar de una
 * tarea a otra.
 */
@Injectable({ providedIn: 'root' })
export class VideoEditorStore {
  readonly item = signal<VideoItem_t | null>(null);
  /** FFmpeg, para lo que el navegador no sabe hacer: se descarga si se pide. */
  readonly ffmpeg = signal<'off' | 'loading' | 'ready'>('off');
  /** Ya ha pasado por una tarea. */
  readonly edited = computed(() => {
    const item = this.item();
    return !!item && item.blob !== item.original;
  });

  async open(file: File): Promise<void> {
    await this.set(file.name.replace(/\.[^.]+$/, ''), file, file);
  }

  /** Abre con FFmpeg un formato que el navegador no conoce, pasándolo a MP4. */
  async openWithFfmpeg(file: File, job: Job_t): Promise<void> {
    const { toMp4 } = await import('./ffmpeg');
    const blob = await toMp4(file, job);
    await this.set(file.name.replace(/\.[^.]+$/, ''), blob, blob);
  }

  async loadFfmpeg(): Promise<void> {
    if (this.ffmpeg() !== 'off') return;
    this.ffmpeg.set('loading');
    try {
      const { load } = await import('./ffmpeg');
      await load();
      this.ffmpeg.set('ready');
    } catch (error) {
      this.ffmpeg.set('off');
      throw error;
    }
  }

  /** Deja el resultado de una tarea como punto de partida de la siguiente. */
  async replace(blob: Blob): Promise<void> {
    const item = this.item();
    if (item) await this.set(item.name, item.original, blob);
  }

  /** Vuelve al vídeo tal y como se abrió. */
  async restore(): Promise<void> {
    const item = this.item();
    if (item) await this.replace(item.original);
  }

  clear(): void {
    const item = this.item();
    if (item) URL.revokeObjectURL(item.url);
    this.item.set(null);
  }

  private async set(name: string, original: Blob, blob: Blob): Promise<void> {
    const { inspect } = await import('./media');
    const info = await inspect(blob);
    this.clear();
    const url = URL.createObjectURL(blob);
    this.item.set({ name, original, blob, url, info });
  }
}
