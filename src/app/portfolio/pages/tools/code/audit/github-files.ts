/**
 * Encuentra los archivos de dependencias de un repositorio de GitHub. La lista de
 * archivos gasta una petición de la API, y con token otra para saber si es privado;
 * los archivos salen de raw.githubusercontent.com, que no gasta, salvo en los
 * privados, donde no se puede usar el token.
 */
import {
  API,
  apiHeaders,
  encodePath,
  fetchRepoInfo,
  GithubError,
  json,
  request
} from '../history/github';
import { chooseFiles } from './formats';
import { each } from './http';

const RAW = 'https://raw.githubusercontent.com';
/** Los que se leen de un repositorio con muchos proyectos dentro. */
const MAX_FILES = 40;
/** Una rama puede llevar barras: hasta cuántos trozos se prueban. */
const MAX_REF_PARTS = 4;

export interface RepoLink_t {
  repo: string;
  /** Lo que va tras /tree/ o /blob/: la rama y, quizá, una carpeta o un archivo. */
  rest: string[];
}

/** Lee la dirección de un repositorio, de una de sus carpetas o de un archivo. */
export function parseRepoLink(text: string): RepoLink_t | null {
  const clean = text
    .trim()
    .replace(/^git\+/, '')
    .replace(/^(ssh:\/\/)?git@github\.com[:/]/i, '')
    .replace(/^((https?|git):\/\/)?(www\.)?github\.com\//i, '')
    .replace(/[?#].*$/, '');
  let parts: string[];
  try {
    parts = clean.split('/').filter(Boolean).map(decodeURIComponent);
  } catch {
    return null;
  }
  const [owner = '', name = '', kind, ...rest] = parts;
  const repo = name.replace(/\.git$/, '');
  if (!/^[\w-]+$/.test(owner) || !/^[\w.-]+$/.test(repo) || /^\.*$/.test(repo))
    return null;
  return {
    repo: `${owner}/${repo}`,
    rest: kind === 'tree' || kind === 'blob' ? rest : []
  };
}

interface Tree_t {
  tree: { path: string; type: string }[];
  truncated: boolean;
}

export interface RepoFiles_t {
  repo: string;
  files: { path: string; text: string }[];
  /** Los que no se han leído porque hay demasiados. */
  left: number;
}

/** La lista de archivos, y qué trozo de la dirección era la rama. */
async function readTree(
  { repo, rest }: RepoLink_t,
  token: string
): Promise<{ ref: string; path: string; tree: Tree_t }> {
  const read = async (ref: string) =>
    json<Tree_t>(
      await request(
        `${API}/repos/${encodePath(repo)}/git/trees/${encodeURIComponent(ref)}?recursive=1`,
        { headers: apiHeaders(token) }
      )
    );
  if (!rest.length) return { ref: 'HEAD', path: '', tree: await read('HEAD') };
  for (let i = 1; ; i++) {
    const ref = rest.slice(0, i).join('/');
    try {
      return { ref, path: rest.slice(i).join('/'), tree: await read(ref) };
    } catch (error) {
      const missing = error instanceof GithubError && error.code === 'notFound';
      if (!missing || i >= Math.min(rest.length, MAX_REF_PARTS)) throw error;
    }
  }
}

export async function readRepoFiles(
  link: RepoLink_t,
  token: string
): Promise<RepoFiles_t> {
  const { repo } = link;
  const isPrivate = token ? (await fetchRepoInfo(repo, token)).private : false;
  const { ref, path, tree } = await readTree(link, token);
  const paths = tree.tree
    .filter(
      (item) =>
        item.type === 'blob' &&
        (!path || item.path === path || item.path.startsWith(`${path}/`))
    )
    .map((item) => item.path);
  // Con el enlace de un archivo se lee ese, aunque haya otro mejor.
  const chosen = paths.includes(path) ? [path] : chooseFiles(paths);
  const files: RepoFiles_t['files'] = [];
  await each(chosen.slice(0, MAX_FILES), async (file) => {
    const response = isPrivate
      ? await request(
          `${API}/repos/${encodePath(repo)}/contents/${encodePath(file)}?ref=${encodeURIComponent(ref)}`,
          { headers: apiHeaders(token, 'application/vnd.github.raw+json') }
        )
      : await request(`${RAW}/${encodePath(`${repo}/${ref}/${file}`)}`);
    files.push({ path: file, text: await response.text() });
  });
  // Llegan desordenados.
  files.sort((a, b) => chosen.indexOf(a.path) - chosen.indexOf(b.path));
  return { repo, files, left: Math.max(chosen.length - MAX_FILES, 0) };
}
