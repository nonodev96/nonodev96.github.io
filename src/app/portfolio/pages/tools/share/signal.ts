/**
 * Lo que un dispositivo tiene que contarle al otro para conectarse, en unos 200
 * caracteres: la descripción completa (SDP) ocupa cinco veces más y daría un QR
 * difícil de leer.
 */
interface Signal_t {
  /** Huella SHA-256 del certificado: 32 bytes. */
  fingerprint: Uint8Array;
  ufrag: string;
  pwd: string;
  candidates: { address: string; port: number }[];
}

const VERSION = 1;
/** Un ordenador con redes virtuales da muchas direcciones, y cada una alarga el código. */
const MAX_CANDIDATES = 8;
const ICE_CHARS = /^[A-Za-z0-9+/]{4,255}$/;
const MDNS =
  /^([\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12})\.local$/i;
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

const enum Kind {
  Mdns,
  Ipv4,
  Ipv6
}

const fromHex = (text: string) =>
  Uint8Array.from(text.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
const toHex = (bytes: Uint8Array) =>
  Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

/** Las direcciones IPv6 abrevian con «::» los grupos a cero. */
function ipv6Bytes(address: string): Uint8Array {
  const [head, tail] = address
    .split('::')
    .map((half) => half.split(':').filter(Boolean));
  const zeros = Array(8 - head.length - (tail?.length ?? 0)).fill('0');
  return fromHex(
    [...head, ...zeros, ...(tail ?? [])]
      .map((group) => group.padStart(4, '0'))
      .join('')
  );
}

function addressBytes(address: string): number[] | null {
  const mdns = MDNS.exec(address);
  if (mdns) return [Kind.Mdns, ...fromHex(mdns[1].replaceAll('-', ''))];
  if (IPV4.test(address)) return [Kind.Ipv4, ...address.split('.').map(Number)];
  if (address.includes(':') && !address.includes('.'))
    return [Kind.Ipv6, ...ipv6Bytes(address)];
  return null;
}

/** Resume una descripción ya completa, con sus direcciones. */
export function packSignal(sdp: string): string {
  const value = (name: string) =>
    new RegExp(`^a=${name}:(.+?)\\s*$`, 'm').exec(sdp)?.[1] ?? '';
  const fingerprint = fromHex(
    value('fingerprint')
      .replace(/^sha-256 /i, '')
      .replaceAll(':', '')
  );
  if (fingerprint.length !== 32) throw new Error('fingerprint');
  const text = (part: string) => [
    part.length,
    ...new TextEncoder().encode(part)
  ];
  const candidates = [
    ...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)
  ]
    .flatMap(([, address, port]) => {
      const bytes = addressBytes(address);
      return bytes ? [[...bytes, Number(port) >> 8, Number(port) & 255]] : [];
    })
    .slice(0, MAX_CANDIDATES);
  if (!candidates.length) throw new Error('candidates');
  const bytes = [
    VERSION,
    ...fingerprint,
    ...text(value('ice-ufrag')),
    ...text(value('ice-pwd')),
    ...candidates.flat()
  ];
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

/** Lee lo que ha escrito packSignal(). Lanza un error si no es válido. */
function unpack(packed: string): Signal_t {
  const bytes = Uint8Array.from(
    atob(packed.replaceAll('-', '+').replaceAll('_', '/')),
    (char) => char.charCodeAt(0)
  );
  let at = 0;
  const take = (length: number) => {
    if (at + length > bytes.length) throw new Error('short');
    at += length;
    return bytes.subarray(at - length, at);
  };
  const text = () => {
    const part = new TextDecoder().decode(take(take(1)[0]));
    // Va dentro de la descripción: no puede llevar saltos de línea.
    if (!ICE_CHARS.test(part)) throw new Error('text');
    return part;
  };
  if (take(1)[0] !== VERSION) throw new Error('version');
  const fingerprint = take(32);
  const ufrag = text();
  const pwd = text();
  const candidates: Signal_t['candidates'] = [];
  while (at < bytes.length) {
    const kind = take(1)[0];
    let address: string;
    if (kind === Kind.Ipv4) address = take(4).join('.');
    else if (kind === Kind.Ipv6)
      address = toHex(take(16)).replace(/.{4}(?!$)/g, '$&:');
    else if (kind === Kind.Mdns) {
      address = `${toHex(take(16)).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5')}.local`;
    } else throw new Error('kind');
    const [high, low] = take(2);
    candidates.push({ address, port: high * 256 + low });
  }
  return { fingerprint, ufrag, pwd, candidates };
}

/** La descripción que entiende el navegador, rehecha a partir del resumen. */
export function unpackSignal(
  packed: string,
  type: 'offer' | 'answer'
): RTCSessionDescriptionInit {
  const { fingerprint, ufrag, pwd, candidates } = unpack(packed);
  const lines = [
    'v=0',
    'o=- 1 1 IN IP4 127.0.0.1',
    's=-',
    't=0 0',
    'a=group:BUNDLE 0',
    'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
    'c=IN IP4 0.0.0.0',
    ...candidates.map(
      ({ address, port }, i) =>
        `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${address} ${port} typ host`
    ),
    `a=ice-ufrag:${ufrag}`,
    `a=ice-pwd:${pwd}`,
    `a=fingerprint:sha-256 ${toHex(fingerprint)
      .toUpperCase()
      .replace(/..(?!$)/g, '$&:')}`,
    `a=setup:${type === 'offer' ? 'actpass' : 'active'}`,
    'a=mid:0',
    'a=sctp-port:5000',
    'a=max-message-size:262144'
  ];
  return { type, sdp: `${lines.join('\r\n')}\r\n` };
}
