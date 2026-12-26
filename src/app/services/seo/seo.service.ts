import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { LANGS, translateUrl } from '@app/portfolio/i18n/lang';
import { AnalyticsService } from '@app/services/analytics/analytics.service';
import { SITE_URL, absoluteUrl, ogImagePath } from './urls';

export { ogImagePath } from './urls';

/** Largo a partir del cual los buscadores cortan el título. */
const MAX_TITLE = 65;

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
  /** Fecha del último cambio importante (YYYY-MM-DD), si lo hay. */
  updated?: string;
  tags?: string[];
  /** Página 404: los buscadores no la indexan y no tiene URL canónica. */
  notFound?: boolean;
  /** Páginas de las que cuelga esta, de fuera adentro, para las migas de pan. */
  parents?: { name: string; path: string }[];
  /**
   * El texto solo existe en español, aunque también se enseñe bajo /en. La
   * canónica es la española, para que no cuenten como páginas repetidas.
   */
  onlySpanish?: boolean;
  /** Más datos de la persona, para el CV. */
  person?: Record<string, unknown>;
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
    const url = absoluteUrl(
      seo.onlySpanish ? translateUrl(seo.path, 'es') : seo.path
    );
    const title = this.pageTitle(seo);
    const image = encodeURI(SITE_URL + (seo.image ?? ogImagePath(seo.path)));
    const type = seo.type ?? 'website';

    this.titleService.setTitle(title);
    if (seo.notFound) {
      this.document.head.querySelector('link[rel="canonical"]')?.remove();
      this.meta.updateTag({ name: 'robots', content: 'noindex' });
    } else {
      this.setLink('canonical', url);
      // Permite que los buscadores enseñen la imagen de vista previa en grande.
      this.meta.updateTag({
        name: 'robots',
        content: 'index, follow, max-image-preview:large'
      });
    }
    // Sin traducción no hay versiones de la página que relacionar.
    this.i18n.updateAlternates(
      seo.notFound || seo.onlySpanish ? null : seo.path
    );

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
    this.meta.removeTag('property="article:modified_time"');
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
      if (seo.updated) {
        this.meta.addTag({
          property: 'article:modified_time',
          content: seo.updated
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

    this.setJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        seo.jsonLd ?? this.defaultJsonLd(seo, url),
        ...(seo.parents?.length ? [this.breadcrumbs(seo, url)] : []),
        // Google toma el nombre del sitio de la portada del dominio.
        ...(seo.home && lang === 'es' ? [this.website()] : [])
      ]
    });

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
    const url = absoluteUrl(
      seo.onlySpanish ? translateUrl(seo.path, 'es') : seo.path
    );
    return {
      '@type': 'BlogPosting',
      headline: seo.title,
      description: seo.description,
      url,
      mainEntityOfPage: url,
      image: encodeURI(SITE_URL + (seo.image ?? ogImagePath(seo.path))),
      datePublished: seo.published,
      dateModified: seo.updated ?? seo.published,
      inLanguage: seo.onlySpanish ? 'es' : this.i18n.lang(),
      keywords: seo.tags?.join(', '),
      author: this.person()
    };
  }

  /** Datos estructurados para una herramienta, que es una aplicación web gratuita. */
  applicationJsonLd(seo: Seo_t, category: string): Record<string, unknown> {
    return {
      '@type': 'WebApplication',
      name: seo.title,
      description: seo.description,
      url: absoluteUrl(seo.path),
      image: encodeURI(SITE_URL + (seo.image ?? ogImagePath(seo.path))),
      inLanguage: this.i18n.lang(),
      applicationCategory: category,
      operatingSystem: 'Any',
      browserRequirements: 'Requires JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
      author: this.person()
    };
  }

  private defaultJsonLd(seo: Seo_t, url: string): Record<string, unknown> {
    if (seo.home || seo.type === 'profile') {
      return {
        '@type': 'ProfilePage',
        url,
        mainEntity: { ...this.person(), ...seo.person }
      };
    }
    return {
      '@type': 'WebPage',
      name: seo.title,
      description: seo.description,
      url,
      inLanguage: seo.onlySpanish ? 'es' : this.i18n.lang(),
      author: this.person()
    };
  }

  /**
   * El título de la pestaña y de los buscadores. Un artículo de título largo va
   * sin el nombre: Google lo cortaría.
   */
  private pageTitle(seo: Seo_t): string {
    const full = `${seo.title} | ${this.profile.name}`;
    const long = seo.type === 'article' && full.length > MAX_TITLE;
    return seo.home || long ? seo.title : full;
  }

  private breadcrumbs(seo: Seo_t, url: string): Record<string, unknown> {
    const items = [
      ...(seo.parents ?? []).map(({ name, path }) => ({
        name,
        item: absoluteUrl(path)
      })),
      { name: seo.title, item: url }
    ];
    return {
      '@type': 'BreadcrumbList',
      itemListElement: items.map((item, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        ...item
      }))
    };
  }

  private website(): Record<string, unknown> {
    const { name, handle } = this.profile;
    return {
      '@type': 'WebSite',
      name,
      alternateName: handle,
      url: `${SITE_URL}/`,
      inLanguage: LANGS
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
    script.textContent = trustedJson(
      JSON.stringify(data).replace(/</g, '\\u003c')
    );
  }
}

interface TrustedTypes_t {
  createPolicy(
    name: string,
    rules: object
  ): { createScript(text: string): string };
}

let jsonPolicy: ReturnType<TrustedTypes_t['createPolicy']> | undefined;

/** Trusted Types no deja poner texto en un <script>, aunque solo lleve datos. */
function trustedJson(json: string): string {
  const { trustedTypes } = globalThis as { trustedTypes?: TrustedTypes_t };
  jsonPolicy ??= trustedTypes?.createPolicy('nn-json-ld', {
    // Falla si no es JSON: por aquí no puede pasar código.
    createScript: (text: string) => {
      JSON.parse(text);
      return text;
    }
  });
  return jsonPolicy?.createScript(json) ?? json;
}
