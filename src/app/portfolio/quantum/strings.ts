/** Textos de las animaciones cuánticas en español e inglés. */
const es = {
  blochLabel: 'Esfera de Bloch interactiva',
  circuitLabel: 'Circuito cuántico animado',
  entanglementLabel: 'Qubits entrelazados',
  interferenceLabel: 'Amplitudes e interferencia',
  applyGate: 'Aplicar la puerta',
  measure: 'Medir',
  measure100: 'Medir ×100',
  measurements: 'Mediciones',
  evolve: 'Evolución libre',
  pause: 'Pausa',
  play: 'Reproducir',
  step: 'Paso',
  reset: 'Reiniciar',
  variant: 'Elige un caso',
  basis: 'Base',
  initialState: 'Estado inicial',
  finalState: 'Estado final',
  afterStep: 'Tras el paso',
  oracle: 'Oráculo',
  diffusion: 'Difusión',
  interference: 'Interferencia',
  constructive: 'constructiva',
  partial: 'parcial',
  destructiveTotal: 'destructiva (se anula)',
  runs: 'Mediciones',
  allEqual: 'Todos los qubits coinciden',
  entangledNote:
    'Cada qubit por separado no tiene un estado definido (la nube del centro): solo existe el estado conjunto.',
  productNote: 'Es un producto: cada qubit tiene su propio estado.',
  states: {
    'phi+': 'Bell |Φ⁺⟩',
    'psi+': 'Bell |Ψ⁺⟩',
    ghz: 'GHZ (3 qubits)',
    product: 'Producto |+⟩|+⟩'
  },
  noWebgl: 'Tu navegador no puede mostrar esta animación (WebGL no disponible).'
};

export type Strings = typeof es;

const en: Strings = {
  blochLabel: 'Interactive Bloch sphere',
  circuitLabel: 'Animated quantum circuit',
  entanglementLabel: 'Entangled qubits',
  interferenceLabel: 'Amplitudes and interference',
  applyGate: 'Apply gate',
  measure: 'Measure',
  measure100: 'Measure ×100',
  measurements: 'Measurements',
  evolve: 'Free evolution',
  pause: 'Pause',
  play: 'Play',
  step: 'Step',
  reset: 'Reset',
  variant: 'Pick a case',
  basis: 'Basis',
  initialState: 'Initial state',
  finalState: 'Final state',
  afterStep: 'After step',
  oracle: 'Oracle',
  diffusion: 'Diffusion',
  interference: 'Interference',
  constructive: 'constructive',
  partial: 'partial',
  destructiveTotal: 'destructive (cancels out)',
  runs: 'Measurements',
  allEqual: 'All qubits agree',
  entangledNote:
    'Each qubit on its own has no definite state (the cloud in the middle): only the joint state exists.',
  productNote: 'It is a product: each qubit has its own state.',
  states: {
    'phi+': 'Bell |Φ⁺⟩',
    'psi+': 'Bell |Ψ⁺⟩',
    ghz: 'GHZ (3 qubits)',
    product: 'Product |+⟩|+⟩'
  },
  noWebgl: 'Your browser cannot show this animation (WebGL unavailable).'
};

export const STRINGS = { es, en };
