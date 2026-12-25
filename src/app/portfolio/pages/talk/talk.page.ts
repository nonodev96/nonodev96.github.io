import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { MarkdownComponent } from 'ngx-markdown';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Lang_t } from '@app/portfolio/i18n/lang';
import { SlidesComponent } from '@app/portfolio/slides/slides.component';
import { SeoService } from '@app/services/seo/seo.service';
import { MARKDOWN_PROVIDERS } from '@shared/markdown.providers';
import type { LoadedTalk_t } from './talk.routes';

/**
 * El texto de la charla mientras carga Reveal.js, y lo que leen los buscadores
 * en el HTML. Va aparte porque el selector de MarkdownComponent también coincide
 * con el [markdown] de nn-slides.
 */
@Component({
  selector: 'nn-talk-outline',
  imports: [MarkdownComponent],
  template: '<markdown [data]="text()" />',
  providers: [MARKDOWN_PROVIDERS],
  changeDetection: ChangeDetectionStrategy.OnPush
})
class TalkOutlineComponent {
  readonly text = input.required<string>();
}

/** Una charla a pantalla completa, sin la cabecera ni el pie de la web. */
@Component({
  selector: 'nn-portfolio-talk',
  imports: [RouterLink, SlidesComponent, TalkOutlineComponent],
  template: `
    <main>
      <nn-slides [markdown]="talk.markdown">
        <a [routerLink]="i18n.path('workshops')">{{ i18n.t().slides.back }}</a>
        <div deckFallback [attr.lang]="talk.lang === i18n.lang() ? null : talk.lang">
          <h1>{{ talk.title }}</h1>
          <p>{{ talk.summary }}</p>
          <!-- Solo va en el HTML: el navegador no lo vuelve a crear, ya tiene la presentación. -->
          @defer (when false; hydrate never) {
            <nn-talk-outline [text]="talk.outline" />
          }
        </div>
      </nn-slides>
    </main>
  `,
  styles: 'main { height: 100dvh; }',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TalkPage {
  readonly i18n = inject(I18nService);
  readonly talk: LoadedTalk_t;

  constructor() {
    const { data } = inject(ActivatedRoute).snapshot;
    this.talk = data['talk'];
    // Fuera del layout del portfolio, el idioma lo fija la propia página.
    this.i18n.use(data['lang'] as Lang_t);
    const path = this.i18n.path('workshops', this.talk.slug);
    inject(SeoService).set({
      title: this.talk.title,
      description: this.talk.summary,
      path,
      parents: [
        {
          name: this.i18n.t().workshops.title,
          path: this.i18n.path('workshops')
        }
      ],
      onlySpanish: !this.talk.translated
    });
  }
}
