/** Lo común a las dos formas de conectar los dispositivos: qr-link.ts y peer-link.ts. */

export type LinkError_t =
  'local' | 'code' | 'server' | 'missing' | 'direct' | 'lost';

export interface LinkEvents_t {
  /** El canal está abierto y el otro extremo es quien tiene que ser. */
  connected(channel: RTCDataChannel): void;
  message(data: string | ArrayBuffer): void;
  failed(error: LinkError_t): void;
}

export const CONNECT_TIMEOUT_MS = 20_000;
