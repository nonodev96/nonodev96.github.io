import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  inject,
  signal
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { PageKey_t } from '@app/portfolio/i18n/lang';
import { SeoService } from '@app/services/seo/seo.service';
import { ogImagePath } from '@app/services/seo/urls';

/** Página 404: cualquier ruta que no existe, sin cambiar la dirección. */
@Component({
  selector: 'nn-portfolio-not-found',
  imports: [RouterLink],
  template: `
    @let t = i18n.t().notFound;
    <section class="s-section s-section--first">
      <div class="s-container s-grid">
        <div class="s-col-8">
          <span class="s-eyebrow">{{ t.eyebrow }}</span>
          <h1>{{ t.title }}</h1>
        </div>
        <div class="s-col-4 intro">
          <p class="s-lead">{{ t.lead }}</p>
          <p class="s-index requested"><span class="s-sr-only">{{ t.requested }} </span>{{ requested() }}</p>
        </div>
        <div class="s-col-12 s-actions">
          <a class="s-btn" [routerLink]="i18n.path('home')">{{ t.home }}</a>
        </div>
      </div>
    </section>

    <section class="s-section s-section--paper" aria-labelledby="not-found-links">
      <div class="s-container s-grid">
        <div class="s-col-5">
          <h2 id="not-found-links">{{ t.linksTitle }}</h2>
        </div>
        <div class="s-col-7">
          <ul class="s-rows">
            @for (key of pages; track key) {
              <li>
                <a class="s-row" [routerLink]="i18n.path(key)">
                  <div class="s-row__meta"><h3>{{ i18n.t().nav[key] }}</h3></div>
                  <div class="s-row__body s-muted">{{ t.links[key] }}</div>
                </a>
              </li>
            }
          </ul>
        </div>
      </div>
    </section>
  `,
  styles: `
    .intro { align-self: end; }
    .requested { margin-top: 1rem; overflow-wrap: anywhere; }
    .s-actions { margin-top: 1rem; }
    .s-rows li:last-child .s-row { border-bottom: none; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioNotFoundPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly seo = inject(SeoService);
  readonly i18n = inject(I18nService);

  readonly pages = ['projects', 'blog', 'cv'] as const satisfies PageKey_t[];
  /** Dirección que se pidió, tal como la escribiría una persona. */
  readonly requested = signal('');

  ngOnInit(): void {
    // Angular reutiliza la página al ir de una ruta inexistente a otra.
    this.route.url.subscribe(() => {
      const path = this.router.url.split(/[?#]/)[0];
      this.requested.set(readable(path));
      const t = this.i18n.t().notFound;
      this.seo.set({
        title: t.pageTitle,
        description: t.lead,
        path,
        image: ogImagePath(this.i18n.path('home')),
        notFound: true
      });
    });
  }
}

function readable(path: string): string {
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}
