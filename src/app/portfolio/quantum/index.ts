import { type BlochConfig, blochWidget } from './bloch';
import { type CircuitConfig, circuitWidget } from './circuit';
import { type EntanglementConfig, entanglementWidget } from './entanglement';
import { type InterferenceConfig, interferenceWidget } from './interference';
import { STRINGS } from './strings';
import { renderWidgets } from './widgets';

type QuantumConfig =
  | BlochConfig
  | CircuitConfig
  | EntanglementConfig
  | InterferenceConfig;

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
  return renderWidgets<QuantumConfig>(
    root,
    'quantum',
    t.noWebgl,
    (figure, config) => {
      switch (config.type) {
        case 'bloch':
          return blochWidget(figure, config, t);
        case 'circuit':
          return circuitWidget(figure, config, t);
        case 'entanglement':
          return entanglementWidget(figure, config, t);
        case 'interference':
          return interferenceWidget(figure, config, t);
        default:
          return undefined;
      }
    }
  );
}
