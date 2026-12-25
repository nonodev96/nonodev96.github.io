import {
  DOCUMENT,
  Injectable,
  Injector,
  afterNextRender,
  inject,
  isDevMode
} from '@angular/core';

/**
 * Las herramientas sin conexión. Registra el service worker (scripts/sw.js), que
 * guarda lo que se va usando. Con la web instalada como app se guardan todas.
 */
@Injectable({ providedIn: 'root' })
export class OfflineService {
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private started = false;

  /** Lo llaman las páginas de herramientas. */
  start(): void {
    if (this.started) return;
    this.started = true;
    afterNextRender(
      () => {
        const view = this.document.defaultView;
        // En `ng serve` no hay service worker.
        if (!view || !('serviceWorker' in view.navigator) || isDevMode()) {
          return;
        }
        this.register(view).catch((error) => {
          console.warn('[offline]', error);
        });
      },
      { injector: this.injector }
    );
  }

  private async register(view: Window): Promise<void> {
    const { serviceWorker } = view.navigator;
    await serviceWorker.register('/sw.js');
    const saveAll = async () => {
      const { active } = await serviceWorker.ready;
      active?.postMessage('save-all');
    };
    view.addEventListener('appinstalled', saveAll);
    if (view.matchMedia('(display-mode: standalone)').matches) await saveAll();
  }
}
