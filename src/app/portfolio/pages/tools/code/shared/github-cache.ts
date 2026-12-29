/**
 * Lo que ya se ha leído de GitHub y no puede cambiar, porque va con el sha de un
 * commit. Se queda en el navegador para no volver a gastar peticiones.
 */
const PUBLIC = 'nn-github';
/** Aparte, para borrarlo con el token que lo pudo leer. */
const PRIVATE = 'nn-github-private';
/** Al pasarse se quitan los más antiguos, y así no hay que mirarlo cada vez. */
const MAX_ENTRIES = 4000;
const SPARE = 500;

/** Los que se guardan desde que se abre la página: contarlos cada vez es lento. */
let saved = 0;

/** Sin permiso para guardar datos, o sin HTTPS, no hay caché. */
async function open(isPrivate: boolean): Promise<Cache | null> {
  try {
    return await caches.open(isPrivate ? PRIVATE : PUBLIC);
  } catch {
    return null;
  }
}

/** Lo guardado con esa dirección, o null. */
export async function recall(
  url: string,
  isPrivate: boolean
): Promise<string | null> {
  try {
    const found = await (await open(isPrivate))?.match(url);
    return found ? await found.text() : null;
  } catch {
    return null;
  }
}

export async function remember(
  url: string,
  text: string,
  isPrivate: boolean
): Promise<void> {
  try {
    const cache = await open(isPrivate);
    if (!cache) return;
    await cache.put(url, new Response(text));
    if (saved++ % 100) return;
    const keys = await cache.keys();
    if (keys.length <= MAX_ENTRIES) return;
    const old = keys.slice(0, keys.length - MAX_ENTRIES + SPARE);
    await Promise.all(old.map((key) => cache.delete(key)));
  } catch {
    // No cabe: se volverá a pedir.
  }
}

/** Borra lo que solo se pudo leer con el token. */
export async function forgetPrivate(): Promise<void> {
  try {
    await caches.delete(PRIVATE);
  } catch {
    // No había nada.
  }
}
