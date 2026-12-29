/**
 * El historial de un archivo de GitHub, pedido desde el navegador. La lista de
 * commits sale de la API, que sin identificarse admite 60 peticiones por hora. Las
 * versiones salen de raw.githubusercontent.com, que no gasta de ese límite, salvo en
 * los repositorios privados: ahí no se puede usar el token. Lo que va con el sha de un
 * commit no cambia, así que se guarda en el navegador.
 */
import { recall, remember } from '../shared/github-cache';

export const API = 'https://api.github.com';
const RAW = 'https://raw.githubusercontent.com';
const TIMEOUT_MS = 30_000;
/** Los que caben en una petición. */
const PER_PAGE = 100;
/** Más texto bloquearía la página al compararlo. */
const MAX_CHARS = 2_000_000;

export type GithubErrorCode_t =
  | 'url'
  | 'notFound'
  | 'empty'
  | 'limit'
  | 'token'
  /** Con token: no ve el repositorio, o lo ve pero no puede leerlo. */
  | 'noAccess'
  | 'forbidden'
  | 'tooLarge'
  | 'binary'
  | 'network';

export class GithubError extends Error {
  constructor(
    readonly code: GithubErrorCode_t,
    /** Cuándo se puede volver a pedir, si es por el límite. */
    readonly reset: Date | null = null
  ) {
    super(code);
  }
}

export interface FileRef_t {
  /** Dueño y nombre. */
  repo: string;
  /** Rama, etiqueta o commit. */
  ref: string;
  path: string;
}

export interface Commit_t {
  sha: string;
  /** Primera línea del mensaje. */
  title: string;
  /** El resto del mensaje. */
  body: string;
  author: string;
  avatar: string;
  date: Date;
  url: string;
}

export interface Quota_t {
  left: number;
  total: number;
}

/**
 * Lee la dirección de un archivo. La rama puede llevar barras, así que no se sabe
 * dónde acaba: se supone que es el primer trozo, y openHistory() lo comprueba.
 */
export function parseFileUrl(text: string): FileRef_t | null {
  const clean = text.trim();
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(clean) ? clean : `https://${clean}`);
  } catch {
    return null;
  }
  let parts: string[];
  try {
    parts = url.pathname.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
  const [owner, name] = parts;
  let rest: string[];
  if (url.hostname === 'raw.githubusercontent.com') rest = parts.slice(2);
  else if (
    /^(www\.)?github\.com$/.test(url.hostname) &&
    /^(blob|blame|commits|edit|raw)$/.test(parts[2] ?? '')
  )
    rest = parts.slice(3);
  else return null;
  if (rest[0] === 'refs' && /^(heads|tags)$/.test(rest[1] ?? ''))
    rest = rest.slice(2);
  if (rest.length < 2) return null;
  return {
    repo: `${owner}/${name}`,
    ref: rest[0],
    path: rest.slice(1).join('/')
  };
}

export const encodePath = (path: string) =>
  path.split('/').map(encodeURIComponent).join('/');

export const fileUrl = ({ repo, ref, path }: FileRef_t): string =>
  `https://github.com/${encodePath(repo)}/blob/${encodePath(ref)}/${encodePath(path)}`;

export async function request(
  url: string,
  init?: RequestInit
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
  } catch {
    throw new GithubError('network');
  }
  const { status, headers } = response;
  if (status === 401) throw new GithubError('token');
  if (
    status === 429 ||
    (status === 403 &&
      (headers.get('x-ratelimit-remaining') === '0' ||
        headers.has('retry-after')))
  ) {
    const reset = Number(headers.get('x-ratelimit-reset'));
    throw new GithubError('limit', reset ? new Date(reset * 1000) : null);
  }
  if (status === 403 && new Headers(init?.headers).has('authorization'))
    throw new GithubError('forbidden');
  if (status === 403 || status === 404) throw new GithubError('notFound');
  if (status === 409) throw new GithubError('empty');
  if (!response.ok) throw new GithubError('network');
  return response;
}

/** Un JSON de la API, y si hay más páginas. */
interface Page_t<T> {
  data: T;
  /** La cabecera `link`, que dice qué otras páginas hay. */
  link: string;
  /** null si estaba guardado: no ha gastado. */
  quota: Quota_t | null;
}

export const hasNext = ({ link }: Page_t<unknown>) => /rel="next"/.test(link);

/**
 * Lee un JSON de la API. Con `fixed`, porque no puede cambiar, se guarda ya resumido
 * por `pick`, y la próxima vez no gasta petición.
 */
export async function getPage<Raw, T>(
  path: string,
  token: string,
  pick: (raw: Raw) => T,
  fixed: { isPrivate: boolean } | null
): Promise<Page_t<T>> {
  const url = `${API}${path}`;
  const known = fixed && (await recall(url, fixed.isPrivate));
  if (known) return { ...JSON.parse(known), quota: null };
  const response = await request(url, { headers: apiHeaders(token) });
  const page = {
    data: pick(await json<Raw>(response)),
    link: response.headers.get('link') ?? ''
  };
  if (fixed) void remember(url, JSON.stringify(page), fixed.isPrivate);
  return { ...page, quota: quotaOf(response) };
}

function quotaOf({ headers }: Response): Quota_t | null {
  const total = Number(headers.get('x-ratelimit-limit'));
  return total
    ? { total, left: Number(headers.get('x-ratelimit-remaining')) }
    : null;
}

/** Lo que se usa de cada commit de la API. */
interface ApiCommit_t {
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: { name: string; date: string } | null;
    committer: { name: string; date: string } | null;
  };
  author: { login?: string; avatar_url?: string } | null;
}

/** Sin lo que no se usa, que es casi todo. */
const pickCommit = ({ sha, html_url, commit, author }: ApiCommit_t) => ({
  sha,
  html_url,
  commit: {
    message: commit.message,
    author: commit.author,
    committer: commit.committer
  },
  author: author && { login: author.login, avatar_url: author.avatar_url }
});

function toCommit({ sha, html_url, commit, author }: ApiCommit_t): Commit_t {
  const [title, ...body] = commit.message.split('\n');
  const signed = commit.author ?? commit.committer;
  return {
    sha,
    title,
    body: body.join('\n').trim(),
    author: signed?.name ?? author?.login ?? '',
    avatar: author?.avatar_url ?? '',
    date: new Date((commit.committer ?? signed)?.date ?? 0),
    url: html_url
  };
}

export class FileHistory {
  /** Del más nuevo al más antiguo. */
  commits: Commit_t[] = [];
  hasMore = false;
  quota: Quota_t | null = null;
  private page = 0;
  private loading?: Promise<void>;
  private readonly versions = new Map<string, Promise<string | null>>();

  constructor(
    readonly file: FileRef_t,
    private readonly token: string,
    /** Si cada versión gasta una petición de la API. */
    readonly isPrivate: boolean
  ) {}

  /** Pide otra página de commits. */
  loadMore(): Promise<void> {
    this.loading ??= this.nextPage().finally(() => {
      this.loading = undefined;
    });
    return this.loading;
  }

  private async nextPage(): Promise<void> {
    const { repo, ref, path } = this.file;
    // Las demás páginas cuelgan del commit más nuevo, y no de la rama: así no cambian.
    const newest = this.commits.at(0)?.sha;
    const query = new URLSearchParams({
      sha: newest ?? ref,
      path,
      per_page: String(PER_PAGE),
      page: String(this.page + 1)
    });
    const page = await getPage(
      `/repos/${encodePath(repo)}/commits?${query}`,
      this.token,
      (commits: ApiCommit_t[]) => commits.map(pickCommit),
      newest ? { isPrivate: this.isPrivate } : null
    );
    this.page++;
    this.commits = [...this.commits, ...page.data.map(toCommit)];
    this.hasMore = hasNext(page);
    this.quota = page.quota ?? this.quota;
  }

  /** El archivo tal como quedó en un commit; null si ese commit lo borró. */
  version(sha: string): Promise<string | null> {
    let version = this.versions.get(sha);
    if (!version) {
      version = this.fetchVersion(sha);
      this.versions.set(sha, version);
      // Si falla, la próxima vez se vuelve a pedir.
      version.catch(() => this.versions.delete(sha));
    }
    return version;
  }

  private async fetchVersion(sha: string): Promise<string | null> {
    const { repo, path } = this.file;
    const url = `${RAW}/${encodePath(repo)}/${sha}/${encodePath(path)}`;
    const known = await recall(url, this.isPrivate);
    if (known !== null) return known;
    try {
      const response = this.isPrivate
        ? await this.fromApi(sha)
        : await this.fromRaw(url, sha);
      const text = await readText(response);
      void remember(url, text, this.isPrivate);
      return text;
    } catch (error) {
      if (error instanceof GithubError && error.code === 'notFound')
        return null;
      throw error;
    }
  }

  private async fromRaw(url: string, sha: string): Promise<Response> {
    try {
      return await request(url);
    } catch (error) {
      const limited = error instanceof GithubError && error.code === 'limit';
      if (limited && this.token) return this.fromApi(sha);
      throw error;
    }
  }

  private fromApi(sha: string): Promise<Response> {
    const { repo, path } = this.file;
    return request(
      `${API}/repos/${encodePath(repo)}/contents/${encodePath(path)}?ref=${sha}`,
      { headers: apiHeaders(this.token, 'application/vnd.github.raw+json') }
    );
  }
}

export function apiHeaders(
  token: string,
  accept = 'application/vnd.github+json'
): Record<string, string> {
  // Lo que no es ASCII no cabe en una cabecera: está mal copiado.
  if (!/^[\x21-\x7e]*$/.test(token)) throw new GithubError('token');
  return {
    Accept: accept,
    ...(token && { Authorization: `Bearer ${token}` })
  };
}

export async function json<T>(response: Response): Promise<T> {
  try {
    return (await response.json()) as T;
  } catch {
    throw new GithubError('network');
  }
}

async function readText(response: Response): Promise<string> {
  let text: string;
  try {
    text = await response.text();
  } catch {
    throw new GithubError('network');
  }
  if (text.length > MAX_CHARS) throw new GithubError('tooLarge');
  if (text.slice(0, 8000).includes('\0')) throw new GithubError('binary');
  return text;
}

/** `previous` es el nombre que tenía un archivo renombrado, con su propia historia. */
export type FileChange_t =
  'added' | 'modified' | 'removed' | 'renamed' | 'previous';

export interface ChangedFile_t {
  path: string;
  change: FileChange_t;
  added: number;
  removed: number;
}

export interface CommitFiles_t {
  sha: string;
  files: ChangedFile_t[];
  /** GitHub los da de 300 en 300, y solo se piden los primeros. */
  isCut: boolean;
  quota: Quota_t | null;
}

export interface ApiFile_t {
  filename: string;
  previous_filename?: string;
  status: string;
  additions: number;
  deletions: number;
}

/** Una página de los archivos de un commit. Gasta una petición la primera vez. */
export const getCommitFiles = (
  repo: string,
  sha: string,
  token: string,
  isPrivate: boolean,
  page = 1
): Promise<Page_t<ApiFile_t[]>> =>
  getPage(
    commitPath(repo, sha, page),
    token,
    ({ files = [] }: { files?: ApiFile_t[] }) => files.map(pickFile),
    { isPrivate }
  );

const commitPath = (repo: string, sha: string, page: number) =>
  `/repos/${encodePath(repo)}/commits/${sha}${page > 1 ? `?page=${page}` : ''}`;

/** Si los archivos de un commit ya están guardados. */
export const hasCommitFiles = async (
  repo: string,
  sha: string,
  isPrivate: boolean
): Promise<boolean> =>
  (await recall(`${API}${commitPath(repo, sha, 1)}`, isPrivate)) !== null;

/** Sin los cambios de cada línea, que ocupan mucho. */
const pickFile = (file: ApiFile_t): ApiFile_t => ({
  filename: file.filename,
  previous_filename: file.previous_filename,
  status: file.status,
  additions: file.additions,
  deletions: file.deletions
});

/** Los archivos que toca un commit. */
export async function fetchCommitFiles(
  repo: string,
  sha: string,
  token: string,
  isPrivate: boolean
): Promise<CommitFiles_t> {
  const page = await getCommitFiles(repo, sha, token, isPrivate);
  return {
    sha,
    files: page.data.flatMap(toChangedFiles),
    isCut: hasNext(page),
    quota: page.quota
  };
}

function toChangedFiles(file: ApiFile_t): ChangedFile_t[] {
  const { filename: path, previous_filename: previous, status } = file;
  const counts = { added: file.additions, removed: file.deletions };
  if (status === 'renamed' && previous)
    return [
      { path, change: 'renamed', ...counts },
      { path: previous, change: 'previous', added: 0, removed: 0 }
    ];
  // Una copia es un archivo nuevo; «changed» es un cambio de permisos.
  const change =
    status === 'added' || status === 'copied'
      ? 'added'
      : status === 'removed'
        ? 'removed'
        : 'modified';
  return [{ path, change, ...counts }];
}

interface RepoInfo_t {
  private: boolean;
  default_branch: string;
}

/** GitHub dice «no existe» también de lo que el token no puede ver. */
export async function fetchRepoInfo(
  repo: string,
  token: string
): Promise<RepoInfo_t> {
  try {
    const url = `${API}/repos/${encodePath(repo)}`;
    return await json(await request(url, { headers: apiHeaders(token) }));
  } catch (error) {
    const missing = error instanceof GithubError && error.code === 'notFound';
    throw missing && token ? new GithubError('noAccess') : error;
  }
}

/**
 * Comprueba un token: falla si GitHub no lo acepta. Devuelve cuántos repositorios
 * privados ve, o null si lo acepta pero no lo dice.
 */
export async function checkToken(
  token: string
): Promise<{ count: number; label: string } | null> {
  try {
    const response = await request(
      `${API}/user/repos?visibility=private&per_page=${PER_PAGE}`,
      { headers: apiHeaders(token) }
    );
    const repos = await json<unknown[]>(response);
    const hasMore = /rel="next"/.test(response.headers.get('link') ?? '');
    return {
      count: repos.length,
      label: `${repos.length}${hasMore ? '+' : ''}`
    };
  } catch (error) {
    const known = error instanceof GithubError ? error.code : '';
    if (known === 'forbidden' || known === 'notFound') return null;
    throw error;
  }
}

/** Abre el historial, con la primera página de commits ya pedida. */
export async function openHistory(
  file: FileRef_t,
  token: string
): Promise<FileHistory> {
  let isPrivate = false;
  if (token) {
    isPrivate = (await fetchRepoInfo(file.repo, token)).private;
  }
  let history = new FileHistory(file, token, isPrivate);
  try {
    await history.loadMore();
  } catch (error) {
    const missing = error instanceof GithubError && error.code === 'notFound';
    const longer = missing ? await withLongerRef(file, token) : null;
    if (!longer) throw error;
    history = new FileHistory(longer, token, isPrivate);
    await history.loadMore();
  }
  if (!history.commits.length) throw new GithubError('empty');
  return history;
}

/** Si la rama lleva barras, como «feature/x», dónde acaba de verdad. */
async function withLongerRef(
  { repo, ref, path }: FileRef_t,
  token: string
): Promise<FileRef_t | null> {
  if (!path.includes('/')) return null;
  const response = await request(
    `${API}/repos/${encodePath(repo)}/git/matching-refs/heads/${encodeURIComponent(ref)}/`,
    { headers: apiHeaders(token) }
  );
  const full = `${ref}/${path}`;
  const branch = (await json<{ ref: string }[]>(response))
    .map((item) => item.ref.replace('refs/heads/', ''))
    .find((name) => full.startsWith(`${name}/`));
  return branch
    ? { repo, ref: branch, path: full.slice(branch.length + 1) }
    : null;
}
