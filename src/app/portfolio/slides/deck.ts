import { loadPrism } from '@shared/prism/load-prism';
import type { RevealApi, RevealConfig, RevealPlugin } from 'reveal.js';
import { codeSteps } from './code-steps';
import { speakerView } from './speaker-view';

export interface DeckOptions {
  /** Diapositivas en Markdown, separadas por `---` (y por `--` en vertical). */
  markdown: string;
  /**
   * Incrustada en otra página: solo atiende al teclado cuando tiene el foco y
   * no cambia la dirección. Sin esto, ocupa la página y la URL recuerda la
   * diapositiva.
   */
  embedded?: boolean;
}

export interface Deck {
  readonly api: RevealApi;
  dispose(): void;
}

/** Tamaño de diseño de una diapositiva; Reveal.js lo escala al hueco que haya. */
const LANDSCAPE = { width: 1280, height: 720 };
/** Ancho en un móvil en vertical, donde una diapositiva apaisada sería ilegible. */
const PORTRAIT_WIDTH = 640;

const isPrint = () => /print-pdf/i.test(location.search);
const reduceMotion = () =>
  matchMedia('(prefers-reduced-motion: reduce)').matches;

/** El fondo de un cambio de bloque (`divider`) llena la pantalla, no solo la diapositiva. */
const dividers: RevealPlugin = {
  id: 'dividers',
  init(deck: RevealApi) {
    for (const slide of deck.getSlidesElement()?.querySelectorAll('.divider') ??
      []) {
      slide.setAttribute('data-background-color', 'var(--deck-paper)');
    }
  }
};

/**
 * Monta una presentación de Reveal.js dentro de `viewport` y devuelve cómo
 * liberarla. Los colores salen del tema (src/scss/reveal-theme.scss).
 */
export async function createDeck(
  viewport: HTMLElement,
  options: DeckOptions
): Promise<Deck> {
  const [{ default: Reveal }, { default: Markdown }, { default: Notes }] =
    await Promise.all([
      import('reveal.js'),
      import('reveal.js/plugin/markdown'),
      import('reveal.js/plugin/notes'),
      loadPrism()
    ]);

  const root = document.createElement('div');
  root.className = 'reveal';
  const slides = document.createElement('div');
  slides.className = 'slides';
  const source = document.createElement('section');
  source.setAttribute('data-markdown', '');
  source.setAttribute('data-separator', '^\\r?\\n---\\r?\\n$');
  source.setAttribute('data-separator-vertical', '^\\r?\\n--\\r?\\n$');
  source.setAttribute('data-separator-notes', '^(?:Notas?|Notes?):');
  // Un <textarea> y no el <script type="text/template"> habitual: Trusted Types
  // vigila el texto que se pone en los <script>.
  const template = document.createElement('textarea');
  template.setAttribute('data-template', '');
  template.textContent = options.markdown;
  source.appendChild(template);
  slides.appendChild(source);
  root.appendChild(slides);
  viewport.replaceChildren(root);

  const size = (): Pick<RevealConfig, 'width' | 'height'> => {
    const { clientWidth: w, clientHeight: h } = viewport;
    const portrait = !isPrint() && w < 600 && h > w;
    root.classList.toggle('is-portrait', portrait);
    if (!portrait) return LANDSCAPE;
    // El alto que llena la pantalla con ese ancho.
    return {
      width: PORTRAIT_WIDTH,
      height: Math.round((PORTRAIT_WIDTH * h) / w)
    };
  };

  const api = new Reveal(root, {
    ...size(),
    // Siempre dentro de su contenedor: así no toca los estilos de <body>.
    embedded: true,
    keyboardCondition: options.embedded ? 'focused' : null,
    margin: 0.06,
    center: false,
    controlsTutorial: false,
    slideNumber: 'c/t',
    transition: reduceMotion() ? 'none' : 'fade',
    transitionSpeed: 'fast',
    autoAnimate: !reduceMotion(),
    // La URL la lleva syncHash(): Reveal.js escribe `#/2` a secas y, con el
    // <base href="/"> de Angular, eso manda a la portada.
    hash: false,
    respondToHashChanges: !options.embedded,
    // Sin la vista de scroll automática en móvil: ya hay un formato vertical.
    scrollActivationWidth: 0,
    pdfSeparateFragments: false,
    plugins: [Markdown, dividers, codeSteps, Notes]
  });
  await api.initialize();
  speakerView(api);

  const events = new AbortController();
  // Enlaces entre diapositivas (#/2): los resuelve la presentación, por lo mismo.
  root.addEventListener(
    'click',
    (event) => {
      const link = (event.target as Element).closest('a[href^="#/"]');
      if (!link) return;
      event.preventDefault();
      const [h, v] = (link.getAttribute('href') ?? '').slice(2).split('/');
      api.slide(Number(h) || 0, Number(v) || 0);
    },
    { signal: events.signal }
  );
  if (!options.embedded) api.on('slidechanged', () => syncHash(api));

  const observer = new ResizeObserver(() => {
    const next = size();
    const { width, height } = api.getConfig();
    if (width !== next.width || height !== next.height) api.configure(next);
    else api.layout();
  });
  if (!isPrint()) observer.observe(viewport);

  return {
    api,
    dispose() {
      events.abort();
      observer.disconnect();
      api.destroy();
      viewport.replaceChildren();
    }
  };
}

function syncHash(api: RevealApi): void {
  const { h, v } = api.getIndices();
  const hash = h || v ? `#/${h}${v ? `/${v}` : ''}` : '';
  history.replaceState(
    history.state,
    '',
    location.pathname + location.search + hash
  );
}
