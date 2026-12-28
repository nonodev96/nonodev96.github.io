import {
  CONNECT_TIMEOUT_MS,
  type LinkError_t,
  type LinkEvents_t
} from './link';
import { packSignal, unpackSignal } from './signal';

/** Las direcciones locales salen al momento. */
const GATHER_TIMEOUT_MS = 3000;

/**
 * Conecta dos dispositivos de la misma red sin ningún servidor: uno enseña su
 * oferta en un QR y el otro contesta con otro QR. En los códigos van las huellas
 * de los certificados, así que nadie puede ponerse en medio.
 */
export class QrLink {
  // Sin servidores STUN ni TURN: solo hay direcciones de la red local.
  private readonly connection = new RTCPeerConnection();
  private closed = false;
  private opened = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(private readonly events: LinkEvents_t) {
    this.connection.addEventListener('connectionstatechange', () => {
      // Antes de abrirse puede fallar y recuperarse: quien contesta empieza a
      // buscar al otro mientras aún están escaneando su código.
      if (this.opened && this.connection.connectionState === 'failed')
        this.fail('lost');
    });
  }

  /** El código que tiene que escanear el otro dispositivo. */
  async offer(): Promise<string> {
    this.watch(this.connection.createDataChannel('files'));
    return this.describe(await this.connection.createOffer());
  }

  /** Contesta a la oferta del otro. Devuelve el código que tiene que escanear él. */
  async answer(offer: string): Promise<string> {
    this.connection.addEventListener('datachannel', ({ channel }) =>
      this.watch(channel)
    );
    await this.connection.setRemoteDescription(unpackSignal(offer, 'offer'));
    return this.describe(await this.connection.createAnswer());
  }

  /** Último paso de quien hizo la oferta. */
  async accept(answer: string): Promise<void> {
    await this.connection.setRemoteDescription(unpackSignal(answer, 'answer'));
    this.timer = setTimeout(() => this.fail('local'), CONNECT_TIMEOUT_MS);
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.timer);
    this.connection.close();
  }

  private fail(error: LinkError_t): void {
    if (this.closed) return;
    this.close();
    this.events.failed(error);
  }

  private async describe(
    description: RTCSessionDescriptionInit
  ): Promise<string> {
    const { connection } = this;
    const gathered = new Promise<void>((resolve) => {
      const timer = setTimeout(resolve, GATHER_TIMEOUT_MS);
      connection.addEventListener('icegatheringstatechange', () => {
        if (connection.iceGatheringState !== 'complete') return;
        clearTimeout(timer);
        resolve();
      });
    });
    await connection.setLocalDescription(description);
    await gathered;
    return packSignal(connection.localDescription?.sdp ?? '');
  }

  private watch(channel: RTCDataChannel): void {
    channel.binaryType = 'arraybuffer';
    const open = () => {
      if (this.opened || this.closed) return;
      this.opened = true;
      clearTimeout(this.timer);
      this.events.connected(channel);
    };
    channel.addEventListener('message', ({ data }) => {
      open();
      this.events.message(data);
    });
    channel.addEventListener('close', () => this.fail('lost'));
    channel.addEventListener('open', open);
    if (channel.readyState === 'open') open();
  }
}
