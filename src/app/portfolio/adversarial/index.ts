import { renderWidgets } from '../quantum/widgets';
import type { AdversarialConfig } from './mount';
import { STRINGS } from './strings';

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
  return renderWidgets<AdversarialConfig>(root, 'adversarial', t.noWebgl, () =>
    import('./mount').then((m) => m.mountAdversarial(t))
  );
}
