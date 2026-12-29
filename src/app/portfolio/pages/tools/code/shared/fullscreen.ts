import {
  afterNextRender,
  DestroyRef,
  type ElementRef,
  inject,
  type Signal,
  signal
} from '@angular/core';

/** Pone una caja a pantalla completa. El estilo lo da quien la usa, según `on`. */
export interface Fullscreen_t {
  readonly on: Signal<boolean>;
  toggle(): Promise<void>;
  /** Vuelve a la página, si estaba puesta. */
  leave(): Promise<void>;
}

/**
 * Donde no se puede pedir la pantalla, como en Safari de iPhone, `on` también se
 * enciende, para ocupar al menos toda la ventana. Se llama al crear el componente.
 */
export function fullscreen(
  box: Signal<ElementRef<HTMLElement> | undefined>
): Fullscreen_t {
  const on = signal(false);
  const set = (value: boolean) => {
    on.set(value);
    // La página de debajo no se desplaza.
    document.documentElement.style.overflow = value ? 'hidden' : '';
  };
  const leave = async () => {
    if (!on()) return;
    set(false);
    if (document.fullscreenElement) await document.exitFullscreen();
  };
  const destroyRef = inject(DestroyRef);
  afterNextRender(() => {
    // También se sale con Escape o con el botón de atrás del móvil.
    const follow = () => {
      if (!document.fullscreenElement) void leave();
    };
    const onKey = ({ key }: KeyboardEvent) => {
      if (key === 'Escape') follow();
    };
    document.addEventListener('fullscreenchange', follow);
    document.addEventListener('keydown', onKey);
    destroyRef.onDestroy(() => {
      document.removeEventListener('fullscreenchange', follow);
      document.removeEventListener('keydown', onKey);
      void leave();
    });
  });
  return {
    on: on.asReadonly(),
    leave,
    async toggle() {
      if (on()) {
        await leave();
        return;
      }
      set(true);
      try {
        await box()?.nativeElement.requestFullscreen();
      } catch {
        // Se queda en la ventana.
      }
    }
  };
}
