import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  type OnInit
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { ToolKey_t } from '@app/portfolio/i18n/lang';
import { OfflineService } from '@app/services/offline/offline.service';
import {
  ogImagePath,
  type Seo_t,
  SeoService
} from '@app/services/seo/seo.service';
import { TOOLS_UI } from '../tools.i18n';
import type { GuideKey_t } from './guides';
import { ToolGuideComponent } from './tool-guide.component';

export interface ToolSection_t {
  title: string;
  /** Para buscadores, si el título no dice bastante por sí solo. */
  seoTitle?: string;
  lead: string;
  description: string;
  path: string;
  /** Texto del enlace a la portada de la herramienta. */
  back: string;
  /** Sus pasos y dudas habituales (guides.ts). */
  guide: GuideKey_t;
}

/** Categorías de aplicación que entiende Google, para los datos estructurados. */
const CATEGORIES: Record<ToolKey_t, string> = {
  pomodoro: 'UtilitiesApplication',
  qr: 'UtilitiesApplication',
  password: 'SecurityApplication',
  contrast: 'DesignApplication',
  encoder: 'DeveloperApplication',
  pdf: 'BusinessApplication',
  image: 'MultimediaApplication',
  video: 'MultimediaApplication',
  code: 'DeveloperApplication',
  share: 'UtilitiesApplication',
  games: 'GameApplication'
};

/** Marco común de una herramienta: título, metadatos y enlace al listado. */
@Component({
  selector: 'nn-tool-shell',
  imports: [RouterLink, ToolGuideComponent],
  template: `
    @let meta = section() ?? ui().items[tool()];
    <section class="s-section s-section--first head">
      <div class="s-container s-grid">
        <div class="s-col-7">
          <span class="s-eyebrow">{{ ui().eyebrow }}</span>
          <h1>{{ meta.title }}</h1>
        </div>
        <div class="s-col-5 intro">
          <p class="s-lead">{{ meta.lead }}</p>
        </div>
      </div>
    </section>
    <section class="s-section body" [attr.aria-label]="meta.title">
      <div class="s-container">
        <ng-content></ng-content>
        <div class="s-links back">
          @if (section(); as s) {
            <a class="s-link s-link--internal" [routerLink]="i18n.toolPath(tool())">{{ s.back }}</a>
          }
          <a class="s-link s-link--internal" [routerLink]="i18n.path('tools')">{{ ui().back }}</a>
        </div>
      </div>
    </section>
    <!-- Va en el HTML; su código solo se descarga al llegar desde otra página. -->
    @defer (on immediate; hydrate never) {
      <section class="s-section s-section--paper">
        <nn-tool-guide [guideKey]="section()?.guide ?? tool()"></nn-tool-guide>
      </section>
    }
  `,
  styles: `
    .head { padding-bottom: 3rem; }
    .head h1 { font-size: clamp(2.5rem, 5vw, 4rem); hyphens: manual; }
    .body { padding-top: 3rem; }
    .intro { align-self: end; }
    .back { margin-top: 4rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ToolShellComponent implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly offline = inject(OfflineService);
  readonly i18n = inject(I18nService);
  readonly tool = input.required<ToolKey_t>();
  /** Página interior de una herramienta, con sus propios textos y ruta. */
  readonly section = input<ToolSection_t>();
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()]);

  ngOnInit(): void {
    const section = this.section();
    const item = this.ui().items[this.tool()];
    const { title, seoTitle = title, description } = section ?? item;
    const path = this.i18n.toolPath(this.tool());
    const seo: Seo_t = {
      title: seoTitle,
      description,
      path: section?.path ?? path,
      image: ogImagePath(path),
      parents: [
        { name: this.ui().title, path: this.i18n.path('tools') },
        ...(section ? [{ name: item.title, path }] : [])
      ]
    };
    const category = CATEGORIES[this.tool()];
    this.seo.set({
      ...seo,
      jsonLd: this.seo.applicationJsonLd(seo, category)
    });
    this.offline.start();
  }
}
