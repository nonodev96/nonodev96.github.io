import {
  ChangeDetectionStrategy,
  Component,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { filter, map } from 'rxjs';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { LANGS, type Lang_t, type PageKey_t } from '@app/portfolio/i18n/lang';

const NAV: Exclude<PageKey_t, 'home'>[] = [
  'projects',
  'workshops',
  'blog',
  'awards',
  'cv'
];

@Component({
  selector: 'nn-portfolio-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './portfolio-layout.component.html',
  styleUrl: './portfolio-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioLayoutComponent {
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);
  readonly langs = LANGS;
  readonly year = new Date().getFullYear();
  readonly menuOpen = signal(false);
  readonly nav = NAV;

  /** URL actual, para enlazar la misma página en el otro idioma. */
  readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects)
    ),
    { initialValue: this.router.url }
  );

  constructor() {
    // El idioma sale de la ruta (/en o raíz) y se fija antes de crear las páginas.
    const lang = inject(ActivatedRoute).snapshot.data['lang'] as Lang_t;
    this.i18n.use(lang ?? 'es');
    this.router.events
      .pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe((e) => this.i18n.updateAlternates(e.urlAfterRedirects));
  }

  toggleMenu() {
    this.menuOpen.update((open) => !open);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }
}
