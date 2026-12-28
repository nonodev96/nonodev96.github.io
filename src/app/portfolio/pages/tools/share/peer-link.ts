import type { DataConnection, Peer } from 'peerjs';

import {
  CONNECT_TIMEOUT_MS,
  type LinkError_t,
  type LinkEvents_t
} from './link';

type Role_t = 'host' | 'guest';

/** Sin I, L, O, 0 ni 1, que se confunden al copiarlo a mano. */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 8;
const CODE_RE = new RegExp(`^[${ALPHABET}]{${CODE_LENGTH}}$`);

/** Sin servidores TURN: o van directos o no van. */
const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

export function createCode(): string {
  let code = '';
  while (code.length < CODE_LENGTH) {
    const [byte] = crypto.getRandomValues(new Uint8Array(1));
    // Los últimos valores harían más probables las primeras letras.
    if (byte < 256 - (256 % ALPHABET.length))
      code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}

/** El código sin espacios ni guiones; vacío si no es válido. */
export function parseCode(text: string): string {
  const code = text.toUpperCase().replace(/[\s-]/g, '');
  return CODE_RE.test(code) ? code : '';
}

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/**
 * Del código salen el identificador público de la sala y la clave con la que los
 * dos demuestran que lo conocen. PBKDF2 hace lento probar códigos.
 */
async function derive(code: string): Promise<{ id: string; key: CryptoKey }> {
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey(
    'raw',
    encoder.encode(code),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        hash: 'SHA-256',
        salt: encoder.encode('nonodev96.github.io/share'),
        iterations: 300_000
      },
      material,
      384
    )
  );
  const key = await crypto.subtle.importKey(
    'raw',
    bits.slice(16),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return { id: `nn-${hex(bits.slice(0, 16))}`, key };
}

const fingerprint = (description: RTCSessionDescription | null) =>
  /^a=fingerprint:(.+)$/m
    .exec(description?.sdp ?? '')?.[1]
    .trim()
    .toUpperCase() ?? '';

/**
 * Conecta dos dispositivos con un solo código, a través del servidor público de
 * PeerJS. El servidor solo los pone en contacto: recibe un identificador derivado
 * del código, nunca el código ni los archivos.
 */
export class PeerLink {
  private peer?: Peer;
  private key!: CryptoKey;
  /** La conexión con el otro, una vez comprobado que conoce el código. */
  private owner?: DataConnection;
  private closed = false;
  private timer?: ReturnType<typeof setTimeout>;

  constructor(
    private readonly role: Role_t,
    private readonly events: LinkEvents_t
  ) {}

  /** `waiting` avisa de que la sala está abierta y espera al otro dispositivo. */
  async open(code: string, waiting?: () => void): Promise<void> {
    try {
      const [{ Peer }, { id, key }] = await Promise.all([
        import('peerjs'),
        derive(code)
      ]);
      if (this.closed) return;
      this.key = key;
      const host = this.role === 'host';
      const ownId = host
        ? id
        : `nn-${hex(crypto.getRandomValues(new Uint8Array(16)))}`;
      const peer = new Peer(ownId, { config: { iceServers: ICE_SERVERS } });
      this.peer = peer;
      peer.on('error', ({ type }) => {
        if (this.owner || type === 'webrtc') return;
        this.fail(type === 'peer-unavailable' ? 'missing' : 'server');
      });
      if (host) {
        peer.on('connection', (connection) => this.attach(connection));
        peer.on('open', () => waiting?.());
      } else {
        this.timer = setTimeout(
          () => this.fail(peer.open ? 'direct' : 'server'),
          CONNECT_TIMEOUT_MS
        );
        peer.on('open', () =>
          this.attach(
            peer.connect(id, { serialization: 'raw', reliable: true })
          )
        );
      }
    } catch {
      // Sin conexión no se descarga PeerJS.
      this.fail('server');
    }
  }

  close(): void {
    this.closed = true;
    clearTimeout(this.timer);
    this.peer?.destroy();
  }

  private fail(error: LinkError_t): void {
    if (this.closed) return;
    this.close();
    this.events.failed(error);
  }

  private attach(connection: DataConnection): void {
    // Los mensajes se atienden de uno en uno: comprobar el primero es asíncrono y
    // detrás puede venir ya un archivo.
    let queue = Promise.resolve();
    connection.on('open', async () => {
      connection.dataChannel?.send(await this.proof(connection, this.role));
    });
    connection.on('data', (data) => {
      queue = queue.then(async () => {
        if (this.closed) return;
        if (this.owner === connection)
          this.events.message(data as string | ArrayBuffer);
        else await this.greet(connection, data);
      });
    });
    connection.on('close', () => {
      // Lo que ya ha llegado se atiende antes de darla por cerrada.
      void queue.then(() => {
        if (this.owner === connection) this.fail('lost');
        else if (this.role === 'guest') this.fail('direct');
      });
    });
  }

  /** El primer mensaje tiene que demostrar que el otro conoce el código. */
  private async greet(
    connection: DataConnection,
    data: unknown
  ): Promise<void> {
    const expected = await this.proof(
      connection,
      this.role === 'host' ? 'guest' : 'host'
    );
    if (this.closed) return;
    if (this.owner || data !== expected) {
      if (this.role === 'guest') this.fail('code');
      else connection.close();
      return;
    }
    clearTimeout(this.timer);
    this.owner = connection;
    // Ya no hace falta el servidor, y así no entra nadie más.
    this.peer?.disconnect();
    this.events.connected(connection.dataChannel);
  }

  /**
   * Firma con la clave del código las huellas de los dos extremos cifrados. Si el
   * servidor se pusiera en medio, las huellas serían otras y no coincidiría.
   */
  private async proof(
    connection: DataConnection,
    from: Role_t
  ): Promise<string> {
    const { localDescription, remoteDescription } = connection.peerConnection;
    const local = fingerprint(localDescription);
    const remote = fingerprint(remoteDescription);
    const prints = from === this.role ? [local, remote] : [remote, local];
    const text = new TextEncoder().encode([from, ...prints].join('|'));
    return hex(
      new Uint8Array(await crypto.subtle.sign('HMAC', this.key, text))
    );
  }
}
