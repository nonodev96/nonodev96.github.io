import type { Alarm_t, Background_t } from './pomodoro-settings';

interface Note_t {
  /** Segundos desde el inicio del aviso. */
  at: number;
  frequency: number;
  length: number;
  type?: OscillatorType;
}

const ALARM_NOTES: Record<Exclude<Alarm_t, 'none'>, Note_t[]> = {
  chime: [
    { at: 0, frequency: 660, length: 0.5 },
    { at: 0.25, frequency: 880, length: 0.5 },
    { at: 0.5, frequency: 1320, length: 0.8 }
  ],
  bell: [
    { at: 0, frequency: 830, length: 1.6 },
    { at: 0, frequency: 1992, length: 0.9 },
    { at: 0, frequency: 2988, length: 0.5 }
  ],
  digital: [0, 0.15, 0.3, 0.45].map((at) => ({
    at,
    frequency: 1760,
    length: 0.1,
    type: 'square'
  })),
  wood: [0, 0.2, 0.4].map((at) => ({
    at,
    frequency: 420,
    length: 0.09,
    type: 'triangle'
  }))
};
/** Segundos entre repeticiones del aviso. */
const REPEAT_EVERY = 1.8;

/** Avisos y sonidos de fondo, sintetizados: no se descarga ningún audio. */
export class PomodoroAudio {
  private context: AudioContext | null = null;
  private loop: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  private loopKind: Background_t = 'none';

  /** El navegador solo deja sonar tras un clic: hay que llamarlo desde uno. */
  unlock(): void {
    this.context ??= new AudioContext();
    void this.context.resume();
  }

  alarm(kind: Alarm_t, volume: number, repeat = 1): void {
    const audio = this.context;
    if (!audio || kind === 'none' || volume === 0) return;
    for (let i = 0; i < repeat; i++) {
      for (const note of ALARM_NOTES[kind]) {
        const at = audio.currentTime + i * REPEAT_EVERY + note.at;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = note.type ?? 'sine';
        osc.frequency.value = note.frequency;
        gain.gain.setValueAtTime((volume / 100) * 0.5, at);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + note.length);
        osc.connect(gain).connect(audio.destination);
        osc.start(at);
        osc.stop(at + note.length);
      }
    }
  }

  /** Pone, cambia o quita ('none') el sonido de fondo. */
  background(kind: Background_t, volume: number): void {
    const audio = this.context;
    if (!audio) return;
    if (kind !== this.loopKind) {
      this.loop?.source.stop();
      this.loop = null;
      this.loopKind = kind;
      if (kind !== 'none') {
        const source = audio.createBufferSource();
        const gain = audio.createGain();
        source.buffer = backgroundBuffer(audio, kind);
        source.loop = true;
        source.connect(gain).connect(audio.destination);
        source.start();
        this.loop = { source, gain };
      }
    }
    if (this.loop) this.loop.gain.gain.value = (volume / 100) * 0.5;
  }
}

function backgroundBuffer(
  audio: AudioContext,
  kind: Exclude<Background_t, 'none'>
): AudioBuffer {
  const rate = audio.sampleRate;
  if (kind === 'tick') {
    const buffer = audio.createBuffer(1, rate, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < rate * 0.03; i++) {
      const t = i / rate;
      data[i] = Math.sin(2 * Math.PI * 2200 * t) * Math.exp(-t * 250);
    }
    return buffer;
  }
  const length = rate * 6;
  const fade = Math.round(rate / 2);
  const noise = new Float32Array(length + fade);
  let brown = 0;
  for (let i = 0; i < noise.length; i++) {
    const white = Math.random() * 2 - 1;
    brown = (brown + 0.02 * white) / 1.02;
    noise[i] = kind === 'white' ? white * 0.4 : brown * 3.5;
  }
  const buffer = audio.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  data.set(noise.subarray(0, length));
  // El principio se funde con lo que iría tras el final: el bucle no chasquea.
  for (let i = 0; i < fade; i++) {
    const mix = i / fade;
    data[i] = noise[i] * mix + noise[length + i] * (1 - mix);
  }
  return buffer;
}
