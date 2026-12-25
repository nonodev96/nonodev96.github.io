import { type BlochConfig, blochWidget } from './bloch';
import { type CircuitConfig, circuitWidget } from './circuit';
import { type EntanglementConfig, entanglementWidget } from './entanglement';
import { type InterferenceConfig, interferenceWidget } from './interference';
import type { STRINGS } from './strings';
import type { MountWidget } from './widgets';

export type QuantumConfig =
  | BlochConfig
  | CircuitConfig
  | EntanglementConfig
  | InterferenceConfig;

/** Monta la animación que pide cada bloque. Va aparte porque arrastra Three.js. */
export const mountQuantum =
  (t: (typeof STRINGS)['es']): MountWidget<QuantumConfig> =>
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
  };
