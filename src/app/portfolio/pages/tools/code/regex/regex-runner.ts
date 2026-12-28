import type { RegexRequest_t, RegexResult_t } from './regex.types';

/** Una expresión con mucho retroceso puede tardar años: pasado esto se corta. */
const TIMEOUT_MS = 2000;

/**
 * Prueba la expresión en un trabajador, que se puede parar si se atasca. Solo
 * importa la última petición: la anterior se resuelve como 'cancelled'.
 */
export class RegexRunner {
  private worker?: Worker;
  private id = 0;
  private pending?: (result: 'cancelled') => void;

  run(
    request: Omit<RegexRequest_t, 'id'>
  ): Promise<RegexResult_t | 'timeout' | 'cancelled'> {
    // Si sigue ocupado con la anterior, se empieza con otro.
    if (this.pending) this.stop();
    const id = ++this.id;
    const worker = (this.worker ??= new Worker(
      new URL('./regex.worker', import.meta.url),
      {
        type: 'module'
      }
    ));
    return new Promise((resolve, reject) => {
      const finish = () => {
        clearTimeout(timer);
        this.pending = undefined;
      };
      const timer = setTimeout(() => {
        finish();
        this.stop();
        resolve('timeout');
      }, TIMEOUT_MS);
      this.pending = (result) => {
        finish();
        resolve(result);
      };
      worker.onmessage = ({ data }: MessageEvent<RegexResult_t>) => {
        if (data.id !== id) return;
        finish();
        resolve(data);
      };
      worker.onerror = (event) => {
        finish();
        this.stop();
        reject(new Error(event.message));
      };
      worker.postMessage({ id, ...request } satisfies RegexRequest_t);
    });
  }

  stop(): void {
    this.worker?.terminate();
    this.worker = undefined;
    this.pending?.('cancelled');
  }
}
