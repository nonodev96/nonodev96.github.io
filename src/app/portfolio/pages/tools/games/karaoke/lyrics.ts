/** Una palabra o una sílaba. Los tiempos van en segundos. */
export interface Word_t {
  text: string;
  start: number;
  end: number;
  /** Nota MIDI que toca cantar. Solo en UltraStar y en las canciones de prueba. */
  note?: number;
  /** Las notas doradas de UltraStar valen el doble. */
  golden?: boolean;
}

export interface Line_t {
  start: number;
  end: number;
  words: Word_t[];
}

export interface Lyrics_t {
  title: string;
  lines: Line_t[];
  /** Los versos de una letra sin tiempos, que hay que marcar. */
  untimed: string[];
}

/** Si el verso siguiente tarda más, es que hay un trozo sin letra. */
const MAX_LINE_SECONDS = 10;
/** La nota 0 de UltraStar es el do central. */
const MIDDLE_C = 60;

const LINE_TIME = /\[(\d+):(\d{1,2}(?:[.:]\d+)?)\]/g;
const WORD_TIME = /<(\d+):(\d{1,2}(?:[.:]\d+)?)>/g;

const toSeconds = (minutes: string, seconds: string) =>
  Number(minutes) * 60 + Number(seconds.replace(':', '.'));

/** Reconoce el formato por lo que tiene dentro. */
export function parseLyrics(text: string): Lyrics_t {
  const clean = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (/^#\w+:/m.test(clean) && /^[:*FRG] ?-?\d+ \d+ -?\d+/m.test(clean))
    return parseUltraStar(clean);
  if (clean.search(LINE_TIME) >= 0) return parseLrc(clean);
  const untimed = clean
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  return { title: '', lines: [], untimed };
}

function parseLrc(text: string): Lyrics_t {
  const tag = (name: string) =>
    text.match(new RegExp(`^\\[${name}:(.*)\\]`, 'im'))?.[1].trim() ?? '';
  // Con un valor positivo, la letra sale antes.
  const shift = (Number(tag('offset')) || 0) / 1000;
  const entries: { start: number; text: string }[] = [];
  for (const row of text.split('\n')) {
    const body = row.replace(LINE_TIME, '').trim();
    // Un estribillo repetido lleva todos sus tiempos en la misma línea.
    for (const [, minutes, seconds] of row.matchAll(LINE_TIME))
      entries.push({ start: toSeconds(minutes, seconds) - shift, text: body });
  }
  entries.sort((a, b) => a.start - b.start);
  const lines = entries.flatMap((entry, i): Line_t[] => {
    // Las líneas vacías solo dicen cuándo acaba la anterior.
    if (!entry.text.replace(WORD_TIME, '').trim()) return [];
    const next = entries.slice(i + 1).find(({ start }) => start > entry.start);
    const end = Math.min(
      next?.start ?? Number.POSITIVE_INFINITY,
      entry.start + MAX_LINE_SECONDS
    );
    return [lrcLine(entry.text, entry.start, end, shift)];
  });
  return { title: tag('ti'), lines, untimed: [] };
}

function lrcLine(
  text: string,
  start: number,
  end: number,
  shift: number
): Line_t {
  const marks = [...text.matchAll(WORD_TIME)];
  if (!marks.length) return { start, end, words: spread(text, start, end) };
  const words: Word_t[] = [];
  const head = text.slice(0, marks[0].index);
  const first = toSeconds(marks[0][1], marks[0][2]) - shift;
  if (head.trim()) words.push({ text: head, start, end: first });
  marks.forEach((mark, i) => {
    const next = marks[i + 1];
    const from = toSeconds(mark[1], mark[2]) - shift;
    words.push({
      text: text.slice(mark.index + mark[0].length, next?.index),
      start: from,
      end: next ? toSeconds(next[1], next[2]) - shift : Math.max(from, end)
    });
  });
  return { start, end, words: words.filter((word) => word.text.trim()) };
}

/** Sin tiempos por palabra, se reparte el del verso según lo larga que es cada una. */
function spread(text: string, start: number, end: number): Word_t[] {
  const step = (end - start) / text.length;
  return [...text.matchAll(/\S+\s*/g)].map(({ 0: word, index }) => ({
    text: word,
    start: start + index * step,
    end: start + (index + word.length) * step
  }));
}

function parseUltraStar(text: string): Lyrics_t {
  const tag = (name: string) =>
    text.match(new RegExp(`^#${name}:(.*)$`, 'im'))?.[1].trim() ?? '';
  const number = (name: string) => Number(tag(name).replace(',', '.')) || 0;
  // El BPM del archivo va en cuartos de pulso.
  const beat = 15 / (number('BPM') || 120);
  const gap = number('GAP') / 1000;
  const isRelative = /^yes$/i.test(tag('RELATIVE'));
  let base = 0;
  let words: Word_t[] = [];
  const lines: Line_t[] = [];
  const close = () => {
    if (words.length)
      lines.push({ start: words[0].start, end: words.at(-1)!.end, words });
    words = [];
  };
  for (const row of text.split('\n')) {
    // En un dueto, solo la primera voz.
    if (/^P ?2/.test(row) && (lines.length || words.length)) break;
    const pause = row.match(/^- ?(-?\d+)(?: +(-?\d+))?/);
    if (pause) {
      close();
      if (isRelative) base += Number(pause[2] ?? pause[1]);
      continue;
    }
    const note = row.match(/^([:*FRG]) ?(-?\d+) (\d+) (-?\d+) ?(.*)$/);
    if (!note) continue;
    const [, kind, at, length, pitch, syllable] = note;
    const start = gap + (base + Number(at)) * beat;
    words.push({
      // «~» alarga la sílaba anterior con otra nota.
      text: syllable.replace(/~/g, ''),
      start,
      end: start + Number(length) * beat,
      // Las demás se hablan o se rapean.
      ...(':*'.includes(kind) && { note: MIDDLE_C + Number(pitch) }),
      ...(kind === '*' && { golden: true })
    });
  }
  close();
  return { title: tag('TITLE'), lines, untimed: [] };
}

/** Une unos versos con el momento en que empieza cada uno. */
export function toLrc(lines: readonly string[], times: readonly number[]) {
  return lines
    .map((line, i) => {
      const hundredths = Math.round(times[i] * 100);
      const minutes = Math.floor(hundredths / 6000);
      const seconds = (hundredths % 6000) / 100;
      return `[${String(minutes).padStart(2, '0')}:${seconds.toFixed(2).padStart(5, '0')}]${line}\n`;
    })
    .join('');
}

/** El verso que toca enseñar: el que suena o, en una pausa, el siguiente. */
export function lineAt(lines: readonly Line_t[], time: number): number {
  const index = lines.findIndex(
    (line, i) =>
      time <
      Math.min(line.end + 0.4, lines[i + 1]?.start ?? Number.POSITIVE_INFINITY)
  );
  return index < 0 ? lines.length - 1 : index;
}
