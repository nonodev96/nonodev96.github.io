/**
 * La historia de un repositorio de GitHub. Los commits llegan de cien en cien, pero
 * saber qué archivos cambió uno gasta una petición: solo se mira en los últimos.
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
import {
  firstTime,
  joinAuthors,
  type SourceCommit_t,
  settleFiles,
  sortHistory,
  toRepoCommits
} from './history';
import type { Change_t, Repo_t } from './repository.types';

/** Sin token hay 60 peticiones por hora: quedan algunas para lo demás. */
const WITHOUT_TOKEN = { pages: 8, commits: 40, filePages: 1 };
/** GitHub da los archivos de un commit de 300 en 300, y como mucho 3000. */
const WITH_TOKEN = { pages: 100, commits: 500, filePages: 10 };
const PER_PAGE = 100;
const AT_ONCE = 6;

interface ApiCommit_t {
  sha: string;
  commit: {
    message: string;
    author: { name: string; email?: string; date: string } | null;
    committer?: { date: string } | null;
  };
  author?: { login?: string } | null;
  parents: { sha: string }[];
}

interface ApiFile_t {
  filename: string;
  previous_filename?: string;
  status: string;
}

/** «dueño/nombre» de una dirección de GitHub, o ya escrito así. */
export function parseRepo(text: string): string | null {
  const [, owner, name] =
    /^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i.exec(
      text.trim()
    ) ?? [];
  return owner && name && !/^\.+$/.test(name) ? `${owner}/${name}` : null;
}

export async function fetchRepo(
  address: string,
  token: string,
  onProgress: (done: number, total: number) => void
): Promise<Repo_t> {
  const github = parseRepo(address);
  if (!github) throw new GithubError('url');
  const root = `${API}/repos/${encodePath(github)}`;
  const headers = apiHeaders(token);
  const get = async (path: string) => request(`${root}${path}`, { headers });
  const { default_branch: branch } = await fetchRepoInfo(github, token);
  const ref = encodeURIComponent(branch);
  const max = token ? WITH_TOKEN : WITHOUT_TOKEN;

  const list = async (page: number) => {
    const response = await get(
      `/commits?sha=${ref}&per_page=${PER_PAGE}&page=${page}`
    );
    const link = response.headers.get('link') ?? '';
    const last = /[?&]page=(\d+)[^>]*>;\s*rel="last"/.exec(link)?.[1];
    return {
      commits: (await json<ApiCommit_t[]>(response)).map(toCommit),
      last: Number(last ?? page),
      isLast: !/rel="next"/.test(link)
    };
  };
  const first = await list(1);
  if (!first.commits.length) throw new GithubError('empty');
  // La última página dice cuántos commits hay y cuándo fue el primero.
  const pages = Array.from(
    { length: Math.min(first.last, max.pages) - 1 },
    (_, i) => i + 2
  );
  if (first.last > max.pages) pages.push(first.last);
  const more: SourceCommit_t[][] = [];
  await inTurns(pages, async (page, at) => {
    more[at] = (await list(page)).commits;
  });
  const oldest = more[more.length - 1] ?? first.commits;
  const isKnown = first.isLast || first.last > 1;
  const total = isKnown ? (first.last - 1) * PER_PAGE + oldest.length : null;
  const since = isKnown ? firstTime([...first.commits, ...oldest]) : null;
  if (first.last > max.pages) more.pop();
  // Si llega un commit mientras tanto, el último de una página sale en la siguiente.
  const unique = new Map(
    [first.commits, ...more].flat().map((commit) => [commit.sha, commit])
  );
  const commits = sortHistory([...unique.values()]);
  joinAuthors(commits);

  const { tree } = await json<{ tree: { path: string; type: string }[] }>(
    await get(`/git/trees/${ref}?recursive=1`)
  );
  const files = tree
    .filter(({ type }) => type !== 'tree')
    .map(({ path }) => path);

  const recent = commits.slice(-max.commits);
  let done = 0;
  await inTurns(recent, async (commit) => {
    // Las fusiones repiten los cambios de los commits que juntan.
    if (commit.parents.length < 2)
      for (let page = 1, hasMore = true; hasMore; page++) {
        const response = await get(
          `/commits/${commit.sha}${page > 1 ? `?page=${page}` : ''}`
        );
        const { files = [] } = await json<{ files?: ApiFile_t[] }>(response);
        commit.files.push(...files.flatMap(toChanges));
        hasMore =
          page < max.filePages &&
          /rel="next"/.test(response.headers.get('link') ?? '');
      }
    onProgress(++done, recent.length);
  });
  settleFiles(recent, files, recent.length !== total);
  return {
    name: github,
    commits: toRepoCommits(commits),
    total,
    since,
    filesFrom: commits.length - recent.length,
    files,
    github,
    branch
  };
}

/** Hace varias peticiones a la vez, pero no todas. */
async function inTurns<T>(
  items: T[],
  work: (item: T, at: number) => Promise<void>
): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const at = next++;
      await work(items[at], at);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, worker));
}

const seconds = (date = '') => Math.floor(Date.parse(date) / 1000) || 0;

function toCommit({
  sha,
  commit,
  author,
  parents
}: ApiCommit_t): SourceCommit_t {
  const time = seconds(commit.author?.date);
  return {
    sha,
    title: commit.message.split(/\r?\n/, 1)[0],
    author: commit.author?.name ?? '',
    email: commit.author?.email ?? '',
    login: author?.login,
    time,
    committed: seconds(commit.committer?.date) || time,
    parents: parents.map(({ sha }) => sha),
    files: []
  };
}

function toChanges(file: ApiFile_t): [Change_t, string][] {
  const { filename: path, previous_filename: previous, status } = file;
  if (status === 'renamed' && previous)
    return [
      ['D', previous],
      ['A', path]
    ];
  if (status === 'added' || status === 'copied') return [['A', path]];
  return [[status === 'removed' ? 'D' : 'M', path]];
}
