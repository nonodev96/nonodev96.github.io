import { crc32, hmacSha256, md5, sha, toHex } from './hash';

/** Error con un mensaje propio en la interfaz; el resto usa el genérico. */
export class EncoderError extends Error {
  readonly code: 'key' | 'tooLong';

  constructor(code: 'key' | 'tooLong') {
    super(code);
    this.code = code;
  }
}

export interface Options_t {
  /** Clave de Vigenère, XOR y HMAC. */
  key: string;
  /** Desplazamiento de César. */
  shift: number;
}

type Run_t = (text: string, options: Options_t) => string;

/**
 * Un algoritmo puede codificar y decodificar, solo decodificar (JWT) o solo
 * calcular un resumen (`encode` o `digest`, según sea síncrono o no).
 */
export interface Algorithm_t {
  encode?: Run_t;
  decode?: Run_t;
  digest?: (text: string, options: Options_t) => Promise<string>;
  option?: keyof Options_t;
  /** No sirve para proteger información: la interfaz lo avisa. */
  weak?: boolean;
}

const toBytes = (text: string) => new TextEncoder().encode(text);

/** Lanza un error si los bytes no son UTF-8 válido. */
const toText = (bytes: Uint8Array) =>
  new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);

function invalid(): never {
  throw new Error('invalid input');
}

/* --------------------------------------------------------------- bases */

function encodeBase64(text: string): string {
  let binary = '';
  for (const byte of toBytes(text)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Acepta indistintamente las dos variantes de Base64. */
function decodeBase64(text: string): string {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return toText(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
}

const encodeBase64Url: Run_t = (text) =>
  encodeBase64(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function encodeBase32(text: string): string {
  let output = '';
  let buffer = 0;
  let bits = 0;
  for (const byte of toBytes(text)) {
    buffer = ((buffer & 31) << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      output += BASE32[(buffer >> bits) & 31];
    }
  }
  if (bits) output += BASE32[(buffer << (5 - bits)) & 31];
  return output.padEnd(Math.ceil(output.length / 8) * 8, '=');
}

function decodeBase32(text: string): string {
  const input = text.replace(/\s/g, '').replace(/=+$/, '').toUpperCase();
  if ([1, 3, 6].includes(input.length % 8)) invalid();
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of input) {
    const value = BASE32.indexOf(char);
    if (value < 0) invalid();
    buffer = ((buffer & 255) << 5) | value;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  return toText(Uint8Array.from(bytes));
}

const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

/** El coste de Base58 crece con el cuadrado de la entrada. */
const BASE58_MAX = 5000;

/** Cambia de base un número en dígitos, conservando los ceros iniciales. */
function convertBase(input: ArrayLike<number>, from: number, to: number) {
  let zeros = 0;
  while (zeros < input.length && input[zeros] === 0) zeros++;
  const digits: number[] = [];
  for (let i = zeros; i < input.length; i++) {
    let carry = input[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] * from;
      digits[j] = carry % to;
      carry = Math.floor(carry / to);
    }
    while (carry) {
      digits.push(carry % to);
      carry = Math.floor(carry / to);
    }
  }
  return [...new Array<number>(zeros).fill(0), ...digits.reverse()];
}

function encodeBase58(text: string): string {
  const bytes = toBytes(text);
  if (bytes.length > BASE58_MAX) throw new EncoderError('tooLong');
  return convertBase(bytes, 256, 58)
    .map((digit) => BASE58[digit])
    .join('');
}

function decodeBase58(text: string): string {
  const input = text.replace(/\s/g, '');
  if (input.length > BASE58_MAX * 1.4) throw new EncoderError('tooLong');
  const digits = Array.from(input, (char) => {
    const value = BASE58.indexOf(char);
    return value < 0 ? invalid() : value;
  });
  return toText(Uint8Array.from(convertBase(digits, 58, 256)));
}

function encodeAscii85(text: string): string {
  const bytes = toBytes(text);
  let output = '';
  for (let i = 0; i < bytes.length; i += 4) {
    const size = Math.min(4, bytes.length - i);
    let value = 0;
    for (let j = 0; j < 4; j++) value = value * 256 + (bytes[i + j] ?? 0);
    if (value === 0 && size === 4) {
      output += 'z';
      continue;
    }
    let group = '';
    for (let j = 0; j < 5; j++) {
      group = String.fromCharCode(33 + (value % 85)) + group;
      value = Math.floor(value / 85);
    }
    output += group.slice(0, size + 1);
  }
  return output;
}

/** Admite los delimitadores `<~` y `~>` de Adobe. */
function decodeAscii85(text: string): string {
  const input = text
    .replace(/\s/g, '')
    .replace(/^<~/, '')
    .replace(/~>$/, '');
  const bytes: number[] = [];
  let i = 0;
  while (i < input.length) {
    if (input[i] === 'z') {
      bytes.push(0, 0, 0, 0);
      i++;
      continue;
    }
    const group = input.slice(i, i + 5);
    if (group.length < 2 || !/^[!-u]+$/.test(group)) invalid();
    let value = 0;
    for (const char of group.padEnd(5, 'u')) {
      value = value * 85 + char.charCodeAt(0) - 33;
    }
    if (value >= 2 ** 32) invalid();
    for (let j = 0; j < group.length - 1; j++) {
      bytes.push(Math.floor(value / 256 ** (3 - j)) % 256);
    }
    i += 5;
  }
  return toText(Uint8Array.from(bytes));
}

/** Admite separadores y los prefijos `0x` y `\x`. */
function hexToBytes(text: string): Uint8Array {
  const input = text.replace(/0x|\\x|[\s,:-]/gi, '');
  if (input.length % 2 || /[^\da-f]/i.test(input)) invalid();
  return Uint8Array.from(input.match(/../g) ?? [], (pair) =>
    Number.parseInt(pair, 16)
  );
}

/** Un número por byte, separados por espacios. */
function byteList(
  radix: number,
  width: number
): Pick<Algorithm_t, 'encode' | 'decode'> {
  const digits = new RegExp(`^[0-${Math.min(radix, 10) - 1}]+$`);
  return {
    encode: (text) =>
      Array.from(toBytes(text), (b) =>
        b.toString(radix).padStart(width, '0')
      ).join(' '),
    decode: (text) => {
      let parts = text.split(/[\s,]+/).filter(Boolean);
      // Sin separadores: se corta en grupos del ancho de un byte.
      if (width && parts.length === 1 && parts[0].length % width === 0) {
        parts = parts[0].match(new RegExp(`.{${width}}`, 'g')) ?? [];
      }
      const bytes = parts.map((part) => {
        const value = digits.test(part) ? Number.parseInt(part, radix) : 256;
        return value > 255 ? invalid() : value;
      });
      return toText(Uint8Array.from(bytes));
    }
  };
}

/* ---------------------------------------------------------- web y texto */

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\'': '&#39;'
};

/** El navegador resuelve las entidades, así que valen todas las de HTML. */
function decodeHtml(text: string): string {
  const element = document.createElement('textarea');
  const cache = new Map<string, string>();
  return text.replace(/&(?:#\d+|#x[\da-f]+|[a-z][\da-z]*);/gi, (entity) => {
    let value = cache.get(entity);
    if (value === undefined) {
      element.innerHTML = entity;
      value = element.value;
      cache.set(entity, value);
    }
    return value;
  });
}

const ESCAPES: Record<string, string> = {
  n: '\n',
  r: '\r',
  t: '\t',
  b: '\b',
  f: '\f',
  v: '\v',
  '0': '\0',
  '\\': '\\',
  '"': '"',
  '\'': '\'',
  '/': '/'
};

/** Como una cadena de JavaScript o JSON, sin las comillas. */
function encodeUnicode(text: string): string {
  return text.replace(/[^ -[\]-~]/g, (char) => {
    if (char === '\\') return '\\\\';
    if (char === '\n') return '\\n';
    if (char === '\r') return '\\r';
    if (char === '\t') return '\\t';
    return `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`;
  });
}

function decodeUnicode(text: string): string {
  return text.replace(
    /\\(?:u\{([\da-f]{1,6})\}|u([\da-f]{4})|x([\da-f]{2})|([^]?))/gi,
    (_, point, unit, byte, char) => {
      const hex = point ?? unit ?? byte;
      // fromCodePoint lanza un error por encima de U+10FFFF.
      if (hex) return String.fromCodePoint(Number.parseInt(hex, 16));
      return ESCAPES[char] ?? invalid();
    }
  );
}

/** Cabecera y contenido de un JWT. No comprueba la firma. */
function decodeJwt(text: string): string {
  const parts = text
    .trim()
    .replace(/^Bearer\s+/i, '')
    .split('.');
  if (parts.length !== 3) invalid();
  const [header, payload] = parts
    .slice(0, 2)
    .map((part) => JSON.parse(decodeBase64(part)));
  return JSON.stringify({ header, payload }, null, 2);
}

const MORSE: Record<string, string> = Object.fromEntries(
  (
    'A.- B-... C-.-. D-.. E. F..-. G--. H.... I.. J.--- K-.- L.-.. M-- N-. ' +
    'O--- P.--. Q--.- R.-. S... T- U..- V...- W.-- X-..- Y-.-- Z--.. Ñ--.-- ' +
    '0----- 1.---- 2..--- 3...-- 4....- 5..... 6-.... 7--... 8---.. 9----. ' +
    ',--..-- ?..--.. ¿..-.- !-.-.-- ¡--...- /-..-. (-.--. )-.--.- &.-... ' +
    ':---... ;-.-.-. =-...- +.-.-. _..--.- ".-..-. $...-..- @.--.-. ' +
    '\'.----. ..-.-.- --....-'
  )
    .split(' ')
    .map((entry) => [entry[0], entry.slice(1)])
);
const MORSE_DECODE = new Map(
  Object.entries(MORSE).map(([char, code]) => [code, char])
);

function encodeMorse(text: string): string {
  // Se quitan las tildes, pero la Ñ tiene código propio.
  const plain = text
    .toUpperCase()
    .normalize('NFD')
    .replace(/N\u0303/g, 'Ñ')
    .replace(/[\u0300-\u036f]/g, '');
  return plain
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      Array.from(word, (char) => MORSE[char] ?? invalid()).join(' ')
    )
    .join(' / ');
}

function decodeMorse(text: string): string {
  return text
    .replace(/[·•]/g, '.')
    .replace(/[−–—_]/g, '-')
    .trim()
    .split(/\s*[/|\n]\s*/)
    .map((word) =>
      word
        .split(/\s+/)
        .filter(Boolean)
        .map((code) => MORSE_DECODE.get(code) ?? invalid())
        .join('')
    )
    .join(' ');
}

/* ---------------------------------------------------- cifrados clásicos */

/** Desplaza las letras de la A a la Z; lo demás se queda igual. */
function shiftLetters(text: string, next: () => number): string {
  return text.replace(/[a-z]/gi, (char) => {
    const base = char <= 'Z' ? 65 : 97;
    const moved = (char.charCodeAt(0) - base + next()) % 26;
    return String.fromCharCode(base + ((moved + 26) % 26));
  });
}

const rot13: Run_t = (text) => shiftLetters(text, () => 13);

const rot47: Run_t = (text) =>
  text.replace(/[!-~]/g, (char) =>
    String.fromCharCode(33 + ((char.charCodeAt(0) - 33 + 47) % 94))
  );

const atbash: Run_t = (text) =>
  text.replace(/[a-z]/gi, (char) =>
    String.fromCharCode((char <= 'Z' ? 155 : 219) - char.charCodeAt(0))
  );

function vigenere(text: string, key: string, sign: 1 | -1): string {
  const shifts = Array.from(
    key
      .normalize('NFD')
      .toUpperCase()
      .replace(/[^A-Z]/g, ''),
    (char) => sign * (char.charCodeAt(0) - 65)
  );
  if (!shifts.length) throw new EncoderError('key');
  let i = 0;
  return shiftLetters(text, () => shifts[i++ % shifts.length]);
}

function xor(bytes: Uint8Array, key: string): Uint8Array {
  const secret = toBytes(key);
  if (!secret.length) throw new EncoderError('key');
  return bytes.map((byte, i) => byte ^ secret[i % secret.length]);
}

/* ------------------------------------------------------------- catálogo */

/** Los nombres están en `tools.i18n.ts`. */
const algorithms = {
  base64: { encode: encodeBase64, decode: decodeBase64 },
  base64url: { encode: encodeBase64Url, decode: decodeBase64 },
  base32: { encode: encodeBase32, decode: decodeBase32 },
  base58: { encode: encodeBase58, decode: decodeBase58 },
  ascii85: { encode: encodeAscii85, decode: decodeAscii85 },
  hex: {
    encode: (text) => toHex(toBytes(text)),
    decode: (text) => toText(hexToBytes(text))
  },
  binary: byteList(2, 8),
  octal: byteList(8, 3),
  decimal: byteList(10, 0),
  url: {
    encode: (text) => encodeURIComponent(text),
    decode: (text) => decodeURIComponent(text)
  },
  html: {
    encode: (text) => text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]),
    decode: decodeHtml
  },
  unicode: { encode: encodeUnicode, decode: decodeUnicode },
  jwt: { decode: decodeJwt },
  morse: { encode: encodeMorse, decode: decodeMorse },
  caesar: {
    encode: (text, { shift }) => shiftLetters(text, () => shift % 26),
    decode: (text, { shift }) => shiftLetters(text, () => -shift % 26),
    option: 'shift',
    weak: true
  },
  rot13: { encode: rot13, decode: rot13, weak: true },
  rot47: { encode: rot47, decode: rot47, weak: true },
  atbash: { encode: atbash, decode: atbash, weak: true },
  vigenere: {
    encode: (text, { key }) => vigenere(text, key, 1),
    decode: (text, { key }) => vigenere(text, key, -1),
    option: 'key',
    weak: true
  },
  xor: {
    encode: (text, { key }) => toHex(xor(toBytes(text), key)),
    decode: (text, { key }) => toText(xor(hexToBytes(text), key)),
    option: 'key',
    weak: true
  },
  md5: { encode: (text) => md5(toBytes(text)), weak: true },
  sha1: { digest: (text) => sha(text, 'SHA-1'), weak: true },
  sha256: { digest: (text) => sha(text, 'SHA-256') },
  sha384: { digest: (text) => sha(text, 'SHA-384') },
  sha512: { digest: (text) => sha(text, 'SHA-512') },
  hmac: {
    digest: async (text, { key }) => {
      if (!key) throw new EncoderError('key');
      return hmacSha256(text, key);
    },
    option: 'key'
  },
  crc32: { encode: (text) => crc32(toBytes(text)), weak: true }
} satisfies Record<string, Algorithm_t>;

export type AlgorithmKey_t = keyof typeof algorithms;

export const ALGORITHMS: Record<AlgorithmKey_t, Algorithm_t> = algorithms;

/** Orden y grupos del desplegable. */
export const GROUPS = [
  {
    key: 'bases',
    items: [
      'base64',
      'base64url',
      'base32',
      'base58',
      'ascii85',
      'hex',
      'binary',
      'octal',
      'decimal'
    ]
  },
  { key: 'text', items: ['url', 'html', 'unicode', 'jwt', 'morse'] },
  {
    key: 'ciphers',
    items: ['caesar', 'rot13', 'rot47', 'atbash', 'vigenere', 'xor']
  },
  {
    key: 'hashes',
    items: ['md5', 'sha1', 'sha256', 'sha384', 'sha512', 'hmac', 'crc32']
  }
] as const satisfies readonly {
  key: string;
  items: readonly AlgorithmKey_t[];
}[];
