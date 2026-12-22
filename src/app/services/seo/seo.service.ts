import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { AnalyticsService } from '@app/services/analytics/analytics.service';
import { SITE_URL, absoluteUrl, ogImagePath } from './urls';

export { SITE_URL, absoluteUrl, ogImagePath } from './urls';

const LOCALES = { es: 'es_ES', en: 'en_GB' } as const;

export interface Seo_t {
  /** Título de la página, sin el nombre del sitio. */
  title: string;
  /** La portada usa `title` tal cual, sin añadirle el nombre. */
  home?: boolean;
  /** Resumen de 120 a 160 caracteres para buscadores y tarjetas. */
  description: string;
  /** Ruta de la página, como `/blog/mi-post`. */
  path: string;
  type?: 'website' | 'article' | 'profile';
  /** Ruta de la imagen de vista previa. Por defecto, la que genera el build para `path`. */
  image?: string;
  imageAlt?: string;
  /** Fecha de publicación (YYYY-MM-DD), para artículos. */
  published?: string;
  tags?: string[];
  /** Página 404: los buscadores no la indexan y no tiene URL canónica. */
  notFound?: boolean;
  /** Datos estructurados schema.org que sustituyen a los de por defecto. */
  jsonLd?: Record<string, unknown>;
}

/**
 * Título, descripción, URL canónica, Open Graph, tarjeta de X y datos
 * estructurados de cada página. Se ejecuta también al pre-renderizar, así que
 * todo queda en el HTML que leen buscadores y redes sociales.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly meta = inject(Meta);
  private readonly titleService = inject(Title);
  private readonly document = inject(DOCUMENT);
  private readonly i18n = inject(I18nService);
  private readonly analytics = inject(AnalyticsService);

  private get profile() {
    return this.i18n.data().PROFILE;
  }

  set(seo: Seo_t): void {
    const PROFILE = this.profile;
    const lang = this.i18n.lang();
    const url = absoluteUrl(seo.path);
    const title = seo.home ? seo.title : `${seo.title} | ${PROFILE.name}`;
    const image = encodeURI(SITE_URL + (seo.image ?? ogImagePath(seo.path)));
    const type = seo.type ?? 'website';

    this.titleService.setTitle(title);
    if (seo.notFound) {
      this.document.head.querySelector('link[rel="canonical"]')?.remove();
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
    } else {
      this.setLink('canonical', url);
      this.meta.removeTag('name="robots"');
    }

    const tags: [string, string, string][] = [
      ['name', 'description', seo.description],
      ['name', 'author', PROFILE.name],
      ['property', 'og:site_name', `${PROFILE.name} (${PROFILE.handle})`],
      ['property', 'og:locale', LOCALES[lang]],
      ['property', 'og:locale:alternate', LOCALES[lang === 'es' ? 'en' : 'es']],
      ['property', 'og:type', type],
      ['property', 'og:title', seo.title],
      ['property', 'og:description', seo.description],
      ['property', 'og:url', url],
      ['property', 'og:image', image],
      ['property', 'og:image:width', '1200'],
      ['property', 'og:image:height', '630'],
      ['property', 'og:image:alt', seo.imageAlt ?? seo.title],
      ['name', 'twitter:card', 'summary_large_image'],
      ['name', 'twitter:title', seo.title],
      ['name', 'twitter:description', seo.description],
      ['name', 'twitter:image', image],
      ['name', 'twitter:image:alt', seo.imageAlt ?? seo.title]
    ];
    for (const [attr, key, content] of tags) {
      this.meta.updateTag({ [attr]: key, content }, `${attr}="${key}"`);
    }

    // Etiquetas de artículo: se quitan al salir de un post.
    this.meta.removeTag('property="article:published_time"');
    this.meta.removeTag('property="article:author"');
    for (const el of this.meta.getTags('property="article:tag"')) {
      this.meta.removeTagElement(el);
    }
    if (type === 'article') {
      if (seo.published) {
        this.meta.addTag({
          property: 'article:published_time',
          content: seo.published
        });
      }
      this.meta.addTag({
        property: 'article:author',
        content: PROFILE.name
      });
      this.meta.addTags(
        (seo.tags ?? []).map((tag) => ({
          property: 'article:tag',
          content: tag
        }))
      );
    }

    this.setJsonLd(seo.jsonLd ?? this.defaultJsonLd(seo, url));

    // La visita a la página se envía cuando ya tiene su título real.
    this.analytics.setPage({
      path: seo.path,
      title,
      type,
      published: seo.published,
      tags: seo.tags,
      notFound: seo.notFound
    });
  }

  /** Datos estructurados para un artículo del blog. */
  articleJsonLd(seo: Seo_t): Record<string, unknown> {
    const url = absoluteUrl(seo.path);
    return {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: seo.title,
      description: seo.description,
      url,
      mainEntityOfPage: url,
      image: encodeURI(SITE_URL + (seo.image ?? ogImagePath(seo.path))),
      datePublished: seo.published,
      inLanguage: this.i18n.lang(),
      keywords: seo.tags?.join(', '),
      author: this.person()
    };
  }

  private defaultJsonLd(seo: Seo_t, url: string): Record<string, unknown> {
    if (seo.home || seo.type === 'profile') {
      return {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url,
        mainEntity: this.person()
      };
    }
    return {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: seo.title,
      description: seo.description,
      url,
      inLanguage: this.i18n.lang(),
      author: this.person()
    };
  }

  private person(): Record<string, unknown> {
    const PROFILE = this.profile;
    return {
      '@type': 'Person',
      name: PROFILE.name,
      alternateName: PROFILE.handle,
      jobTitle: PROFILE.title,
      url: `${SITE_URL}/`,
      image: `${SITE_URL}/assets/avatar.png`,
      sameAs: PROFILE.links
        .map((link) => link.url)
        .filter((u) => u.startsWith('http'))
    };
  }

  private setLink(rel: string, href: string): void {
    const head = this.document.head;
    let link = head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', rel);
      head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private setJsonLd(data: Record<string, unknown>): void {
    const head = this.document.head;
    let script = head.querySelector<HTMLScriptElement>(
      'script[type="application/ld+json"]#seo-jsonld'
    );
    if (!script) {
      script = this.document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      script.id = 'seo-jsonld';
      head.appendChild(script);
    }
    // `<` escapado para que un texto no pueda cerrar la etiqueta <script>.
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  }
}
