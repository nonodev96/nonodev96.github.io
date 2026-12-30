/** Los servicios que se consultan. Ninguno pide registro ni cobra. */
export const PROVIDERS = ['osv', 'depsDev', 'registries'] as const;
export type Provider_t = (typeof PROVIDERS)[number];

/** Cuántas peticiones van a la vez. */
const PARALLEL = 16;
/** Sin respuesta en este tiempo, se da por perdida. */
const TIMEOUT_MS = 30_000;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Pide un JSON. Devuelve null si no existe, y falla si el servicio no responde.
 * Con `body` va como texto y no como JSON: así el navegador no pregunta antes con
 * una petición OPTIONS, que deps.dev rechaza.
 */
export async function fetchJson<T>(
  url: string,
  signal: AbortSignal,
  body?: unknown
): Promise<T | null> {
  for (let attempt = 0; ; attempt++) {
    let status = 0;
    try {
      const response = await fetch(url, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
        referrerPolicy: 'no-referrer',
        credentials: 'omit',
        ...(body ? { method: 'POST', body: JSON.stringify(body) } : {})
      });
      if (response.ok) return (await response.json()) as T;
      status = response.status;
      // deps.dev y los registros responden 404 o 410 a lo que no conocen.
      if (status === 404 || status === 410) return null;
    } catch (error) {
      if (signal.aborted) throw error;
    }
    // Un corte o un exceso de peticiones se arregla a veces esperando un poco.
    if (attempt || (status && status !== 429 && status < 500))
      throw new Error(`${status} ${new URL(url).hostname}`);
    await wait(1000);
    signal.throwIfAborted();
  }
}

/** Hace una tarea con cada elemento, unas pocas a la vez. */
export async function each<T>(
  items: Iterable<T>,
  task: (item: T) => Promise<void>
): Promise<void> {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift())
        await task(item);
    })
  );
}

export function chunks<T>(items: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size)
    result.push(items.slice(i, i + size));
  return result;
}
