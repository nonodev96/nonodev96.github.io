/** Lectura y comprobación de tokens JWT (RFC 7519) con la criptografía del navegador. */
export type JwtErrorCode_t = 'parts' | 'encrypted' | 'base64' | 'json';

export class JwtError extends Error {
  constructor(
    readonly code: JwtErrorCode_t,
    /** Parte del token en la que está el fallo. */
    readonly part?: 'header' | 'payload' | 'signature'
  ) {
    super(code);
  }
}

export interface Jwt_t {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  headerJson: string;
  payloadJson: string;
  signature: Uint8Array<ArrayBuffer>;
  /** Lo que se firma: cabecera y contenido, tal como vienen. */
  signed: string;
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  if (!/^[\w-]*={0,2}$/.test(text)) throw new Error('base64');
  const binary = atob(
    text.replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/')
  );
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

export function parseJwt(text: string): Jwt_t {
  const token = text
    .trim()
    .replace(/^(?:authorization:\s*)?bearer\s+/i, '')
    .replace(/\s+/g, '');
  const parts = token.split('.');
  // Los cifrados (JWE) llevan cinco partes y no se pueden leer sin la clave.
  if (parts.length === 5) throw new JwtError('encrypted');
  if (parts.length !== 3) throw new JwtError('parts');
  const bytes = (['header', 'payload', 'signature'] as const).map((part, i) => {
    try {
      return fromBase64Url(parts[i]);
    } catch {
      throw new JwtError('base64', part);
    }
  });
  const [header, payload] = (['header', 'payload'] as const).map((part, i) => {
    try {
      const value = JSON.parse(
        new TextDecoder('utf-8', { fatal: true }).decode(bytes[i])
      );
      if (typeof value !== 'object' || !value || Array.isArray(value))
        throw new Error('object');
      return value as Record<string, unknown>;
    } catch {
      throw new JwtError('json', part);
    }
  });
  return {
    header,
    payload,
    headerJson: JSON.stringify(header, null, 2),
    payloadJson: JSON.stringify(payload, null, 2),
    signature: bytes[2],
    signed: `${parts[0]}.${parts[1]}`
  };
}

export type JwtStatus_t = 'expired' | 'early' | 'active' | 'endless';

const seconds = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

/** Si vale en este momento, por sus fechas. `now` en milisegundos. */
export function jwtStatus({ payload }: Jwt_t, now: number): JwtStatus_t {
  const expires = seconds(payload['exp']);
  const starts = seconds(payload['nbf']);
  if (expires !== null && expires * 1000 <= now) return 'expired';
  if (starts !== null && starts * 1000 > now) return 'early';
  return expires === null ? 'endless' : 'active';
}

/** La fecha de un campo como `exp`; null si no lo es o no cabe en una fecha. */
export function claimDate(value: unknown): Date | null {
  const time = seconds(value);
  if (time === null) return null;
  const date = new Date(time * 1000);
  return Number.isNaN(date.getTime()) ? null : date;
}

/* ----------------------------------------------------------------- firma */

export type KeyKind_t = 'secret' | 'public' | 'none' | 'unknown';

const CURVES: Record<string, string> = {
  ES256: 'P-256',
  ES384: 'P-384',
  ES512: 'P-521'
};

export function keyKind({ header }: Jwt_t): KeyKind_t {
  const alg = String(header['alg']);
  if (/^HS(?:256|384|512)$/.test(alg)) return 'secret';
  if (/^(?:RS|PS|ES)(?:256|384|512)$/.test(alg)) return 'public';
  return alg.toLowerCase() === 'none' ? 'none' : 'unknown';
}

/** Lanza un error si la clave no se puede leer. */
export async function verifyJwt(
  token: Jwt_t,
  key: string,
  base64Secret = false
): Promise<boolean> {
  const alg = String(token.header['alg']);
  const hash = `SHA-${alg.slice(2)}`;
  const data = new TextEncoder().encode(token.signed);
  const { subtle } = crypto;

  if (alg.startsWith('HS')) {
    const secret = base64Secret
      ? fromBase64Url(key.trim().replace(/\+/g, '-').replace(/\//g, '_'))
      : new TextEncoder().encode(key);
    const imported = await subtle.importKey(
      'raw',
      secret,
      { name: 'HMAC', hash },
      false,
      ['verify']
    );
    return subtle.verify('HMAC', imported, token.signature, data);
  }

  const family = alg.slice(0, 2);
  const algorithm =
    family === 'ES'
      ? { name: 'ECDSA', namedCurve: CURVES[alg] }
      : { name: family === 'PS' ? 'RSA-PSS' : 'RSASSA-PKCS1-v1_5', hash };
  const imported = await importPublicKey(
    key.trim(),
    algorithm,
    token.header['kid']
  );
  const params =
    family === 'ES'
      ? { name: 'ECDSA', hash }
      : { name: algorithm.name, saltLength: Number(alg.slice(2)) / 8 };
  return subtle.verify(params, imported, token.signature, data);
}

/** Una clave pública en PEM, en JWK o dentro de una lista JWKS. */
function importPublicKey(
  text: string,
  algorithm: RsaHashedImportParams | EcKeyImportParams,
  kid: unknown
): Promise<CryptoKey> {
  if (text.startsWith('{')) {
    const json = JSON.parse(text) as JsonWebKey & {
      keys?: (JsonWebKey & { kid?: string })[];
    };
    const found = json.keys
      ? (json.keys.find((item) => item.kid === kid) ?? json.keys[0])
      : json;
    // Solo lo que hace falta: «use» o «key_ops» pueden impedir importarla.
    const { kty, n, e, crv, x, y } = found;
    return crypto.subtle.importKey(
      'jwk',
      { kty, n, e, crv, x, y },
      algorithm,
      false,
      ['verify']
    );
  }
  const body =
    /-----BEGIN PUBLIC KEY-----([\s\S]+?)-----END PUBLIC KEY-----/.exec(
      text
    )?.[1];
  if (!body) throw new Error('pem');
  const bytes = Uint8Array.from(atob(body.replace(/\s/g, '')), (char) =>
    char.charCodeAt(0)
  );
  return crypto.subtle.importKey('spki', bytes, algorithm, false, ['verify']);
}
