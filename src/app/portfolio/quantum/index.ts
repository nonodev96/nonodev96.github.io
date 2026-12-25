import type { QuantumConfig } from './mount';
import { STRINGS } from './strings';
import { renderWidgets } from './widgets';

/**
 * Sustituye los bloques ```quantum de un post por animaciones de Three.js.
 * Cada bloque lleva un JSON con `type` (bloch, circuit, entanglement o
 * interference) y sus opciones. Devuelve una función que las libera.
 */
export function renderQuantum(
  root: HTMLElement,
  lang: 'es' | 'en' = 'es'
): () => void {
  const t = STRINGS[lang];
  return renderWidgets<QuantumConfig>(root, 'quantum', t.noWebgl, () =>
    import('./mount').then((m) => m.mountQuantum(t))
  );
}
