import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import type { ResolveFn, Routes } from '@angular/router';
import matter from 'front-matter';
import { firstValueFrom } from 'rxjs';

import { findTalkDeck } from '@app/portfolio/slides/talks';
import { TalkPage } from './talk.page';

export interface LoadedTalk_t {
  slug: string;
  title: string;
  summary: string;
  markdown: string;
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
  return { slug: talk.slug, ...attributes, markdown: body };
};

export const TALK_ROUTES: Routes = [
  { path: '', component: TalkPage, resolve: { talk: talkResolver } }
];
