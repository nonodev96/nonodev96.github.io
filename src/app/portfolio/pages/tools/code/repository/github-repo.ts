/**
 * La historia reciente de un repositorio de GitHub. Saber qué archivos cambió un
 * commit gasta una petición, así que solo se miran los últimos.
 */
import {
  API,
  apiHeaders,
  encodePath,
  GithubError,
  json,
  request
} from '../history/github';
import type { Change_t, Repo_t, RepoCommit_t } from './repository.types';

/** Sin token hay 60 peticiones por hora: quedan algunas para lo demás. */
const MAX_WITHOUT_TOKEN = 40;
const MAX_WITH_TOKEN = 500;
const PER_PAGE = 100;
const AT_ONCE = 6;

interface ApiCommit_t {
  sha: string;
  commit: {
    message: string;
    author: { name: string; date: string } | null;
  };
  parents: unknown[];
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
  const { default_branch: branch } = await json<{ default_branch: string }>(
    await get('')
  );
  const ref = encodeURIComponent(branch);
  const max = token ? MAX_WITH_TOKEN : MAX_WITHOUT_TOKEN;

  const listed: ApiCommit_t[] = [];
  let hasMore = true;
  for (let page = 1; hasMore && listed.length < max; page++) {
    const response = await get(
      `/commits?sha=${ref}&per_page=${PER_PAGE}&page=${page}`
    );
    listed.push(...(await json<ApiCommit_t[]>(response)));
    hasMore = /rel="next"/.test(response.headers.get('link') ?? '');
  }
  const recent = listed.slice(0, max);
  if (!recent.length) throw new GithubError('empty');
  const { tree } = await json<{ tree: { path: string; type: string }[] }>(
    await get(`/git/trees/${ref}?recursive=1`)
  );

  const commits = recent.map(toCommit);
  let done = 0;
  let next = 0;
  const work = async () => {
    while (next < recent.length) {
      const at = next++;
      // Las fusiones repiten los cambios de los commits que juntan.
      if (recent[at].parents.length < 2) {
        const { files = [] } = await json<{ files?: ApiFile_t[] }>(
          await get(`/commits/${recent[at].sha}`)
        );
        commits[at].files = files.flatMap(toChanges);
      }
      onProgress(++done, recent.length);
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  return {
    name: github,
    commits: commits.sort((a, b) => a.time - b.time),
    isCut: hasMore || listed.length > recent.length,
    files: tree.filter(({ type }) => type === 'blob').map(({ path }) => path),
    github,
    branch
  };
}

function toCommit({ sha, commit }: ApiCommit_t): RepoCommit_t {
  return {
    sha,
    title: commit.message.split('\n', 1)[0],
    author: commit.author?.name ?? '',
    time: Math.floor(Date.parse(commit.author?.date ?? '') / 1000) || 0,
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
