import { encode } from 'uqr';

export type QrEcc_t = 'L' | 'M' | 'Q' | 'H';
export type WifiSecurity_t = 'WPA' | 'WEP' | 'nopass';

export interface Wifi_t {
  ssid: string;
  security: WifiSecurity_t;
  password: string;
  hidden: boolean;
}

/** Margen en blanco que pide el estándar, en módulos. */
const QUIET_ZONE = 4;

/** Texto que entienden las cámaras de Android e iOS para unirse a una WiFi. */
export function wifiText({ ssid, security, password, hidden }: Wifi_t): string {
  const escape = (s: string) => s.replace(/[\\;,:"]/g, '\\$&');
  return [
    `WIFI:T:${security}`,
    `S:${escape(ssid)}`,
    ...(security === 'nopass' ? [] : [`P:${escape(password)}`]),
    ...(hidden ? ['H:true'] : [])
  ]
    .join(';')
    .concat(';;');
}

/** Matriz del QR con su margen; null si el texto no cabe. */
export function qrMatrix(text: string, ecc: QrEcc_t): boolean[][] | null {
  try {
    return encode(text, { ecc, border: QUIET_ZONE }).data;
  } catch {
    return null;
  }
}

/** Trazado SVG de los módulos oscuros, uniendo los contiguos de cada fila. */
export function qrPath(matrix: boolean[][]): string {
  let path = '';
  matrix.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (!row[x]) continue;
      const start = x;
      while (row[x + 1]) x++;
      const width = x - start + 1;
      path += `M${start} ${y}h${width}v1h-${width}z`;
    }
  });
  return path;
}

export function qrSvg(
  matrix: boolean[][],
  dark: string,
  light: string
): string {
  const size = matrix.length;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="1024" height="1024" shape-rendering="crispEdges"><path fill="${light}" d="M0 0h${size}v${size}H0z"/><path fill="${dark}" d="${qrPath(matrix)}"/></svg>`;
}

/** PNG de unos 1024 px, con un número entero de píxeles por módulo. */
export function qrPng(
  matrix: boolean[][],
  dark: string,
  light: string
): Promise<Blob | null> {
  const scale = Math.ceil(1024 / matrix.length);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = matrix.length * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = dark;
  matrix.forEach((row, y) =>
    row.forEach((on, x) => {
      if (on) ctx.fillRect(x * scale, y * scale, scale, scale);
    })
  );
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
