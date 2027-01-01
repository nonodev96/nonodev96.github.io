import type { Lang_t } from '@app/portfolio/i18n/lang';
import type { Line_t, Lyrics_t } from './lyrics';

/** Canciones populares, de dominio público, que se tocan con osciladores. */
export const DEMO_KEYS = ['frere', 'twinkle'] as const;

export type DemoKey_t = (typeof DEMO_KEYS)[number];

type Note_t = [note: number, beats: number];

interface Demo_t {
  bpm: number;
  /** Notas MIDI de cada verso. */
  melody: Note_t[][];
  /** Un acorde cada dos pulsos, por su nota más grave. */
  chords: number[][];
  /** Sílabas separadas con «-». «_» une dos palabras en una sílaba. */
  text: Record<Lang_t, string[]>;
}

const [G3, C4, D4, E4, F4, G4, A4] = [55, 60, 62, 64, 65, 67, 69];
const [C, F, G] = [48, 53, 55];

/** Seis sílabas de un pulso y una de dos. */
const seven = (...notes: number[]): Note_t[] =>
  notes.map((note, i) => [note, i === 6 ? 2 : 1]);

const WALK: Note_t[] = [C4, D4, E4, C4].map((note) => [note, 1]);
const WHERE: Note_t[] = [
  [E4, 1],
  [F4, 1],
  [G4, 2]
];
const BELLS: Note_t[] = [
  [G4, 0.5],
  [A4, 0.5],
  [G4, 0.5],
  [F4, 0.5],
  [E4, 1],
  [C4, 1]
];
const DING: Note_t[] = [
  [C4, 1],
  [G3, 1],
  [C4, 2]
];
const STAR = seven(C4, C4, G4, G4, A4, A4, G4);
const WONDER = seven(F4, F4, E4, E4, D4, D4, C4);
const ABOVE = seven(G4, G4, F4, F4, E4, E4, D4);

const DEMOS: Record<DemoKey_t, Demo_t> = {
  frere: {
    bpm: 96,
    melody: [WALK, WALK, WHERE, WHERE, BELLS, BELLS, DING, DING],
    chords: Array.from({ length: 8 }, () => [C, C]),
    text: {
      es: [
        'Mar-ti-ni-llo,',
        'Mar-ti-ni-llo,',
        '¿dón-de_es-tá?',
        '¿dón-de_es-tá?',
        'To-ca la cam-pa-na,',
        'to-ca la cam-pa-na,',
        'din, don, dan,',
        'din, don, dan.'
      ],
      en: [
        'Are you slee-ping?',
        'Are you slee-ping?',
        'Bro-ther John,',
        'Bro-ther John,',
        'Mor-ning bells are ring-ing,',
        'mor-ning bells are ring-ing,',
        'ding, dang, dong,',
        'ding, dang, dong.'
      ]
    }
  },
  twinkle: {
    bpm: 100,
    melody: [STAR, WONDER, ABOVE, ABOVE, STAR, WONDER],
    chords: [
      [C, C, F, C],
      [F, C, G, C],
      [C, F, C, G],
      [C, F, C, G],
      [C, C, F, C],
      [F, C, G, C]
    ],
    text: {
      es: [
        'Es-tre-lli-ta, ¿dón-de_es-tás?',
        'Me pre-gun-to quién se-rás.',
        'En el cie-lo_y en el mar,',
        'un dia-man-te de ver-dad.',
        'Es-tre-lli-ta, ¿dón-de_es-tás?',
        'Me pre-gun-to quién se-rás.'
      ],
      en: [
        'Twin-kle, twin-kle, lit-tle star,',
        'how I won-der what you are!',
        'Up a-bove the world so high,',
        'like a dia-mond in the sky.',
        'Twin-kle, twin-kle, lit-tle star,',
        'how I won-der what you are!'
      ]
    }
  }
};

/** Un compás de entrada, para coger el ritmo. */
const COUNT_IN = 4;

export function demoLyrics(key: DemoKey_t, lang: Lang_t): Lyrics_t {
  const { bpm, melody, text } = DEMOS[key];
  const beat = 60 / bpm;
  let time = COUNT_IN * beat;
  const lines = melody.map((notes, i): Line_t => {
    const start = time;
    const syllables = text[lang][i]
      .split(' ')
      .flatMap((word) => `${word} `.split('-'))
      .map((syllable) => syllable.replaceAll('_', ' '));
    const words = notes.map(([note, beats], j) => {
      const from = time;
      time += beats * beat;
      // Un respiro antes de la nota siguiente.
      return {
        text: syllables[j],
        start: from,
        end: time - beat * 0.08,
        note
      };
    });
    return { start, end: words.at(-1)!.end, words };
  });
  return { title: '', lines, untimed: [] };
}

const SAMPLE_RATE = 22_050;

/** Toca el acompañamiento, con la melodía suave de guía, y lo devuelve en WAV. */
export async function renderDemo(key: DemoKey_t): Promise<Blob> {
  const { bpm, chords } = DEMOS[key];
  const beat = 60 / bpm;
  const { lines } = demoLyrics(key, 'es');
  const length = Math.ceil((lines.at(-1)!.end + 1.5) * SAMPLE_RATE);
  const context = new OfflineAudioContext(1, length, SAMPLE_RATE);
  const play = (
    note: number,
    start: number,
    duration: number,
    volume: number,
    type: OscillatorType
  ) => {
    const oscillator = new OscillatorNode(context, {
      type,
      frequency: 440 * 2 ** ((note - 69) / 12)
    });
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(volume / 20, start + duration);
    gain.gain.linearRampToValueAtTime(0, start + duration + 0.05);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.06);
  };
  for (let i = 0; i < COUNT_IN; i++)
    play(i ? 84 : 91, i * beat, 0.08, 0.25, 'sine');
  for (const { start, end, note } of lines.flatMap(({ words }) => words))
    play(note! + 12, start, end - start, 0.16, 'triangle');
  chords.flat().forEach((root, i) => {
    const start = (COUNT_IN + i * 2) * beat;
    play(root - 12, start, beat * 1.8, 0.3, 'triangle');
    for (const step of [0, 4, 7]) {
      play(root + step, start, beat * 0.9, 0.09, 'triangle');
      play(root + step, start + beat, beat * 0.9, 0.07, 'triangle');
    }
  });
  const audio = await context.startRendering();
  return toWav(audio.getChannelData(0));
}

/** WAV de un canal, con 16 bits. */
function toWav(samples: Float32Array): Blob {
  const header = new DataView(new ArrayBuffer(44));
  const text = (at: number, value: string) => {
    for (let i = 0; i < value.length; i++)
      header.setUint8(at + i, value.charCodeAt(i));
  };
  const size = samples.length * 2;
  text(0, 'RIFF');
  header.setUint32(4, 36 + size, true);
  text(8, 'WAVEfmt ');
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, SAMPLE_RATE, true);
  header.setUint32(28, SAMPLE_RATE * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  text(36, 'data');
  header.setUint32(40, size, true);
  const data = Int16Array.from(
    samples,
    (value) => Math.max(-1, Math.min(1, value)) * 32_767
  );
  return new Blob([header, data], { type: 'audio/wav' });
}
