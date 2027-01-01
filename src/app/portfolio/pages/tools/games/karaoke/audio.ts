import { detectNote, volumeOf } from './pitch';

export type MicError_t = 'denied' | 'missing' | 'failed' | 'lost';

/** Lo que suena igual por los dos altavoces por debajo de esto suele ser el bajo. */
const BASS_HERTZ = 180;
const ECHO_SECONDS = 1.6;

export function micErrorOf(error: unknown): MicError_t {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError')
    return 'missing';
  return 'failed';
}

/** La mesa de mezclas: la música por un lado y el micrófono por otro. */
export class KaraokeAudio {
  private readonly context = new AudioContext({ latencyHint: 'interactive' });
  private readonly music = new GainNode(this.context);
  private readonly original = new GainNode(this.context);
  private readonly reduced = new GainNode(this.context, { gain: 0 });
  private readonly voice = new GainNode(this.context, { gain: 0 });
  private readonly echo = new GainNode(this.context, { gain: 0 });
  private readonly analyser = new AnalyserNode(this.context, {
    fftSize: 2048
  });
  private readonly samples = new Float32Array(this.analyser.fftSize);
  private microphone: MediaStreamAudioSourceNode | null = null;
  /** Cambia en cada conexión, para descartar un permiso que llega tarde. */
  private attempt = 0;

  constructor(media: HTMLMediaElement) {
    const { context } = this;
    const source = context.createMediaElementSource(media);
    source.connect(this.original).connect(this.music);
    // La voz suele ir en el centro: al restar un canal del otro desaparece. El
    // bajo también, así que se añade aparte.
    const split = new ChannelSplitterNode(context, { numberOfOutputs: 2 });
    const invert = new GainNode(context, { gain: -1 });
    const bass = new BiquadFilterNode(context, {
      type: 'lowpass',
      frequency: BASS_HERTZ,
      channelCount: 1,
      channelCountMode: 'explicit'
    });
    source.connect(split);
    split.connect(this.reduced, 0);
    split.connect(invert, 1).connect(this.reduced);
    source.connect(bass).connect(this.reduced);
    this.reduced.connect(this.music).connect(context.destination);

    const room = new ConvolverNode(context, { buffer: this.roomEcho() });
    this.voice.connect(context.destination);
    this.voice.connect(this.echo).connect(room).connect(context.destination);
  }

  /** El navegador no deja sonar nada hasta que se pulsa algo. */
  async wake(): Promise<void> {
    if (this.context.state !== 'running') await this.context.resume();
  }

  /** Lo que tarda en oírse lo que ya ha dado el reproductor. */
  get delay(): number {
    return this.context.outputLatency || 0;
  }

  setMusic(volume: number, isReduced: boolean): void {
    this.fade(this.music, volume);
    this.fade(this.original, isReduced ? 0 : 1);
    this.fade(this.reduced, isReduced ? 1 : 0);
  }

  /** `volume` 0: no sale por los altavoces, aunque se sigue escuchando. */
  setVoice(volume: number, echo: number): void {
    this.fade(this.voice, volume);
    this.fade(this.echo, echo);
  }

  /** Devuelve el identificador del micrófono, o null si ya no hacía falta. */
  async connect(deviceId: string, onLost: () => void): Promise<string | null> {
    this.disconnect();
    const attempt = this.attempt;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        ...(deviceId && { deviceId: { exact: deviceId } }),
        channelCount: 1,
        // Están pensados para hablar: cantando, cortan las notas largas.
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      }
    });
    const [track] = stream.getAudioTracks();
    if (attempt !== this.attempt) {
      track.stop();
      return null;
    }
    track.addEventListener('ended', () => {
      if (attempt !== this.attempt) return;
      this.disconnect();
      onLost();
    });
    this.microphone = this.context.createMediaStreamSource(stream);
    this.microphone.connect(this.analyser);
    this.microphone.connect(this.voice);
    return track.getSettings().deviceId ?? '';
  }

  disconnect(): void {
    this.attempt++;
    for (const track of this.microphone?.mediaStream.getTracks() ?? [])
      track.stop();
    this.microphone?.disconnect();
    this.microphone = null;
  }

  /** El volumen y la nota de lo que entra ahora por el micrófono. */
  listen(): { volume: number; note: number | null } {
    if (!this.microphone) return { volume: 0, note: null };
    this.analyser.getFloatTimeDomainData(this.samples);
    return {
      volume: volumeOf(this.samples),
      note: detectNote(this.samples, this.context.sampleRate)
    };
  }

  close(): void {
    this.disconnect();
    void this.context.close();
  }

  /** De golpe se oiría un chasquido. */
  private fade(node: GainNode, value: number): void {
    node.gain.setTargetAtTime(value, this.context.currentTime, 0.03);
  }

  /** Ruido que se apaga poco a poco: suena como una sala. */
  private roomEcho(): AudioBuffer {
    const { sampleRate } = this.context;
    const length = Math.round(ECHO_SECONDS * sampleRate);
    const buffer = new AudioBuffer({
      length,
      sampleRate,
      numberOfChannels: 2
    });
    for (const channel of [0, 1]) {
      const data = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++)
        data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3;
    }
    return buffer;
  }
}
