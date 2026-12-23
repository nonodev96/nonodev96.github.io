export type Format_t = 'base64' | 'base64url' | 'url';

/** Codifica texto UTF-8. Lanza un error si el texto no se puede codificar. */
export function encodeText(text: string, format: Format_t): string {
  if (format === 'url') return encodeURIComponent(text);
  let binary = '';
  for (const byte of new TextEncoder().encode(text)) {
    binary += String.fromCharCode(byte);
  }
  const base64 = btoa(binary);
  return format === 'base64'
    ? base64
    : base64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/**
 * Decodifica a texto UTF-8. Las dos variantes de Base64 se aceptan
 * indistintamente. Lanza un error si la entrada no es válida.
 */
export function decodeText(text: string, format: Format_t): string {
  if (format === 'url') return decodeURIComponent(text);
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
}
