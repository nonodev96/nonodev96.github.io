import { DOCUMENT } from '@angular/common';
import { computed, Injectable, inject, signal } from '@angular/core';
import { absoluteUrl } from '@app/services/seo/urls';
import { CONTENT } from './content';
import {
  type CodeTask_t,
  codeTaskPath,
  type GameTask_t,
  gameTaskPath,
  type ImageTask_t,
  imageTaskPath,
  LANGS,
  type Lang_t,
  type PageKey_t,
  type PdfTask_t,
  pagePath,
  pdfTaskPath,
  type ToolKey_t,
  toolPath,
  translateUrl,
  type VideoTask_t,
  videoTaskPath
} from './lang';
import { UI } from './ui';

/** Idioma activo del portfolio, sus textos y sus rutas. */
@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly document = inject(DOCUMENT);

  readonly lang = signal<Lang_t>('es');
  /** Contenido (proyectos, CV, premios...) en el idioma activo. */
  readonly data = computed(() => CONTENT[this.lang()]);
  /** Textos de la interfaz en el idioma activo. */
  readonly t = computed(() => UI[this.lang()]);

  /** Lo llama el layout con el idioma de su ruta, antes de pintar las páginas. */
  use(lang: Lang_t): void {
    this.lang.set(lang);
    this.document.documentElement.lang = lang;
    // El de la app instalada, con sus textos y su página de inicio en cada idioma.
    this.document.head
      .querySelector('link[rel="manifest"]')
      ?.setAttribute(
        'href',
        lang === 'en' ? 'site.en.webmanifest' : 'site.webmanifest'
      );
  }

  /** Ruta de una página en el idioma activo. */
  path(key: PageKey_t, ...segments: string[]): string {
    const base = pagePath(this.lang(), key);
    return segments.length ? `${base}/${segments.join('/')}` : base;
  }

  /** Ruta de una herramienta en el idioma activo. */
  toolPath(tool: ToolKey_t): string {
    return toolPath(this.lang(), tool);
  }

  /** Ruta de una tarea del editor de PDF en el idioma activo. */
  pdfTaskPath(task: PdfTask_t): string {
    return pdfTaskPath(this.lang(), task);
  }

  /** Ruta de una tarea del editor de imágenes en el idioma activo. */
  imageTaskPath(task: ImageTask_t): string {
    return imageTaskPath(this.lang(), task);
  }

  /** Ruta de una tarea del editor de vídeo en el idioma activo. */
  videoTaskPath(task: VideoTask_t): string {
    return videoTaskPath(this.lang(), task);
  }

  /** Ruta de una herramienta de Code Studio en el idioma activo. */
  codeTaskPath(task: CodeTask_t): string {
    return codeTaskPath(this.lang(), task);
  }

  /** Ruta de un juego en el idioma activo. */
  gameTaskPath(task: GameTask_t): string {
    return gameTaskPath(this.lang(), task);
  }

  /** La URL actual en otro idioma. */
  urlIn(lang: Lang_t, currentUrl: string): string {
    return translateUrl(currentUrl, lang);
  }

  /**
   * Enlaces <link rel="alternate" hreflang> de la página actual, para que los
   * buscadores relacionen la versión en español con la inglesa. Con null los
   * quita: la página 404 y las que no están traducidas no tienen equivalente.
   * Lo llama SeoService.
   */
  updateAlternates(currentUrl: string | null): void {
    const head = this.document.head;
    if (currentUrl === null) {
      for (const link of head.querySelectorAll('link[hreflang]')) link.remove();
      return;
    }
    const entries: [string, string][] = [
      ...LANGS.map((l): [string, string] => [l, translateUrl(currentUrl, l)]),
      ['x-default', translateUrl(currentUrl, 'es')]
    ];
    for (const [hreflang, path] of entries) {
      let link = head.querySelector<HTMLLinkElement>(
        `link[rel="alternate"][hreflang="${hreflang}"]`
      );
      if (!link) {
        link = this.document.createElement('link');
        link.rel = 'alternate';
        link.hreflang = hreflang;
        head.appendChild(link);
      }
      // Misma forma que la URL canónica (con barra final), ver SeoService.
      link.href = absoluteUrl(path);
    }
  }
}
