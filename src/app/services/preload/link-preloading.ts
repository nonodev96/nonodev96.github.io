import { DOCUMENT, Injectable, Injector, inject } from '@angular/core';
import { type PreloadingStrategy, type Route, Router } from '@angular/router';
import { EMPTY, type Observable } from 'rxjs';

/**
 * Descarga el código de una página al señalar su enlace, con el ratón, el dedo o
 * el teclado, para que ya esté al pulsarlo. No descarga nada más.
 */
@Injectable({ providedIn: 'root' })
export class LinkPreloading implements PreloadingStrategy {
  private readonly document = inject(DOCUMENT);
  // El Router crea esta estrategia, así que se le pide después.
  private readonly injector = inject(Injector);
  /** Lo que falta por descargar de cada ruta. */
  private readonly pending = new Map<Route, () => Observable<unknown>>();
  private listening = false;

  /** El Router lo llama tras cada navegación con las rutas sin descargar. */
  preload(route: Route, load: () => Observable<unknown>): Observable<unknown> {
    this.pending.set(route, load);
    if (!this.listening) {
      this.listening = true;
      const onPoint = (event: Event) => this.follow(event.target);
      for (const type of ['pointerover', 'touchstart', 'focusin']) {
        this.document.addEventListener(type, onPoint, { passive: true });
      }
    }
    return EMPTY;
  }

  private follow(target: EventTarget | null): void {
    const link = target instanceof Element ? target.closest('a') : null;
    if (!link || link.target || link.origin !== location.origin) return;
    const segments = decodeURI(link.pathname).split('/').filter(Boolean);
    const route = findRoute(this.injector.get(Router).config, segments);
    const load = route && this.pending.get(route);
    if (!load) return;
    this.pending.delete(route);
    // Si falla, el Router lo vuelve a pedir al navegar.
    load().subscribe({ error: () => {} });
  }
}

/** La página de una dirección, entre las rutas de app.routes.ts. */
function findRoute(routes: Route[], segments: string[]): Route | undefined {
  for (const route of routes) {
    // Las que tienen condiciones y las redirecciones las decide el Router.
    if (route.path === '**' || route.canMatch || route.redirectTo) continue;
    const path = (route.path ?? '').split('/').filter(Boolean);
    const matches = path.every(
      (part, i) => segments[i] && (part.startsWith(':') || part === segments[i])
    );
    if (!matches) continue;
    const rest = segments.slice(path.length);
    const found = route.children
      ? findRoute(route.children, rest)
      : rest.length
        ? undefined
        : route;
    if (found) return found;
  }
  return undefined;
}
