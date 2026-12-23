import type { PdfTask_t } from '@app/portfolio/i18n/lang';

export const PDF_GROUPS = ['organize', 'convert', 'edit', 'privacy'] as const;
export type PdfGroup_t = (typeof PDF_GROUPS)[number];

interface TaskSetup_t {
  group: PdfGroup_t;
  /** Miniaturas con casillas y botones para seleccionar, mover, girar y borrar. */
  manage?: boolean;
  /** Página en grande para trabajar sobre ella. */
  viewer?: boolean;
  /** Para empezar pide imágenes en lugar de PDF. */
  images?: boolean;
}

/** Qué enseña cada tarea del editor. Los textos están en pdf.i18n.ts. */
export const PDF_TASK_SETUP: Record<PdfTask_t, TaskSetup_t> = {
  merge: { group: 'organize', manage: true },
  split: { group: 'organize', manage: true },
  organize: { group: 'organize', manage: true },
  rotate: { group: 'organize', manage: true },
  images: { group: 'convert', manage: true, images: true },
  export: { group: 'convert' },
  text: { group: 'convert' },
  edit: { group: 'edit', viewer: true },
  forms: { group: 'edit', viewer: true },
  sign: { group: 'edit', viewer: true },
  numbers: { group: 'edit', viewer: true },
  watermark: { group: 'edit', viewer: true },
  crop: { group: 'edit', viewer: true },
  redact: { group: 'privacy', viewer: true },
  metadata: { group: 'privacy' }
};
