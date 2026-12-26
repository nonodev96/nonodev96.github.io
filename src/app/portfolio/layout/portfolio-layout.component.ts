import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  computed,
  inject,
  signal,
  viewChild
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
import { filter, map, skip } from 'rxjs';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { LANGS, type Lang_t, type PageKey_t } from '@app/portfolio/i18n/lang';
import { ConsentService } from '@app/services/analytics/consent.service';
import { ThemeService } from '@app/services/theme/theme.service';
import { COOKIE_LINK } from '@app/components/cookie-consent/cookie-consent.i18n';

const NAV: Exclude<PageKey_t, 'home' | 'search'>[] = [
  'projects',
  'workshops',
  'blog',
  'cv',
  'tools'
];

@Component({
  selector: 'nn-portfolio-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './portfolio-layout.component.html',
  styleUrl: './portfolio-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'onEscape()' }
})
export class PortfolioLayoutComponent {
  private readonly router = inject(Router);
  readonly i18n = inject(I18nService);
  readonly langs = LANGS;
  readonly year = new Date().getFullYear();
  readonly menuOpen = signal(false);
  readonly nav = NAV;
  readonly consent = inject(ConsentService);
  readonly theme = inject(ThemeService);
  readonly cookieLink = COOKIE_LINK;

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly menuToggle =
    viewChild.required<ElementRef<HTMLButtonElement>>('menuToggle');

  /** URL actual, para enlazar la misma página en el otro idioma. */
  readonly url = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects)
    ),
    { initialValue: this.router.url }
  );

  readonly skipHref = computed(() => {
    const path = this.url().split(/[?#]/)[0].replace(/\/+$/, '');
    return `${path}/#contenido`;
  });

  constructor() {
    // El idioma sale de la ruta (/en o raíz) y se fija antes de crear las páginas.
    const lang = inject(ActivatedRoute).snapshot.data['lang'] as Lang_t;
    this.i18n.use(lang ?? 'es');

    // En una SPA el foco se queda en el enlace pulsado al cambiar de página.
    // Lo llevamos al contenido para que teclado y lector de pantalla empiecen
    // por la página nueva (salvo si se navega a un ancla dentro de la página).
    inject(Router)
      .events.pipe(
        filter((e): e is NavigationEnd => e instanceof NavigationEnd),
        skip(1),
        filter((e) => !e.urlAfterRedirects.includes('#')),
        takeUntilDestroyed(inject(DestroyRef))
      )
      .subscribe(() =>
        this.main().nativeElement.focus({ preventScroll: true })
      );
  }

  /**
   * El enlace para saltar al contenido. Un `#contenido` a secas llevaría a la
   * portada, por el <base href="/">.
   */
  skipToContent(event: Event) {
    event.preventDefault();
    this.main().nativeElement.focus();
  }

  toggleMenu() {
    this.menuOpen.update((open) => !open);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }

  onEscape() {
    if (!this.menuOpen()) return;
    this.closeMenu();
    this.menuToggle().nativeElement.focus();
  }
}
