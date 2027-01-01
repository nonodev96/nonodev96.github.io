import type {
  CodeTask_t,
  GameTask_t,
  ImageTask_t,
  Lang_t,
  PdfTask_t,
  ToolKey_t,
  VideoTask_t
} from '@app/portfolio/i18n/lang';

/** Una herramienta o una tarea de los editores. */
export type GuideKey_t =
  | ToolKey_t
  | `pdf-${PdfTask_t}`
  | `image-${ImageTask_t}`
  | `video-${VideoTask_t}`
  | `code-${CodeTask_t}`
  | `game-${GameTask_t}`;

export interface Guide_t {
  /** Pasos para usarla. */
  steps: string[];
  /** Dudas habituales: pregunta y respuesta. */
  faq: [question: string, answer: string][];
}

export type Guides_t = Record<GuideKey_t, Guide_t>;

export const GUIDE_TITLES: Record<Lang_t, { steps: string; faq: string }> = {
  es: { steps: 'Cómo se usa', faq: 'Preguntas frecuentes' },
  en: { steps: 'How to use it', faq: 'Frequently asked questions' }
};
