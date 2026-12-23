import { type Signal, signal } from '@angular/core';

/** Signal que se guarda en localStorage y se sincroniza entre pestañas. */
export interface Persisted_t<T> {
  readonly value: Signal<T>;
  /** Lee lo guardado. Solo en el navegador, tras hidratar. */
  load(): void;
  set(value: T): void;
}

/** `parse` recibe el JSON guardado, que puede ser de otra versión o estar roto. */
export function persisted<T>(
  key: string,
  initial: T,
  parse: (raw: unknown) => T
): Persisted_t<T> {
  const value = signal(initial);
  const read = (json: string | null) => {
    try {
      value.set(json === null ? initial : parse(JSON.parse(json)));
    } catch {
      value.set(initial);
    }
  };
  let loaded = false;
  return {
    value: value.asReadonly(),
    load() {
      if (loaded) return;
      loaded = true;
      try {
        read(localStorage.getItem(key));
      } catch {
        // Sin almacenamiento: los datos duran lo que la visita.
      }
      addEventListener('storage', (e) => {
        if (e.key === key) read(e.newValue);
      });
    },
    set(next) {
      value.set(next);
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Igual que al leer.
      }
    }
  };
}

export function isRecord(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw);
}

export function text(raw: unknown): string {
  return typeof raw === 'string' ? raw : '';
}

/** Entero dentro de un rango, o `fallback`. */
export function int(
  raw: unknown,
  min: number,
  max: number,
  fallback: number
): number {
  return Number.isInteger(raw) && Number(raw) >= min && Number(raw) <= max
    ? Number(raw)
    : fallback;
}
