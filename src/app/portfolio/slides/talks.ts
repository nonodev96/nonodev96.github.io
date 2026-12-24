import list from '../../../assets/talks/list-talks.json';

/** Presentación propia, en src/assets/talks. */
export interface TalkDeck_t {
  slug: string;
  filename: string;
  /** Sin ella, la web en inglés enseña la versión en español. */
  filename_en?: string;
}

export const TALK_DECKS: readonly TalkDeck_t[] = list.data;

export const findTalkDeck = (slug: string | undefined) =>
  TALK_DECKS.find((talk) => talk.slug === slug);
