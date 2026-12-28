import type { RepoSource_t } from './repository.types';

/** Los archivos de la carpeta .git, solo de lectura. */
export interface GitFiles_t {
  get(path: string): Promise<File | null>;
  /** Los nombres de lo que hay dentro de una carpeta. */
  list(path: string): Promise<string[]>;
}

/** Busca .git en la carpeta elegida, que también puede ser la propia .git. */
export async function findGit(
  source: RepoSource_t
): Promise<GitFiles_t | null> {
  const files = Array.isArray(source) ? fromList(source) : fromHandle(source);
  for (const prefix of ['.git/', '']) {
    if (!(await files.get(`${prefix}HEAD`))) continue;
    if (!(await files.list(`${prefix}objects`)).length) continue;
    return {
      get: (path) => files.get(prefix + path),
      list: (path) => files.list(prefix + path)
    };
  }
  return null;
}

function fromList(list: [string, File][]): GitFiles_t {
  const files = new Map(list);
  const folders = new Map<string, Set<string>>();
  for (const [path] of list) {
    const parts = path.split('/');
    for (let i = 1; i < parts.length; i++) {
      const folder = parts.slice(0, i).join('/');
      const names = folders.get(folder) ?? new Set();
      folders.set(folder, names.add(parts[i]));
    }
  }
  return {
    get: async (path) => files.get(path) ?? null,
    list: async (path) => [...(folders.get(path) ?? [])]
  };
}

function fromHandle(root: FileSystemDirectoryHandle): GitFiles_t {
  const folders = new Map<string, Promise<FileSystemDirectoryHandle | null>>();
  const folder = (path: string): Promise<FileSystemDirectoryHandle | null> => {
    if (!path) return Promise.resolve(root);
    let handle = folders.get(path);
    if (!handle) {
      const [parent, name] = split(path);
      handle = folder(parent).then((from) =>
        from ? orNull(from.getDirectoryHandle(name)) : null
      );
      folders.set(path, handle);
    }
    return handle;
  };
  return {
    async get(path) {
      const [parent, name] = split(path);
      const from = await folder(parent);
      const handle = from && (await orNull(from.getFileHandle(name)));
      return handle ? handle.getFile() : null;
    },
    async list(path) {
      const from = await folder(path);
      const names: string[] = [];
      if (from) for await (const name of from.keys()) names.push(name);
      return names;
    }
  };
}

function split(path: string): [parent: string, name: string] {
  const at = path.lastIndexOf('/');
  return [path.slice(0, Math.max(at, 0)), path.slice(at + 1)];
}

/** null si no existe o si no es lo que se esperaba (un archivo o una carpeta). */
async function orNull<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (error) {
    const { name } = error as DOMException;
    if (name === 'NotFoundError' || name === 'TypeMismatchError') return null;
    throw error;
  }
}
