import type { Mermaid } from 'mermaid';

/** Emojis escritos como :nombre:, que convierte JoyPixels. */
const EMOJI_RE = /(^|\s):[a-z0-9_+-]+:(?=\s|$|[.,;!?)])/m;

const globals = globalThis as Record<string, unknown>;

/** La entrada usa emojis y su librería ya está cargada. */
export const emojiReady = (content: string): boolean =>
  EMOJI_RE.test(content) && 'joypixels' in globals;

/**
 * JoyPixels solo se descarga si el post tiene emojis. En el servidor no hace
 * falta: se pintan en el navegador. Devuelve null si no hay nada que cargar.
 */
export function loadEmoji(content: string): Promise<unknown> | null {
  if (!EMOJI_RE.test(content) || 'joypixels' in globals) return null;
  return import('emoji-toolkit').then(
    (mod) => {
      globals['joypixels'] = mod.default ?? mod;
    },
    () => {} // sin la librería, el post se lee igual
  );
}

let mermaid: Promise<Mermaid> | undefined;

/** mermaid pesa unos 3 MB: se descarga una vez, con el primer diagrama. */
const loadMermaid = (): Promise<Mermaid> =>
  (mermaid ??= import('mermaid').then(({ default: api }) => {
    api.initialize({ startOnLoad: false });
    return api;
  }));

/**
 * Dibuja los bloques ```mermaid cuando están a punto de entrar en pantalla.
 * Hasta entonces, y si no hay conexión, se ve su código. Devuelve una función
 * que deja de observarlos.
 */
export function renderDiagrams(root: HTMLElement): () => void {
  const draw = async (code: HTMLElement) => {
    const api = await loadMermaid();
    if (!code.isConnected) return;
    // El bloque viene envuelto con su botón de copiar: se cambia entero.
    let block: HTMLElement = code;
    while (block.parentElement && block.parentElement !== root) {
      block = block.parentElement;
    }
    const diagram = document.createElement('div');
    diagram.className = 'mermaid';
    diagram.textContent = code.textContent;
    block.replaceWith(diagram);
    await api.run({ nodes: [diagram] });
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        draw(target as HTMLElement).catch((error) => {
          console.error('[mermaid]', error);
        });
      }
    },
    { rootMargin: '600px 0px' }
  );
  for (const code of root.querySelectorAll('code.language-mermaid')) {
    observer.observe(code);
  }
  return () => observer.disconnect();
}
