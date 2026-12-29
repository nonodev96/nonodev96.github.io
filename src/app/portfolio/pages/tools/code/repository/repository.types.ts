/** A: añadido; M: cambiado; D: borrado. Un cambio de nombre es un D y un A. */
export type Change_t = 'A' | 'M' | 'D';

export interface RepoCommit_t {
  sha: string;
  /** Primera línea del mensaje. */
  title: string;
  author: string;
  /** En segundos. */
  time: number;
  /** Las fusiones no traen archivos, igual que en `git log`. */
  files: [change: Change_t, path: string][];
  /**
   * Archivos que aparecen o desaparecen sin ser un cambio de su autor: al juntar dos
   * ramas, o los que ya había si no se lee la historia entera. Van antes que `files`.
   */
  fixes?: [change: Change_t, path: string][];
}

export interface Repo_t {
  name: string;
  /** Del más antiguo al más nuevo. Pueden faltar los más antiguos. */
  commits: RepoCommit_t[];
  /** Cuántos tiene en total; null si no se sabe, como en un clon con --depth. */
  total: number | null;
  /** La fecha del primero de todos, en segundos. */
  since: number | null;
  /** Desde qué commit se sabe qué archivos cambian. */
  filesFrom: number;
  /** Los archivos que tiene ahora. */
  files: string[];
  /** Dueño y nombre, si está en GitHub. */
  github: string | null;
  branch: string | null;
  /**
   * Mira qué archivos cambian en otra tanda de commits más antiguos, y devuelve el
   * repositorio con ellos. Solo en GitHub, y si quedan.
   */
  older?: (onProgress: Progress_t) => Promise<Repo_t>;
  /**
   * Mira qué archivos había en unos cuantos momentos, para que se vea crecer desde el
   * principio con pocas peticiones. Solo en GitHub, y si hace falta.
   */
  outline?: () => Promise<Repo_t>;
  /** Mira los archivos de todos los que faltan. Solo si quedan peticiones para ello. */
  rest?: (onProgress: Progress_t) => Promise<Repo_t>;
  /** Si `rest` tarda tanto que conviene enseñar antes `outline`. */
  isLong?: boolean;
  /** Los commits anteriores a `filesFrom` llevan en `fixes` cómo crecía, más o menos. */
  isOutlined?: boolean;
}

export type Progress_t = (done: number, total: number) => void;

export type RepoErrorCode_t =
  'notRepo' | 'empty' | 'unsupported' | 'incomplete' | 'unreadable';

export class RepoError extends Error {
  constructor(readonly code: RepoErrorCode_t) {
    super(code);
  }
}

/** Lo que se le pasa al trabajador: una carpeta o la lista de sus archivos. */
export type RepoSource_t =
  FileSystemDirectoryHandle | [path: string, file: File][];

export type RepoMessage_t =
  | { kind: 'progress'; done: number; total: number }
  | { kind: 'done'; repo: Repo_t }
  | { kind: 'error'; code: RepoErrorCode_t };
