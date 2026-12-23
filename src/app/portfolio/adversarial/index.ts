import { type WidgetConfig, renderWidgets } from '../quantum/widgets';
import { defencesWidget } from './defences';
import { evasionWidget } from './evasion';
import { extractionWidget } from './extraction';
import { inferenceWidget } from './inference';
import { poisoningWidget } from './poisoning';
import { STRINGS, type Strings } from './strings';

const WIDGETS = {
  evasion: evasionWidget,
  poisoning: poisoningWidget,
  extraction: extractionWidget,
  inference: inferenceWidget,
  defences: defencesWidget
} satisfies Record<
  string,
  (root: HTMLElement, label: string, t: Strings) => () => void
>;

interface AdversarialConfig extends WidgetConfig {
  type: keyof typeof WIDGETS;
}

/**
 * Sustituye los bloques ```adversarial de un post por animaciones de Three.js
 * sobre ataques y defensas de modelos de IA. Cada bloque lleva un JSON con
 * `type`, `title` y `caption`. Devuelve una función que las libera.
 */
export function renderAdversarial(
  root: HTMLElement,
  lang: 'es' | 'en' = 'es'
): () => void {
  const t = STRINGS[lang];
  return renderWidgets<AdversarialConfig>(
    root,
    'adversarial',
    t.noWebgl,
    (figure, config) =>
      WIDGETS[config.type]?.(figure, config.title ?? config.type, t)
  );
}
