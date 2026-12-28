import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DOCUMENT,
  type ElementRef,
  effect,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { ThemeService } from '@app/services/theme/theme.service';

/**
 * Los comentarios de los artículos, en GitHub Discussions con giscus. Los datos
 * los da https://giscus.app; no son secretos.
 */
const COMMENTS = {
  repo: 'nonodev96/nonodev96.github.io',
  repoId: 'R_kgDOKvUsVg',
  category: 'Announcements',
  categoryId: 'DIC_kwDOKvUsVs4DOX9G'
};

/**
 * Los comentarios de un artículo. No se carga nada de giscus.app hasta que se
 * pide, para no compartir la visita con otra web sin avisar.
 */
@Component({
  selector: 'nn-comments',
  template: `
    @let t = i18n.t().blog;
    <h2 id="comments-title">{{ t.comments }}</h2>
    @if (!open()) {
      <p class="s-muted help">{{ t.commentsHelp }}</p>
      <button type="button" class="s-btn s-btn--outline" (click)="show()">{{ t.openComments }}</button>
    }
    <div #box class="giscus"></div>
  `,
  styles: `
    :host { display: block; }
    h2 { margin-bottom: 1.5rem; }
    .help { max-width: 40rem; margin-bottom: 1.5rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CommentsComponent {
  readonly slug = input.required<string>();
  readonly i18n = inject(I18nService);
  readonly open = signal(false);
  private readonly document = inject(DOCUMENT);
  private readonly theme = inject(ThemeService);
  private readonly colors = computed(() =>
    this.theme.dark() ? 'dark' : 'light'
  );
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');

  constructor() {
    // Al cambiar el tema de la web con los comentarios ya abiertos.
    effect(() => {
      const setConfig = { theme: this.colors() };
      this.box()
        .nativeElement.querySelector('iframe')
        ?.contentWindow?.postMessage(
          { giscus: { setConfig } },
          'https://giscus.app'
        );
    });
    afterNextRender(() => {
      // Viene de identificarse en GitHub (src/index.html).
      const view = this.document.defaultView as { nnOpenComments?: boolean };
      if (!view.nnOpenComments) return;
      view.nnOpenComments = false;
      this.show();
      this.box().nativeElement.scrollIntoView();
    });
  }

  show(): void {
    this.open.set(true);
    const script = this.document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.crossOrigin = 'anonymous';
    Object.assign(script.dataset, COMMENTS, {
      // Los dos idiomas de un artículo comparten los comentarios.
      mapping: 'specific',
      term: `blog/${this.slug()}`,
      strict: '1',
      inputPosition: 'top',
      theme: this.colors(),
      lang: this.i18n.lang()
    });
    this.box().nativeElement.after(script);
  }
}
