import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { PROFILE } from '@app/portfolio/portfolio.data';

/** Dominio público de la web. Las URL canónicas y de Open Graph son absolutas. */
export const SITE_URL = 'https://nonodev96.github.io';
export const SITE_NAME = `${PROFILE.name} (${PROFILE.handle})`;

export interface Seo_t {
  /** Título de la página, sin el nombre del sitio. */
  title: string;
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
  /** Datos estructurados schema.org que sustituyen a los de por defecto. */
  jsonLd?: Record<string, unknown>;
}

/**
 * URL absoluta de una ruta. Las páginas pre-renderizadas son carpetas con su
 * index.html, y GitHub Pages las sirve con barra final, así que la URL
 * canónica la lleva para no apuntar a una redirección.
 */
export function absoluteUrl(path: string): string {
  const clean = path.replace(/\/+$/, '');
  return encodeURI(`${SITE_URL}${clean}/`);
}

/** Imagen de vista previa que `scripts/postbuild.mjs` genera para cada ruta. */
export function ogImagePath(path: string): string {
  const clean = path.replace(/^\/+|\/+$/g, '');
  return `/og/${clean || 'home'}.png`;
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

  set(seo: Seo_t): void {
    const url = seo.path === '/' ? `${SITE_URL}/` : absoluteUrl(seo.path);
    const title =
      seo.path === '/' ? seo.title : `${seo.title} | ${PROFILE.name}`;
    const image = encodeURI(SITE_URL + (seo.image ?? ogImagePath(seo.path)));
    const type = seo.type ?? 'website';

    this.titleService.setTitle(title);
    this.setLink('canonical', url);

    const tags: [string, string, string][] = [
      ['name', 'description', seo.description],
      ['name', 'author', PROFILE.name],
      ['property', 'og:site_name', SITE_NAME],
      ['property', 'og:locale', 'es_ES'],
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
      this.meta.addTag({ property: 'article:author', content: PROFILE.name });
      this.meta.addTags(
        (seo.tags ?? []).map((tag) => ({
          property: 'article:tag',
          content: tag
        }))
      );
    }

    this.setJsonLd(seo.jsonLd ?? this.defaultJsonLd(seo, url));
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
      inLanguage: 'es',
      keywords: seo.tags?.join(', '),
      author: this.person()
    };
  }

  private defaultJsonLd(seo: Seo_t, url: string): Record<string, unknown> {
    if (seo.path === '/' || seo.type === 'profile') {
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
      inLanguage: 'es',
      author: this.person()
    };
  }

  private person(): Record<string, unknown> {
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
