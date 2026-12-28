/** Manda y recibe archivos por un canal ya abierto. */

export interface Incoming_t {
  id: number;
  name: string;
  size: number;
}

export interface TransferEvents_t {
  incoming(file: Incoming_t): void;
  progress(id: number, bytes: number): void;
  received(id: number, file: Blob): void;
  /** El otro dispositivo no ha podido terminar de mandarlo. */
  cancelled(id: number): void;
}

type Message_t =
  | ({ type: 'file'; mime: string } & Incoming_t)
  | { type: 'received'; id: number }
  | { type: 'cancel'; id: number };

/** 64 KB es lo que admiten todos los navegadores en un mensaje. */
const CHUNK = 64 * 1024;
/** Lo que se lee del disco de una vez, y cada cuánto se junta lo recibido. */
const BLOCK = 64 * CHUNK;
const MAX_BUFFERED = 8 * 1024 * 1024;

export class Transfer {
  private nextId = 1;
  /** Los envíos que esperan a que el otro confirme que ha llegado todo. */
  private readonly pending = new Map<number, (delivered: boolean) => void>();
  private current?: {
    id: number;
    size: number;
    mime: string;
    bytes: number;
    parts: BlobPart[];
    /** Bytes recibidos que aún están en trozos sueltos. */
    loose: number;
  };

  constructor(
    private readonly channel: RTCDataChannel,
    private readonly events: TransferEvents_t
  ) {}

  /** Devuelve si ha llegado entero. Hay que mandarlos de uno en uno. */
  async send(file: File, progress: (bytes: number) => void): Promise<boolean> {
    const { channel } = this;
    if (channel.readyState !== 'open') return false;
    const id = this.nextId++;
    const delivered = new Promise<boolean>((resolve) =>
      this.pending.set(id, resolve)
    );
    this.post({
      type: 'file',
      id,
      name: file.name,
      size: file.size,
      mime: file.type
    });
    try {
      for (let start = 0; start < file.size; start += BLOCK) {
        const block = await file.slice(start, start + BLOCK).arrayBuffer();
        for (let offset = 0; offset < block.byteLength; offset += CHUNK) {
          await this.drain();
          if (channel.readyState !== 'open') return false;
          channel.send(block.slice(offset, offset + CHUNK));
          progress(start + Math.min(offset + CHUNK, block.byteLength));
        }
      }
    } catch {
      // El archivo se ha borrado o cambiado mientras se leía.
      this.pending.delete(id);
      this.post({ type: 'cancel', id });
      return false;
    }
    return delivered;
  }

  receive(data: string | ArrayBuffer): void {
    if (typeof data !== 'string') {
      this.append(data);
      return;
    }
    const message = JSON.parse(data) as Message_t;
    switch (message.type) {
      case 'file': {
        const { id, name, size, mime } = message;
        this.current = { id, size, mime, bytes: 0, parts: [], loose: 0 };
        this.events.incoming({ id, name, size });
        if (!size) this.finish();
        break;
      }
      case 'received':
        this.pending.get(message.id)?.(true);
        this.pending.delete(message.id);
        break;
      case 'cancel':
        this.current = undefined;
        this.events.cancelled(message.id);
        break;
    }
  }

  /** Da por perdido lo que estaba a medias. */
  stop(): void {
    this.current = undefined;
    for (const resolve of this.pending.values()) resolve(false);
    this.pending.clear();
  }

  private post(message: Message_t): void {
    if (this.channel.readyState === 'open')
      this.channel.send(JSON.stringify(message));
  }

  /** Espera si hay demasiado por salir, para no llenar la memoria. */
  private async drain(): Promise<void> {
    const { channel } = this;
    if (channel.bufferedAmount < MAX_BUFFERED) return;
    channel.bufferedAmountLowThreshold = MAX_BUFFERED / 2;
    await new Promise<void>((resolve) => {
      const done = () => {
        channel.removeEventListener('bufferedamountlow', done);
        channel.removeEventListener('close', done);
        clearInterval(timer);
        resolve();
      };
      // Al cerrar la conexión desde este lado no siempre llega el evento.
      const timer = setInterval(
        () => channel.readyState !== 'open' && done(),
        500
      );
      channel.addEventListener('bufferedamountlow', done);
      channel.addEventListener('close', done);
    });
  }

  private append(data: ArrayBuffer): void {
    const file = this.current;
    if (!file) return;
    file.parts.push(data);
    file.bytes += data.byteLength;
    file.loose += data.byteLength;
    // Un Blob puede ir al disco; los trozos sueltos se quedan en la memoria.
    if (file.loose >= BLOCK) {
      file.parts = [new Blob(file.parts)];
      file.loose = 0;
    }
    this.events.progress(file.id, file.bytes);
    if (file.bytes >= file.size) this.finish();
  }

  private finish(): void {
    const file = this.current;
    if (!file) return;
    this.current = undefined;
    this.events.received(file.id, new Blob(file.parts, { type: file.mime }));
    this.post({ type: 'received', id: file.id });
  }
}
