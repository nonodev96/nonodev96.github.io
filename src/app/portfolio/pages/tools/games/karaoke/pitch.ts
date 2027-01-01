/** Lo que alcanza una voz cantando, con margen, en hercios. */
const LOWEST = 75;
const HIGHEST = 1000;
/** Por debajo de este volumen se considera silencio. */
const SILENCE = 0.008;
/** Cuánto puede diferir un ciclo del siguiente para que sea una nota y no ruido. */
const TOLERANCE = 0.2;

export function volumeOf(samples: Float32Array): number {
  let sum = 0;
  for (const value of samples) sum += value * value;
  return Math.sqrt(sum / samples.length);
}

/**
 * La nota MIDI que se está cantando, con decimales, o null si no hay ninguna.
 * Busca cada cuánto se repite la onda, con el método YIN:
 * http://audition.ens.fr/adc/pdf/2002_JASA_YIN.pdf
 */
export function detectNote(
  samples: Float32Array,
  sampleRate: number
): number | null {
  if (volumeOf(samples) < SILENCE) return null;
  // Con la mitad de muestras sobra para la voz y cuesta cuatro veces menos.
  const length = samples.length >> 1;
  const half = new Float32Array(length);
  for (let i = 0; i < length; i++)
    half[i] = (samples[2 * i] + samples[2 * i + 1]) / 2;
  const rate = sampleRate / 2;
  const first = Math.floor(rate / HIGHEST);
  const last = Math.min(Math.ceil(rate / LOWEST), length >> 1);
  const size = length - last;
  const scores = new Float32Array(last + 1).fill(1);
  let total = 0;
  for (let lag = 1; lag <= last; lag++) {
    let sum = 0;
    for (let i = 0; i < size; i++) {
      const difference = half[i] - half[i + lag];
      sum += difference * difference;
    }
    total += sum;
    scores[lag] = total ? (sum * lag) / total : 1;
  }
  for (let lag = first; lag < last; lag++) {
    if (scores[lag] > TOLERANCE) continue;
    while (lag + 1 < last && scores[lag + 1] < scores[lag]) lag++;
    // El mínimo suele caer entre dos muestras.
    const [before, here, after] = [
      scores[lag - 1],
      scores[lag],
      scores[lag + 1]
    ];
    const bend = before + after - 2 * here;
    const period = lag + (bend ? (before - after) / (2 * bend) : 0);
    return 69 + 12 * Math.log2(rate / period / 440);
  }
  return null;
}

/** La misma nota, en la octava más cercana a otra. */
export const nearOctave = (note: number, target: number): number =>
  note - 12 * Math.round((note - target) / 12);
