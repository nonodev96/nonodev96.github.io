import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { ResolveFn, Routes } from '@angular/router';
import matter from 'front-matter';
import { firstValueFrom } from 'rxjs';

import type { Lang_t } from '@app/portfolio/i18n/lang';
import { findTalkDeck } from '@app/portfolio/slides/talks';
import { TalkPage } from './talk.page';

export interface LoadedTalk_t {
  slug: string;
  title: string;
  summary: string;
  markdown: string;
  /** El texto de las diapositivas, para el HTML pre-renderizado. */
  outline: string;
  /** Idioma en que está escrita. */
  lang: Lang_t;
  /** Tiene versión en inglés. */
  translated: boolean;
}

/**
 * Las diapositivas seguidas, sin separadores, marcas de Reveal.js ni notas. La
 * portada no va: el título y el resumen ya los pone la página.
 */
function outline(markdown: string): string {
  return markdown
    .split(/^---?$/m)
    .slice(1)
    .map((slide) =>
      slide
        .replace(/^(?:Notas?|Notes?):[\s\S]*/m, '')
        .replace(/<!--[\s\S]*?-->/g, '')
        // ```yaml [1-3|5]: las líneas que se destacan por pasos.
        .replace(/^(```\w*) *\[[^\]]*\]/gm, '$1')
        .trim()
    )
    .filter(Boolean)
    .join('\n\n');
}

const talkResolver: ResolveFn<LoadedTalk_t> = async (route) => {
  // La ruta solo coincide si la charla existe (ver app.routes.ts).
  const talk = findTalkDeck(route.paramMap.get('slug') ?? '')!;
  const english = route.data['lang'] === 'en' && talk.filename_en;
  const text = await firstValueFrom(
    inject(HttpClient).get(`/assets/talks/${english || talk.filename}`, {
      responseType: 'text'
    })
  );
  const { attributes, body } = matter<{ title: string; summary: string }>(text);
  return {
    slug: talk.slug,
    ...attributes,
    markdown: body,
    outline: outline(body),
    lang: english ? 'en' : 'es',
    translated: !!talk.filename_en
  };
};

export const TALK_ROUTES: Routes = [
  { path: '', component: TalkPage, resolve: { talk: talkResolver } }
];
