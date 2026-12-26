import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
  Injectable,
  PLATFORM_ID,
  computed,
  inject,
  signal
} from '@angular/core';

type Theme_t = 'light' | 'dark';

/** La misma que lee el script de src/index.html. */
const THEME_KEY = 'nn-theme';

/** Lo que define el script en línea de src/index.html. */
interface ThemeWindow_t {
  nnSetTheme?: (theme: Theme_t | null) => void;
}

/**
 * El tema de la web: el elegido con el botón del menú o, sin elegir, el del
 * sistema. Los colores de cada uno están en src/scss/swiss.scss.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  /** Con null se sigue el del sistema. */
  private readonly chosen = signal<Theme_t | null>(null);
  private readonly systemDark = signal(false);

  readonly dark = computed(() =>
    this.chosen() ? this.chosen() === 'dark' : this.systemDark()
  );

  constructor() {
    if (!isPlatformBrowser(inject(PLATFORM_ID))) return;
    const { theme } = this.document.documentElement.dataset;
    if (theme === 'light' || theme === 'dark') this.chosen.set(theme);
    const system = matchMedia('(prefers-color-scheme: dark)');
    this.systemDark.set(system.matches);
    system.addEventListener('change', (e) => this.systemDark.set(e.matches));
  }

  toggle(): void {
    const theme = this.dark() ? 'light' : 'dark';
    // Si coincide con el del sistema, se le vuelve a seguir.
    const isSystem = (theme === 'dark') === this.systemDark();
    this.chosen.set(isSystem ? null : theme);
    (this.document.defaultView as ThemeWindow_t).nnSetTheme?.(this.chosen());
    try {
      if (isSystem) localStorage.removeItem(THEME_KEY);
      else localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Sin almacenamiento, el tema dura lo que la visita.
    }
  }
}
