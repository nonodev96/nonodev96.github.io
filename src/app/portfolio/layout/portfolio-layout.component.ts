import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { PROFILE } from '@app/portfolio/portfolio.data';

@Component({
  selector: 'nn-portfolio-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './portfolio-layout.component.html',
  styleUrl: './portfolio-layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioLayoutComponent {
  readonly profile = PROFILE;
  readonly year = new Date().getFullYear();
  readonly menuOpen = signal(false);

  readonly nav = [
    { label: 'Proyectos', path: '/proyectos' },
    { label: 'Talleres', path: '/talleres' },
    { label: 'Blog', path: '/blog' },
    { label: 'Premios', path: '/premios' },
    { label: 'CV', path: '/cv' }
  ];

  toggleMenu() {
    this.menuOpen.update((open) => !open);
  }

  closeMenu() {
    this.menuOpen.set(false);
  }
}
