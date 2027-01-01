import type { Line_t, Word_t } from './lyrics';
import { nearOctave } from './pitch';

export const MAX_POINTS = 10_000;
/** Cuánto se puede desafinar, en semitonos. */
const MARGIN = 1;
/** Parte de un verso que hay que cantar para que cuente, porque también se respira. */
const SUNG = 0.3;

export type Grade_t = 'star' | 'great' | 'good' | 'practice';

const weightOf = (word: Word_t) => (word.golden ? 2 : 1);

/** Los puntos de una canción. Repetir un trozo no suma más de lo que vale. */
export class Score {
  private readonly hits = new Map<Word_t, number>();
  private readonly voiced = new Map<Line_t, number>();
  private readonly total: number;
  /** Sin notas no se sabe si se afina: solo se cuentan los versos. */
  readonly hasNotes: boolean;

  constructor(private readonly lines: readonly Line_t[]) {
    this.total = lines
      .flatMap(({ words }) => words)
      .filter(({ note }) => note !== undefined)
      .reduce((sum, word) => sum + (word.end - word.start) * weightOf(word), 0);
    this.hasNotes = this.total > 0;
  }

  /** Apunta lo que se ha cantado durante `seconds`, hasta el momento `time`. */
  add(time: number, seconds: number, sung: number | null): void {
    if (sung === null) return;
    const line = this.lines.find(
      ({ start, end }) => time >= start && time < end
    );
    if (!line) return;
    this.voiced.set(line, (this.voiced.get(line) ?? 0) + seconds);
    const word = line.words.find(
      ({ start, end }) => time >= start && time < end
    );
    if (word?.note === undefined) return;
    if (Math.abs(nearOctave(sung, word.note) - word.note) > MARGIN) return;
    const hit = (this.hits.get(word) ?? 0) + seconds;
    this.hits.set(word, Math.min(hit, word.end - word.start));
  }

  get points(): number {
    if (!this.total) return 0;
    let sum = 0;
    for (const [word, seconds] of this.hits) sum += seconds * weightOf(word);
    return Math.round((sum / this.total) * MAX_POINTS);
  }

  get sungLines(): number {
    return [...this.voiced].filter(
      ([{ start, end }, seconds]) => seconds >= (end - start) * SUNG
    ).length;
  }
}

/** `share`: de 0 a 1. */
export const gradeOf = (share: number): Grade_t =>
  share >= 0.85
    ? 'star'
    : share >= 0.65
      ? 'great'
      : share >= 0.35
        ? 'good'
        : 'practice';
