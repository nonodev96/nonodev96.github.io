const globals = globalThis as Record<string, unknown>;

let loading: Promise<void> | undefined;

/**
 * Prism (colores del código) y clipboard.js (botón de copiar) van en un bundle
 * aparte (`prism.js`, ver angular.json) que solo piden los artículos y las
 * charlas. Si falla la descarga, el código se lee igual, sin colores.
 */
export function loadPrism(): Promise<void> {
  loading ??= new Promise<void>((resolve, reject) => {
    // Que no coloree toda la página al cargarse: lo hace quien lo usa.
    globals['Prism'] = { manual: true };
    const script = document.createElement('script');
    script.src = 'prism.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('prism.js'));
    document.head.appendChild(script);
  })
    .then(() => import('./prism-typescript'))
    .then(
      () => {},
      (error) => {
        loading = undefined;
        globals['Prism'] = undefined;
        console.error('[prism]', error);
      }
    );
  return loading;
}

/** clipboard.js ha llegado con el bundle. */
export const canCopy = (): boolean => 'ClipboardJS' in globals;
