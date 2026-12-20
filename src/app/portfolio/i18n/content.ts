import * as en from '@app/portfolio/portfolio.data.en';
import * as es from '@app/portfolio/portfolio.data';
import type { Lang_t } from './lang';

export type Content_t = typeof es;

/**
 * Contenido del portfolio por idioma. `satisfies` obliga a que la versión en
 * inglés tenga todo lo que tiene la española.
 */
export const CONTENT = { es, en } satisfies Record<Lang_t, Content_t>;
