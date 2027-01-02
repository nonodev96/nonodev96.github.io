import type { Lang_t } from '@app/portfolio/i18n/lang';

const es = {
  trastea: {
    title: 'Trastea',
    lead: 'Juego de ritmo para guitarra: toca con el teclado, en la pantalla del móvil o con una guitarra que funcione como mando. También abre canciones de Clone Hero.'
  }
};

const en: typeof es = {
  trastea: {
    title: 'Trastea',
    lead: 'A guitar rhythm game: play with the keyboard, on your phone’s screen or with a guitar controller. It also opens Clone Hero songs.'
  }
};

export const GAMES_UI: Record<Lang_t, typeof es> = { es, en };
