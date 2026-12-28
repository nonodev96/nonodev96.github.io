import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  type WritableSignal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { qrMatrix, qrPath } from '../qr/qr';
import { CopyButtonComponent } from '../shared/copy-button.component';
import { downloadBlob } from '../shared/download';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { TOOLS_UI } from '../tools.i18n';
import type { LinkError_t, LinkEvents_t } from './link';
import { createCode, PeerLink, parseCode } from './peer-link';
import { QrLink } from './qr-link';
import { QrScannerComponent } from './qr-scanner.component';
import { Transfer } from './transfer';

/** `qr`: sin ningún servidor. `peerjs`: con el servidor público de PeerJS. */
type Mode_t = 'qr' | 'peerjs';

type Phase_t =
  | 'idle'
  /** Un momento de espera, sin nada que hacer. */
  | 'busy'
  /** Solo QR: se enseña la oferta y luego se escanea la respuesta. */
  | 'offer'
  /** Solo QR: se escanea la oferta del otro. */
  | 'scan'
  /** Solo QR: se enseña la respuesta. */
  | 'answer'
  /** PeerJS: sala abierta, a la espera del otro. */
  | 'room'
  | 'connected';
type State_t = 'queued' | 'moving' | 'done' | 'failed';

interface Item_t {
  key: string;
  name: string;
  size: number;
  sent: boolean;
  bytes: WritableSignal<number>;
  state: WritableSignal<State_t>;
  /** El archivo recibido, listo para guardarlo. */
  blob?: Blob;
}

declare global {
  interface Window {
    /** Lo que lleva el enlace tras la #, que src/index.html quita de la dirección. */
    nnShareHash?: string;
  }
}

/** Lo que va tras la # en los enlaces. Si cambian, cámbialos también en src/index.html. */
const ROOM = '#sala=';
const OFFER = '#oferta=';
/** Delante de la respuesta, que no es un enlace: solo sirve en la página que hizo la oferta. */
const ANSWER = 'respuesta:';

@Component({
  selector: 'nn-tool-share',
  imports: [
    NgTemplateOutlet,
    ToolShellComponent,
    CopyButtonComponent,
    QrScannerComponent
  ],
  templateUrl: './share.page.html',
  styleUrl: '../shared/tools.scss',
  styles: `
    h2 { margin: 0 0 1rem; font-size: 1.5rem; }
    .code { display: block; width: 100%; max-width: 26rem; height: auto; border: 1px solid var(--swiss-rule); }
    .key { margin: 0; font-family: var(--swiss-mono); font-size: clamp(2rem, 6vw, 3rem); font-weight: 700; letter-spacing: 0.05em; }
    .key-input { max-width: 16rem; font-family: var(--swiss-mono); font-size: 1.25rem; text-transform: uppercase; }
    .s-actions { margin-top: 1.5rem; }
    .options { margin-bottom: 0.75rem; }
    .mode { max-width: 65ch; margin-bottom: 3rem; }
    .paste { margin-top: 2rem; }
    .drop { display: flex; flex-direction: column; align-items: center; gap: 1rem; padding: 4rem 1.5rem; border: 1px dashed var(--swiss-ink); text-align: center; }
    .drop.is-over { background: var(--swiss-soft); }
    .drop p { margin: 0; }
    .bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }
    .bar p { margin: 0; font-weight: 700; }
    .files { margin: 2.5rem 0 0; padding: 0; list-style: none; }
    .file { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem 2rem; padding: 1rem 0; border-top: 1px solid var(--swiss-rule); }
    .file__text { flex: 1 1 16rem; min-width: 0; overflow-wrap: anywhere; }
    .file__text .note { margin: 0.25rem 0 0; }
    progress { display: block; width: 100%; height: 0.5rem; margin-top: 0.5rem; accent-color: var(--swiss-ink); }
    @media (max-width: 767.98px) { .s-col-6 + .s-col-6 { margin-top: 2.5rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SharePage {
  readonly i18n = inject(I18nService);
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()].share);

  readonly modes: Mode_t[] = ['qr', 'peerjs'];
  readonly mode = signal<Mode_t>('qr');
  readonly phase = signal<Phase_t>('idle');
  /** Solo QR: la cámara está leyendo la respuesta. */
  readonly scanning = signal(false);
  readonly error = signal<LinkError_t | 'format' | 'reply' | null>(null);
  /** El código de la sala de PeerJS. */
  readonly code = signal('');
  /** Lo que lleva el QR que se enseña. */
  readonly shown = signal('');
  readonly typed = signal('');
  readonly over = signal(false);
  readonly items = signal<Item_t[]>([]);

  readonly shownCode = computed(
    () => `${this.code().slice(0, 4)}-${this.code().slice(4)}`
  );
  readonly matrix = computed(() =>
    this.shown() ? qrMatrix(this.shown(), 'L') : null
  );
  readonly path = computed(() => {
    const matrix = this.matrix();
    return matrix ? qrPath(matrix) : '';
  });

  private link?: QrLink | PeerLink;
  private transfer?: Transfer;
  private sending = Promise.resolve();
  private lock?: Promise<WakeLockSentinel | undefined>;
  private active = 0;

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const fromLink = () => {
        const hash = window.nnShareHash ?? location.hash;
        delete window.nnShareHash;
        if (this.phase() !== 'connected') this.follow(hash);
      };
      // Al cerrar la pestaña el otro dispositivo se entera al momento.
      const leave = () => this.link?.close();
      window.addEventListener('hashchange', fromLink);
      window.addEventListener('pagehide', leave);
      destroyRef.onDestroy(() => {
        window.removeEventListener('hashchange', fromLink);
        window.removeEventListener('pagehide', leave);
        leave();
      });
      fromLink();
    });
  }

  setMode(mode: Mode_t): void {
    this.mode.set(mode);
    this.error.set(null);
  }

  /** Solo QR, primer dispositivo: enseña la oferta. */
  async offer(): Promise<void> {
    const link = new QrLink(this.events());
    this.start(link);
    await this.show(link, link.offer(), 'offer', (offer) =>
      this.address(OFFER, offer)
    );
  }

  /** Solo QR, segundo dispositivo: contesta a la oferta. */
  private async answer(offer: string): Promise<void> {
    this.mode.set('qr');
    const link = new QrLink(this.events());
    this.start(link);
    await this.show(
      link,
      link.answer(offer),
      'answer',
      (answer) => ANSWER + answer
    );
  }

  /** Solo QR, primer dispositivo: ha escaneado o pegado la respuesta. */
  async accept(text: string): Promise<void> {
    const { link } = this;
    // La cámara puede leer otro código, o el mismo dos veces.
    if (this.phase() !== 'offer' || !(link instanceof QrLink)) return;
    if (!text.trim().startsWith(ANSWER)) {
      this.error.set('reply');
      return;
    }
    this.phase.set('busy');
    this.error.set(null);
    try {
      await link.accept(text.trim().slice(ANSWER.length));
    } catch {
      if (this.link !== link) return;
      this.phase.set('offer');
      this.error.set('reply');
    }
  }

  /** PeerJS, primer dispositivo. */
  createRoom(): void {
    const code = createCode();
    const link = new PeerLink('host', this.events());
    this.start(link);
    this.code.set(code);
    this.shown.set(this.address(ROOM, code));
    void link.open(code, () => this.phase.set('room'));
  }

  /** PeerJS, segundo dispositivo. */
  joinRoom(text: string): void {
    this.mode.set('peerjs');
    const code = parseCode(text);
    if (!code) {
      this.error.set('format');
      return;
    }
    const link = new PeerLink('guest', this.events());
    this.start(link);
    void link.open(code);
  }

  /** El código escaneado al empezar puede ser de cualquiera de los dos modos. */
  scanned(text: string): void {
    const at = text.indexOf('#');
    if (at >= 0) this.follow(text.slice(at));
  }

  leave(): void {
    this.link?.close();
    this.finish(null);
  }

  pick(field: HTMLInputElement): void {
    this.send([...(field.files ?? [])]);
    // Para poder volver a elegir el mismo archivo.
    field.value = '';
  }

  drop(event: DragEvent): void {
    event.preventDefault();
    this.over.set(false);
    this.send([...(event.dataTransfer?.files ?? [])]);
  }

  save(item: Item_t): void {
    if (item.blob) downloadBlob(item.blob, item.name);
  }

  size(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let value = bytes;
    let unit = 0;
    while (value >= 1000 && unit < units.length - 1) {
      value /= 1000;
      unit++;
    }
    return `${value.toLocaleString(this.i18n.lang(), { maximumFractionDigits: unit > 1 ? 1 : 0 })} ${units[unit]}`;
  }

  private follow(hash: string): void {
    if (hash.startsWith(OFFER)) void this.answer(hash.slice(OFFER.length));
    else if (hash.startsWith(ROOM)) this.joinRoom(hash.slice(ROOM.length));
  }

  private address(hash: string, value: string): string {
    return `${location.origin}${this.i18n.toolPath('share')}/${hash}${value}`;
  }

  private start(link: QrLink | PeerLink): void {
    this.link?.close();
    this.link = link;
    this.error.set(null);
    this.scanning.set(false);
    this.typed.set('');
    this.items.set([]);
    this.phase.set('busy');
  }

  /** Enseña en un QR lo que da `signal`, si entretanto no se ha cancelado. */
  private async show(
    link: QrLink,
    signal: Promise<string>,
    phase: Phase_t,
    text: (signal: string) => string
  ): Promise<void> {
    try {
      const shown = text(await signal);
      if (this.link !== link) return;
      this.shown.set(shown);
      this.phase.set(phase);
    } catch {
      if (this.link !== link) return;
      link.close();
      this.finish(phase === 'answer' ? 'code' : 'local');
    }
  }

  private finish(error: LinkError_t | null): void {
    this.link = undefined;
    this.transfer?.stop();
    this.transfer = undefined;
    this.phase.set('idle');
    this.error.set(error);
    for (const item of this.items()) this.settle(item, 'failed');
  }

  private events(): LinkEvents_t {
    const find = (id: number) =>
      this.items().find((item) => item.key === `in-${id}`);
    let transfer: Transfer | undefined;
    return {
      connected: (channel) => {
        transfer = new Transfer(channel, {
          incoming: ({ id, name, size }) =>
            this.begin(this.add(`in-${id}`, name, size, false)),
          progress: (id, bytes) => find(id)?.bytes.set(bytes),
          received: (id, blob) => {
            const item = find(id);
            if (!item) return;
            item.blob = blob;
            this.settle(item, 'done');
          },
          cancelled: (id) => {
            const item = find(id);
            if (item) this.settle(item, 'failed');
          }
        });
        this.transfer = transfer;
        this.error.set(null);
        this.phase.set('connected');
      },
      message: (data) => transfer?.receive(data),
      failed: (error) => this.finish(error)
    };
  }

  /** Van de uno en uno, en el orden en que se eligen. */
  private send(files: File[]): void {
    const { transfer } = this;
    if (!transfer) return;
    for (const file of files) {
      const item = this.add(
        `out-${crypto.randomUUID()}`,
        file.name,
        file.size,
        true
      );
      this.sending = this.sending.then(async () => {
        if (item.state() === 'failed') return;
        this.begin(item);
        const delivered = await transfer.send(file, (bytes) =>
          item.bytes.set(bytes)
        );
        this.settle(item, delivered ? 'done' : 'failed');
      });
    }
  }

  private add(key: string, name: string, size: number, sent: boolean): Item_t {
    const item: Item_t = {
      key,
      name,
      size,
      sent,
      bytes: signal(0),
      state: signal<State_t>('queued')
    };
    this.items.update((list) => [item, ...list]);
    return item;
  }

  /** Con la pantalla apagada el móvil corta el envío: se mantiene encendida. */
  private begin(item: Item_t): void {
    item.state.set('moving');
    if (this.active++ === 0) {
      this.lock = navigator.wakeLock?.request('screen').catch(() => undefined);
    }
  }

  private settle(item: Item_t, state: 'done' | 'failed'): void {
    const wasMoving = item.state() === 'moving';
    // Lo terminado no cambia al desconectarse.
    if (!wasMoving && item.state() !== 'queued') return;
    item.state.set(state);
    if (wasMoving && --this.active === 0)
      void this.lock?.then((lock) => lock?.release());
  }
}
