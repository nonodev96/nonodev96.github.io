export const CHAR_SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?/'
} as const;

export type CharSet_t = keyof typeof CHAR_SETS;

const AMBIGUOUS = /[lI1|O0o]/g;

/** Conjuntos de caracteres elegidos, sin los que se confunden si se pide. */
export function charPools(
  sets: CharSet_t[],
  avoidAmbiguous: boolean
): string[] {
  return sets.map((set) =>
    avoidAmbiguous ? CHAR_SETS[set].replace(AMBIGUOUS, '') : CHAR_SETS[set]
  );
}

/** Entero aleatorio en [0, max), sin el sesgo de usar el resto directamente. */
function randomInt(max: number): number {
  const limit = Math.floor(2 ** 32 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0] >= limit);
  return buffer[0] % max;
}

/**
 * Contraseña con al menos un carácter de cada conjunto. Se repite el sorteo
 * entero hasta que sale una válida, para que todas sean igual de probables.
 */
export function generatePassword(length: number, pools: string[]): string {
  const all = pools.join('');
  for (;;) {
    const password = Array.from(
      { length },
      () => all[randomInt(all.length)]
    ).join('');
    if (pools.every((pool) => [...password].some((c) => pool.includes(c)))) {
      return password;
    }
  }
}

export function entropyBits(length: number, pools: string[]): number {
  return Math.floor(length * Math.log2(pools.join('').length));
}
