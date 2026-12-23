import type { MaskRequest_t, MaskResponse_t } from './background.types';
import { createCanvas, fitWithin } from './canvas';
import { ImageToolError } from './image.types';

/** Lo que admite el modelo. */
const INPUT_SIDE = 320;
/** Detalle con el que se ajustan los bordes. */
const GUIDE_SIDE = 1024;

/** Busca lo principal de cada imagen. El modelo se descarga con la primera. */
export class BackgroundRemover {
  private worker: Worker | undefined;
  private lastId = 0;

  /** Máscara con lo que se conserva, en su transparencia. */
  async mask(source: HTMLCanvasElement): Promise<HTMLCanvasElement> {
    const small = fitWithin(source, GUIDE_SIDE);
    const guide = pixels(small, small.width, small.height);
    const input = pixels(small, INPUT_SIDE, INPUT_SIDE);
    const mask = await this.ask({ id: ++this.lastId, input, guide });
    const [canvas, context] = createCanvas(mask.width, mask.height);
    context.putImageData(mask, 0, 0);
    return canvas;
  }

  private ask(request: MaskRequest_t): Promise<ImageData> {
    this.worker ??= new Worker(
      new URL('./background.worker', import.meta.url),
      { type: 'module' }
    );
    const worker = this.worker;
    return new Promise((resolve, reject) => {
      const stop = () => {
        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
      };
      const onMessage = ({ data }: MessageEvent<MaskResponse_t>) => {
        if (data.id !== request.id) return;
        stop();
        if ('mask' in data) resolve(data.mask);
        else reject(new ImageToolError('model'));
      };
      const onError = () => {
        stop();
        this.close();
        reject(new ImageToolError('model'));
      };
      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      worker.postMessage(request);
    });
  }

  close(): void {
    this.worker?.terminate();
    this.worker = undefined;
  }
}

/** Píxeles sobre blanco: el modelo no entiende de transparencias. */
function pixels(source: HTMLCanvasElement, width: number, height: number) {
  const [canvas, context] = createCanvas(width, height);
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}
