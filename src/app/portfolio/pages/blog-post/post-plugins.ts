/** Bloques ```mermaid. */
const MERMAID_RE = /^\s*(```|~~~)\s*mermaid\b/m;
/** Emojis escritos como :nombre:, que convierte JoyPixels. */
const EMOJI_RE = /(^|\s):[a-z0-9_+-]+:(?=\s|$|[.,;!?)])/m;

const globals = globalThis as Record<string, unknown>;

/** Qué plugins usa una entrada y tienen ya su librería cargada. */
export function readyPlugins(content: string): {
  mermaid: boolean;
  emoji: boolean;
} {
  return {
    mermaid: MERMAID_RE.test(content) && 'mermaid' in globals,
    emoji: EMOJI_RE.test(content) && 'joypixels' in globals
  };
}

/**
 * mermaid (unos 3 MB) y JoyPixels solo se descargan si el post los usa.
 * En el servidor no hacen falta: los diagramas y emojis se pintan en el navegador.
 * Devuelve null si no usa ninguno o ya están cargados.
 */
export function loadPlugins(content: string): Promise<unknown> | null {
  const jobs: Promise<void>[] = [];
  if (MERMAID_RE.test(content) && !('mermaid' in globals)) {
    jobs.push(
      import('mermaid').then(({ default: mermaid }) => {
        globals['mermaid'] = mermaid;
      })
    );
  }
  if (EMOJI_RE.test(content) && !('joypixels' in globals)) {
    jobs.push(
      import('emoji-toolkit').then((mod) => {
        globals['joypixels'] = mod.default ?? mod;
      })
    );
  }
  return jobs.length ? Promise.allSettled(jobs) : null;
}
