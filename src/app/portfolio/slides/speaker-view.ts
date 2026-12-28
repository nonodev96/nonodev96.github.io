import type { RevealApi } from 'reveal.js';

/** Las reglas de Trusted Types que define el script en línea de src/index.html. */
interface TrustedWindow_t extends Window {
  nnTrustedTypes?: object;
  trustedTypes?: {
    createPolicy(
      name: string,
      rules: object
    ): { createHTML(html: string): string };
  };
}

interface NotesPlugin_t {
  open(): void;
}

/**
 * La vista del orador (tecla S) se escribe en una ventana en blanco, que hereda
 * la CSP de la web pero no sus reglas de Trusted Types: hay que ponérselas antes
 * de que el plugin la escriba. El script que lleva dentro lo permite su hash
 * (scripts/csp.mjs).
 */
export function speakerView(api: RevealApi): void {
  const notes = api.getPlugin('notes') as unknown as NotesPlugin_t | undefined;
  if (!notes) return;
  const open = () => {
    const original = window.open;
    window.open = (...args) => {
      const view = original.apply(window, args);
      if (view) trust(view as TrustedWindow_t);
      return view;
    };
    try {
      notes.open();
    } finally {
      window.open = original;
    }
  };
  api.addKeyBinding(
    { keyCode: 83, key: 'S', description: 'Speaker notes view' },
    open
  );
}

function trust(view: TrustedWindow_t): void {
  const rules = (window as TrustedWindow_t).nnTrustedTypes;
  // Si la ventana ya estaba abierta, ya las tiene.
  if (!rules || !view.trustedTypes || view.nnTrustedTypes) return;
  view.nnTrustedTypes = rules;
  view.trustedTypes.createPolicy('default', rules);
  // El documento es el del propio plugin, con su script: va tal cual.
  const page = view.trustedTypes.createPolicy('nn-speaker-view', {
    createHTML: (html: string) => html
  });
  const { document } = view;
  const write = document.write;
  document.write = (html: string) =>
    write.call(document, page.createHTML(html));
}
