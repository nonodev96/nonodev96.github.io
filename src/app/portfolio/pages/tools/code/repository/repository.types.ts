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
}

export interface Repo_t {
  name: string;
  /** Del más antiguo al más nuevo. */
  commits: RepoCommit_t[];
  /** Hay commits más antiguos que no se han leído. */
  isCut: boolean;
  /** Los archivos que tiene ahora. */
  files: string[];
  /** Dueño y nombre, si está en GitHub. */
  github: string | null;
  branch: string | null;
}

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
