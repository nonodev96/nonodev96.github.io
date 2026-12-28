import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  DOCUMENT,
  type ElementRef,
  effect,
  inject,
  input,
  PLATFORM_ID,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Deck } from './deck';

export type DeckScheme_t = 'light' | 'dark';

/**
 * Presentación de Reveal.js a partir de Markdown. Reveal.js y el tema solo se
 * descargan al usarla.
 *
 *   <nn-slides [markdown]="md" />            ocupa el alto de su contenedor
 *   <nn-slides [markdown]="md" embedded />   dentro de un artículo u otra página
 *
 * Lo que se ponga dentro aparece a la izquierda de la barra. Mientras carga (y
 * en el HTML pre-renderizado) se ve el contenido marcado con `deckFallback`.
 */
@Component({
  selector: 'nn-slides',
  template: `
    @let t = i18n.t().slides;
    <div class="nn-deck" [class.nn-deck--embedded]="embedded()" [class.nn-deck--receiver]="receiver()" [attr.data-scheme]="scheme()">
      <div class="nn-deck__bar">
        <div class="nn-deck__start"><ng-content /></div>
        <a class="nn-deck__action" [href]="pdfUrl()" target="_blank" rel="noopener" [hidden]="embedded()">PDF<span class="nn-deck__sr">{{ i18n.t().layout.newTab }}</span></a>
        <button type="button" class="nn-deck__action" [title]="t.toggleScheme" (click)="toggleScheme()">{{ t.scheme }}</button>
        <button type="button" class="nn-deck__action" (click)="fullscreen()">{{ t.fullscreen }}</button>
      </div>
      <div class="nn-deck__stage">
        <div #viewport class="nn-deck__viewport reveal-viewport"></div>
        @if (!ready()) {
          <div class="nn-deck__fallback">
            <ng-content select="[deckFallback]" />
            @if (failed()) { <p role="alert">{{ t.error }}</p> }
          </div>
        }
      </div>
    </div>
  `,
  styles: ':host { display: block; height: 100%; }',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SlidesComponent {
  readonly markdown = input.required<string>();
  readonly embedded = input(false, {
    transform: (value: boolean | string) => value === '' || value === true
  });

  readonly i18n = inject(I18nService);
  readonly ready = signal(false);
  readonly failed = signal(false);
  /** Sin valor, sigue el modo claro u oscuro de la web. */
  readonly scheme = signal<DeckScheme_t | null>(null);
  readonly pdfUrl = signal('?print-pdf');
  /** Dentro de la vista del orador (tecla S). */
  readonly receiver = signal(false);

  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly viewport =
    viewChild.required<ElementRef<HTMLElement>>('viewport');
  private deck: Deck | null = null;
  /** Sube con cada montaje: descarta el que termina tarde. */
  private run = 0;

  constructor() {
    const styles = this.loadStyles();
    if (this.isBrowser) {
      const { pathname, search } = this.document.location;
      this.pdfUrl.set(`${pathname}?print-pdf`);
      this.receiver.set(/receiver/i.test(search));
    }
    effect(() => {
      const options = { markdown: this.markdown(), embedded: this.embedded() };
      if (this.isBrowser) this.mount(options, styles);
    });
    inject(DestroyRef).onDestroy(() => this.clear());
  }

  toggleScheme(): void {
    const element = this.viewport().nativeElement;
    const dark = getComputedStyle(element).colorScheme === 'dark';
    this.scheme.set(dark ? 'light' : 'dark');
  }

  fullscreen(): void {
    this.viewport().nativeElement.requestFullscreen?.();
  }

  private async mount(
    options: { markdown: string; embedded: boolean },
    styles: Promise<void>
  ): Promise<void> {
    this.clear();
    const run = this.run;
    this.ready.set(false);
    this.failed.set(false);
    try {
      const [{ createDeck }] = await Promise.all([import('./deck'), styles]);
      if (run !== this.run) return;
      const deck = await createDeck(this.viewport().nativeElement, options);
      if (run !== this.run) {
        deck.dispose();
        return;
      }
      this.deck = deck;
      deck.api.addKeyBinding(
        {
          keyCode: 84,
          key: 'T',
          description: this.i18n.t().slides.toggleScheme
        },
        () => this.toggleScheme()
      );
      this.ready.set(true);
    } catch (error) {
      console.error('[slides]', error);
      if (run === this.run) this.failed.set(true);
    }
  }

  private clear(): void {
    this.run++;
    this.deck?.dispose();
    this.deck = null;
  }

  /**
   * Los estilos son un bundle aparte (`reveal.css`, ver angular.json). Al
   * pre-renderizar, el enlace queda en el HTML y la página no parpadea.
   */
  private loadStyles(): Promise<void> {
    const id = 'reveal-css';
    let link = this.document.getElementById(id) as HTMLLinkElement | null;
    if (!link) {
      link = this.document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'reveal.css';
      this.document.head.appendChild(link);
    }
    if (!this.isBrowser || link.sheet) return Promise.resolve();
    const element = link;
    return new Promise((resolve, reject) => {
      element.addEventListener('load', () => resolve(), { once: true });
      element.addEventListener('error', () => reject(new Error('reveal.css')), {
        once: true
      });
    });
  }
}
