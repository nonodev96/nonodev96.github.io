import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  type ElementRef,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';

interface CommentsConfig_t {
  repo: string;
  repoId: string;
  category: string;
  categoryId: string;
}

/**
 * Los comentarios de los artículos, en GitHub Discussions con giscus. Con `null`
 * no se enseñan. Los datos los da https://giscus.app, después de activar
 * Discussions en el repositorio e instalar su aplicación.
 */
export const COMMENTS: CommentsConfig_t | null = null;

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
  private readonly box = viewChild.required<ElementRef<HTMLElement>>('box');

  constructor() {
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
    if (!COMMENTS) return;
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
      theme: 'preferred_color_scheme',
      lang: this.i18n.lang()
    });
    this.box().nativeElement.after(script);
  }
}
