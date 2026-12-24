import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Lang_t } from '@app/portfolio/i18n/lang';
import { SlidesComponent } from '@app/portfolio/slides/slides.component';
import { SeoService } from '@app/services/seo/seo.service';
import type { LoadedTalk_t } from './talk.routes';

/** Una charla a pantalla completa, sin la cabecera ni el pie de la web. */
@Component({
  selector: 'nn-portfolio-talk',
  imports: [RouterLink, SlidesComponent],
  template: `
    <main>
      <nn-slides [markdown]="talk.markdown">
        <a [routerLink]="i18n.path('workshops')">{{ i18n.t().slides.back }}</a>
        <div deckFallback>
          <h1>{{ talk.title }}</h1>
          <p>{{ talk.summary }}</p>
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
    this.i18n.updateAlternates(inject(Router).url);
    inject(SeoService).set({
      title: this.talk.title,
      description: this.talk.summary,
      path
    });
  }
}
