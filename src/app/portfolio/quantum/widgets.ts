/** Lo que tienen en común los bloques de un post que se convierten en animaciones. */

const STYLE_ID = 'quantum-widget-css';

/** Estilos de las animaciones; se inyectan solo si el post las usa. */
const STYLES = `
.q-widget { margin: 1.75rem 0 2.25rem; padding: 1rem 1rem 0.75rem; border: 1px solid #e5e7eb; background: #fcfbf8; }
.q-widget__title { font-weight: 600; font-size: 0.95rem; margin: 0 0 0.75rem; }
/* Hueco de la animación hasta que se monta, para que la página no salte. */
.q-widget__stage { min-height: 24rem; }
.q-widget__stage.is-ready { min-height: 0; }
.q-widget__caption { color: #4b5563; font-size: 0.9rem; margin: 0.75rem 0 0; }
.q-canvas { position: relative; width: 100%; background: #fff; border: 1px solid #f0ece3; overflow: hidden; }
.q-canvas canvas { display: block; width: 100% !important; height: 100% !important; }
.q-canvas:focus-visible { outline: 2px solid #b38b6d; outline-offset: 2px; }
.q-canvas--nowebgl::after { content: attr(data-nowebgl); position: absolute; inset: 0; display: grid; place-items: center; padding: 1rem; text-align: center; color: #6b7280; font-size: 0.9rem; }
.q-tag { position: absolute; left: 0; top: 0; padding: 0.1rem 0.45rem; margin-top: -0.9rem; background: rgb(255 255 255 / 0.92); border: 1px solid #111827; color: #111827; font-size: 0.75rem; line-height: 1.35; white-space: nowrap; pointer-events: none; will-change: transform; }
.q-tag::after { content: ""; position: absolute; left: 50%; top: 100%; height: 0.8rem; border-left: 1px solid #111827; }
.q-tag--probe { border-color: transparent; background: #111827; color: #fff; }
.q-canvas--flat .q-tag { display: none; }
.q-controls, .q-variants { display: flex; gap: 0.4rem; margin: 0 0 0.6rem; }
/* Los botones van siempre en una línea; si no caben, se desplazan de lado. */
.q-controls, .q-variants, .q-toolbar { overflow-x: auto; scrollbar-width: none; overscroll-behavior-x: contain; padding: 3px; margin-inline: -3px; }
.q-controls::-webkit-scrollbar, .q-variants::-webkit-scrollbar, .q-toolbar::-webkit-scrollbar { display: none; }
.q-controls > *, .q-variants > *, .q-toolbar > * { flex: none; }
.q-overflow { --before: 0rem; --after: 0rem; mask-image: linear-gradient(to right, transparent, #000 var(--before), #000 calc(100% - var(--after)), transparent); }
.q-overflow--before { --before: 2rem; }
.q-overflow--after { --after: 2rem; }
.q-toolbar { display: flex; align-items: stretch; gap: 0.4rem; margin-bottom: 0.6rem; }
.q-toolbar .q-variants { overflow: visible; gap: 0; margin: 0; padding: 0; }
.q-toolbar .q-variants .q-btn + .q-btn { margin-left: -1px; }
.q-toolbar .q-btn { padding-inline: 0.6rem; min-height: 2.4rem; font-size: 0.8125rem; white-space: nowrap; }
.q-btn--icon { display: inline-grid; place-items: center; width: 2.4rem; }
.q-toolbar .q-btn--icon { padding: 0; }
.q-btn--icon svg { width: 1rem; height: 1rem; fill: none; stroke: currentColor; stroke-width: 1.75; }
.q-btn { font: inherit; font-size: 0.875rem; line-height: 1.2; padding: 0.4rem 0.75rem; border: 1px solid #111827; background: #fff; color: #111827; cursor: pointer; border-radius: 0; }
.q-btn:hover { background: #f5f1e8; }
.q-btn:focus-visible { outline: 2px solid #b38b6d; outline-offset: 2px; }
.q-btn--gate { min-width: 2.6rem; font-family: "DMMono-Regular", ui-monospace, monospace; font-weight: 600; }
.q-btn--action { background: #111827; color: #fff; }
.q-btn--action:hover { background: #374151; }
.q-btn--ghost { border-color: #d1d5db; color: #4b5563; }
.q-btn--choice[aria-checked="true"] { background: #8a6446; border-color: #8a6446; color: #fff; position: relative; }
.q-readout { display: flex; flex-wrap: wrap; gap: 0.25rem 1.25rem; margin: 0.6rem 0 0; font-family: "DMMono-Regular", ui-monospace, monospace; font-size: 0.85rem; }
.q-status { margin: 0.6rem 0 0.4rem !important; font-size: 0.9rem; color: #374151; }
.q-bars, .q-hist { display: grid; gap: 0.25rem; margin-top: 0.4rem; }
.q-bar { display: grid; grid-template-columns: 3.6rem 1fr minmax(7.5rem, auto); align-items: center; gap: 0.5rem; font-family: "DMMono-Regular", ui-monospace, monospace; font-size: 0.82rem; }
.q-bar--zero { color: #6b7280; }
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
 * Difumina el borde por el que siguen los botones de una fila que no cabe
 * entera, para que se vea que hay más.
 */
function watchOverflow(figure: HTMLElement): () => void {
  const rows = Array.from(
    figure.querySelectorAll<HTMLElement>('.q-controls, .q-variants, .q-toolbar')
  );
  const update = () => {
    for (const row of rows) {
      const rest = row.scrollWidth - row.clientWidth;
      const overflows = rest > 4 && getComputedStyle(row).overflowX === 'auto';
      // Se difumina el lado hacia el que quedan botones por ver.
      row.classList.toggle('q-overflow', overflows);
      row.classList.toggle('q-overflow--before', row.scrollLeft > 4);
      row.classList.toggle('q-overflow--after', row.scrollLeft < rest - 4);
    }
  };
  const observer = new ResizeObserver(update);
  for (const row of rows) {
    observer.observe(row);
    row.addEventListener('scroll', update, { passive: true });
  }
  update();
  return () => observer.disconnect();
}

/** Opciones que admite cualquier animación. */
export interface WidgetConfig {
  title?: string;
  caption?: string;
}

/** Crea una animación dentro de su figura y devuelve cómo liberarla. */
export type MountWidget<T extends WidgetConfig> = (
  figure: HTMLElement,
  config: T
) => (() => void) | undefined;

/**
 * Sustituye los bloques ```<language> de un post por animaciones de Three.js.
 * Cada bloque lleva un JSON con sus opciones. Devuelve una función que las
 * libera todas.
 *
 * El título y el pie se ponen ya; la animación, cuando está a punto de entrar
 * en pantalla. `load` trae el código (Three.js, unos 600 kB) y solo se llama
 * para la primera: montarlas todas al abrir la página bloquea un móvil.
 */
export function renderWidgets<T extends WidgetConfig>(
  root: HTMLElement,
  language: string,
  noWebgl: string,
  load: () => Promise<MountWidget<T>>
): () => void {
  const blocks = Array.from(
    root.querySelectorAll<HTMLElement>(`code.language-${language}`)
  );
  if (blocks.length === 0) return () => {};
  injectStyles();
  const disposers: (() => void)[] = [];
  const pending = new Map<Element, { stage: HTMLElement; config: T }>();
  let disposed = false;

  const prepare = (code: HTMLElement) => {
    let config: T;
    try {
      config = JSON.parse(code.textContent ?? '');
    } catch {
      return; // un JSON roto se queda como bloque de código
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
    const stage = document.createElement('div');
    stage.className = 'q-widget__stage';
    figure.appendChild(stage);
    if (config.caption) {
      const caption = document.createElement('p');
      caption.className = 'q-widget__caption';
      caption.textContent = config.caption;
      figure.appendChild(caption);
    }
    block.replaceWith(figure);
    pending.set(figure, { stage, config });
  };

  const mount = async (figure: Element) => {
    const widget = pending.get(figure);
    if (!widget) return;
    pending.delete(figure);
    const { stage, config } = widget;
    const create = await load();
    // Una por tarea: si entran dos a la vez, el navegador responde entre medias.
    await new Promise((resolve) => setTimeout(resolve));
    if (disposed) return;
    const dispose = create(stage, config);
    stage.classList.add('is-ready');
    if (dispose) disposers.push(dispose);
    disposers.push(watchOverflow(stage));
    for (const canvas of stage.querySelectorAll('.q-canvas')) {
      canvas.setAttribute('data-nowebgl', noWebgl);
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        mount(target).catch((error) => console.error(`[${language}]`, error));
      }
    },
    { rootMargin: '600px 0px' }
  );

  for (const code of blocks) prepare(code);
  for (const figure of pending.keys()) observer.observe(figure);

  return () => {
    disposed = true;
    observer.disconnect();
    for (const dispose of disposers) dispose();
  };
}
