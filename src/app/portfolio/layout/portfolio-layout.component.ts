import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { PROFILE } from '@app/portfolio/portfolio.data';
import { filter, skip } from 'rxjs';

@Component({
  selector: 'nn-portfolio-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './portfolio-layout.component.html',
  styleUrl: './portfolio-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'onEscape()' }
})
export class PortfolioLayoutComponent {
  readonly profile = PROFILE;
  readonly year = new Date().getFullYear();
  readonly menuOpen = signal(false);

  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly menuToggle =
    viewChild.required<ElementRef<HTMLButtonElement>>('menuToggle');

  readonly nav = [
    { label: 'Proyectos', path: '/proyectos' },
    { label: 'Talleres', path: '/talleres' },
    { label: 'Blog', path: '/blog' },
    { label: 'Premios', path: '/premios' },
    { label: 'CV', path: '/cv' }
  ];

  constructor() {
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
