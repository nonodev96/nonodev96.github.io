import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core';

/** Cada cuánto se busca un código en la imagen de la cámara. */
const EVERY_MS = 150;
/** Con más resolución tarda más y no lee mejor. */
const MAX_SIDE = 960;

/** La cámara, buscando códigos QR. Avisa de cada código que lee. */
@Component({
  selector: 'nn-qr-scanner',
  template: `
    @if (blocked()) {
      <p class="blocked" role="alert">{{ blockedText() }}</p>
    } @else {
      <video #video autoplay playsinline muted [attr.aria-label]="label()"></video>
    }
  `,
  styles: `
    :host { display: block; max-width: 28rem; }
    video { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; background: var(--swiss-rule); }
    .blocked { margin: 0; padding: 3rem 1rem; border: 1px solid var(--swiss-ink); text-align: center; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class QrScannerComponent {
  readonly label = input.required<string>();
  /** Qué decir si no hay cámara o no se da permiso. */
  readonly blockedText = input.required<string>();
  readonly scanned = output<string>();
  readonly blocked = signal(false);
  private readonly video = viewChild<ElementRef<HTMLVideoElement>>('video');
  private stream?: MediaStream;
  private stopped = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.stopped = true;
      this.release();
    });
    afterNextRender(() => void this.start());
  }

  private release(): void {
    for (const track of this.stream?.getTracks() ?? []) track.stop();
  }

  private async start(): Promise<void> {
    try {
      const [stream, { default: jsQR }] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'environment',
            width: { ideal: 1280 },
            height: { ideal: 1280 }
          }
        }),
        import('jsqr')
      ]);
      this.stream = stream;
      const video = this.video()?.nativeElement;
      // Se ha cerrado mientras se pedía permiso.
      if (this.stopped || !video) return this.release();
      video.srcObject = stream;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('canvas');
      const look = () => {
        if (this.stopped) return;
        const { videoWidth, videoHeight } = video;
        if (videoWidth) {
          const scale = Math.min(
            1,
            MAX_SIDE / Math.max(videoWidth, videoHeight)
          );
          canvas.width = Math.round(videoWidth * scale);
          canvas.height = Math.round(videoHeight * scale);
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const { data, width, height } = context.getImageData(
            0,
            0,
            canvas.width,
            canvas.height
          );
          const text = jsQR(data, width, height, {
            inversionAttempts: 'dontInvert'
          })?.data;
          if (text) this.scanned.emit(text);
        }
        setTimeout(look, EVERY_MS);
      };
      look();
    } catch {
      this.blocked.set(true);
    }
  }
}
