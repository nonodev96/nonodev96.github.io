import { type BlochConfig, blochWidget } from './bloch';
import { type CircuitConfig, circuitWidget } from './circuit';
import { type EntanglementConfig, entanglementWidget } from './entanglement';
import { type InterferenceConfig, interferenceWidget } from './interference';
import { STRINGS } from './strings';

type QuantumConfig =
  | BlochConfig
  | CircuitConfig
  | EntanglementConfig
  | InterferenceConfig;

const STYLE_ID = 'quantum-widget-css';

/** Estilos de las animaciones; se inyectan solo si el post las usa. */
const STYLES = `
.q-widget { margin: 1.75rem 0 2.25rem; padding: 1rem 1rem 0.75rem; border: 1px solid #e5e7eb; background: #fcfbf8; }
.q-widget__title { font-weight: 600; font-size: 0.95rem; margin: 0 0 0.75rem; }
.q-widget__caption { color: #4b5563; font-size: 0.9rem; margin: 0.75rem 0 0; }
.q-canvas { position: relative; width: 100%; background: #fff; border: 1px solid #f0ece3; overflow: hidden; }
.q-canvas canvas { display: block; width: 100% !important; height: 100% !important; }
.q-canvas:focus-visible { outline: 2px solid #b38b6d; outline-offset: 2px; }
.q-canvas--nowebgl::after { content: attr(data-nowebgl); position: absolute; inset: 0; display: grid; place-items: center; padding: 1rem; text-align: center; color: #6b7280; font-size: 0.9rem; }
.q-controls, .q-variants { display: flex; flex-wrap: wrap; gap: 0.4rem; margin: 0 0 0.6rem; }
.q-btn { font: inherit; font-size: 0.875rem; line-height: 1.2; padding: 0.4rem 0.75rem; border: 1px solid #111827; background: #fff; color: #111827; cursor: pointer; border-radius: 0; }
.q-btn:hover { background: #f5f1e8; }
.q-btn:focus-visible { outline: 2px solid #b38b6d; outline-offset: 2px; }
.q-btn--gate { min-width: 2.6rem; font-family: "DMMono-Regular", ui-monospace, monospace; font-weight: 600; }
.q-btn--action { background: #111827; color: #fff; }
.q-btn--action:hover { background: #374151; }
.q-btn--ghost { border-color: #d1d5db; color: #4b5563; }
.q-btn--choice[aria-checked="true"] { background: #b38b6d; border-color: #8a6446; color: #fff; }
.q-readout { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin: 0.6rem 0 0; font-family: "DMMono-Regular", ui-monospace, monospace; font-size: 0.85rem; }
.q-status { margin: 0.6rem 0 0.4rem !important; font-size: 0.9rem; color: #374151; }
.q-bars, .q-hist { display: grid; gap: 0.25rem; margin-top: 0.4rem; }
.q-bar { display: grid; grid-template-columns: 3.6rem 1fr minmax(7.5rem, auto); align-items: center; gap: 0.5rem; font-family: "DMMono-Regular", ui-monospace, monospace; font-size: 0.82rem; }
.q-bar--zero { color: #9ca3af; }
.q-bar__track { height: 0.7rem; background: #f0ece3; position: relative; }
.q-bar__fill { position: absolute; inset: 0 auto 0 0; background: #b38b6d; transition: width 300ms ease; }
.q-bar__value { text-align: right; white-space: nowrap; }
.q-history { display: flex; flex-wrap: wrap; gap: 0.25rem; min-height: 1.6rem; }
.q-chip { font-family: "DMMono-Regular", ui-monospace, monospace; font-size: 0.8rem; padding: 0.1rem 0.4rem; background: #f5f1e8; border: 1px solid #e5e7eb; }
@media (prefers-reduced-motion: reduce) { .q-bar__fill { transition: none; } }
`;

function injectStyles(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = STYLES;
  document.head.appendChild(style);
}

/**
 * Sustituye los bloques ```quantum de un post por animaciones de Three.js.
 * Cada bloque lleva un JSON con `type` (bloch, circuit, entanglement o
 * interference) y sus opciones. Devuelve una función que las libera.
 */
export function renderQuantum(
  root: HTMLElement,
  lang: 'es' | 'en' = 'es'
): () => void {
  const blocks = Array.from(
    root.querySelectorAll<HTMLElement>('code.language-quantum')
  );
  if (blocks.length === 0) return () => {};
  injectStyles();
  const t = STRINGS[lang];
  const disposers: (() => void)[] = [];

  for (const code of blocks) {
    let config: QuantumConfig;
    try {
      config = JSON.parse(code.textContent ?? '');
    } catch {
      continue; // un JSON roto se queda como bloque de código
    }

    // El bloque puede venir envuelto (botón de copiar): sustituimos el envoltorio entero.
    let block: HTMLElement = code.closest('pre') ?? code;
    while (block.parentElement && block.parentElement !== root) {
      block = block.parentElement;
    }

    const figure = document.createElement('figure');
    figure.className = 'q-widget';
    if (config.title) {
      const title = document.createElement('figcaption');
      title.className = 'q-widget__title';
      title.textContent = config.title;
      figure.appendChild(title);
    }
    block.replaceWith(figure);

    try {
      switch (config.type) {
        case 'bloch':
          disposers.push(blochWidget(figure, config, t));
          break;
        case 'circuit':
          disposers.push(circuitWidget(figure, config, t));
          break;
        case 'entanglement':
          disposers.push(entanglementWidget(figure, config, t));
          break;
        case 'interference':
          disposers.push(interferenceWidget(figure, config, t));
          break;
      }
    } catch (error) {
      console.error('[quantum]', error);
    }
    for (const canvas of figure.querySelectorAll('.q-canvas')) {
      canvas.setAttribute('data-nowebgl', t.noWebgl);
    }
    if (config.caption) {
      const caption = document.createElement('p');
      caption.className = 'q-widget__caption';
      caption.textContent = config.caption;
      figure.appendChild(caption);
    }
  }

  return () => {
    for (const dispose of disposers) dispose();
  };
}
