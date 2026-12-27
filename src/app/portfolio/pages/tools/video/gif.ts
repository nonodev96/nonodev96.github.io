import type { GifRequest_t, GifResponse_t } from './gif.types';

/** Monta un GIF en un trabajador, fotograma a fotograma. */
export class GifWriter {
  private readonly worker = new Worker(
    new URL('./gif.worker', import.meta.url),
    { type: 'module' }
  );

  start(options: Omit<Extract<GifRequest_t, { kind: 'start' }>, 'kind'>) {
    return this.ask({ kind: 'start', ...options });
  }

  add(pixels: ImageData, delay: number) {
    const { buffer } = pixels.data;
    return this.ask({ kind: 'frame', pixels: buffer, delay }, [buffer]);
  }

  async finish(): Promise<Blob> {
    const bytes = await this.ask({ kind: 'finish' });
    if (!bytes) throw new Error('gif');
    return new Blob([bytes], { type: 'image/gif' });
  }

  close(): void {
    this.worker.terminate();
  }

  private ask(request: GifRequest_t, transfer: ArrayBuffer[] = []) {
    return new Promise<ArrayBuffer | undefined>((resolve, reject) => {
      this.worker.onmessage = ({ data }: MessageEvent<GifResponse_t>) =>
        'error' in data ? reject(new Error(data.error)) : resolve(data.bytes);
      this.worker.onerror = () => reject(new Error('worker'));
      this.worker.postMessage(request, transfer);
    });
  }
}
