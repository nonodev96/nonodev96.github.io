export interface RegexRequest_t {
  id: number;
  pattern: string;
  flags: string;
  text: string;
  replacement: string;
}

export interface RegexMatch_t {
  start: number;
  end: number;
  /** Con su número y su nombre, si tienen; undefined si no han participado. */
  groups: { name: string; value: string | undefined }[];
}

export interface RegexResult_t {
  id: number;
  matches: RegexMatch_t[];
  /** Todas, aunque solo se devuelvan las primeras. */
  total: number;
  replaced: string;
  /** Mensaje del navegador si la expresión no es válida. */
  error: string | null;
}
