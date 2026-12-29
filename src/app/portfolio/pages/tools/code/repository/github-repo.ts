/**
 * La historia de un repositorio de GitHub. Los commits llegan de cien en cien, pero
 * saber qué archivos cambió uno gasta una petición: se empieza por los últimos. Si las
 * que quedan llegan para todos, `rest` pide los demás. Si no, `outline` mira cómo creció
 * con unas pocas, y `older` va pidiendo tandas. Lo ya leído se guarda en el navegador.
 */
import {
  type ApiFile_t,
  encodePath,
  fetchRepoInfo,
  GithubError,
  getCommitFiles,
  getPage,
  hasCommitFiles,
  hasNext,
  type Quota_t
} from '../history/github';
import {
  firstTime,
  joinAuthors,
  outlineFiles,
  type Snapshot_t,
  type SourceCommit_t,
  settleFiles,
  sortHistory,
  toRepoCommits
} from './history';
import type { Change_t, Progress_t, Repo_t } from './repository.types';

/** Sin token hay 60 peticiones por hora: quedan algunas para lo demás. */
const WITHOUT_TOKEN = {
  pages: 8,
  step: 10,
  filePages: 1,
  moments: 8,
  spare: 10
};
/** GitHub da los archivos de un commit de 300 en 300, y como mucho 3000. */
const WITH_TOKEN = {
  pages: 100,
  step: 50,
  filePages: 10,
  moments: 40,
  spare: 500
};
/** Con más archivos, cada lista pesa mucho: se piden menos. */
const MANY_FILES = 20_000;
/** De cuántos commits se piden los archivos al abrir. */
const FIRST = 10;
/** Con más por pedir, tardan: mientras llegan se enseña cómo creció. */
const LONG = 300;
/**
 * Los archivos de cada commit de esta web, que se apuntan al publicarla
 * (scripts/git-history.mjs) para no gastar peticiones.
 */
const PUBLISHED: Record<string, string> = {
  'nonodev96/nonodev96.github.io': '/git-history.json'
};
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
  onProgress: Progress_t
): Promise<Repo_t> {
  const github = parseRepo(address);
  if (!github) throw new GithubError('url');
  const root = `/repos/${encodePath(github)}`;
  const { default_branch: branch, private: isPrivate } = await fetchRepoInfo(
    github,
    token
  );
  const max = token ? WITH_TOKEN : WITHOUT_TOKEN;
  const published = await readPublished(github);
  /** Las peticiones que quedan esta hora, según la última respuesta. */
  let left = 0;
  const spend = ({ quota }: { quota: Quota_t | null }) => {
    if (quota) left = quota.left;
  };

  /** `ref` es la rama, o un commit: entonces no puede cambiar. */
  const list = async (page: number, ref: string, isFixed: boolean) => {
    const answer = await getPage(
      `${root}/commits?sha=${encodeURIComponent(ref)}&per_page=${PER_PAGE}&page=${page}`,
      token,
      (commits: ApiCommit_t[]) => commits.map(toCommit),
      isFixed ? { isPrivate } : null
    );
    spend(answer);
    const last = /[?&]page=(\d+)[^>]*>;\s*rel="last"/.exec(answer.link)?.[1];
    return {
      commits: answer.data,
      last: Number(last ?? page),
      isLast: !hasNext(answer)
    };
  };
  const first = await list(1, branch, false);
  if (!first.commits.length) throw new GithubError('empty');
  const head = first.commits[0].sha;
  // La última página dice cuántos commits hay y cuándo fue el primero.
  const pages = Array.from(
    { length: Math.min(first.last, max.pages) - 1 },
    (_, i) => i + 2
  );
  if (first.last > max.pages) pages.push(first.last);
  const more: SourceCommit_t[][] = [];
  await inTurns(pages, async (page, at) => {
    more[at] = (await list(page, head, true)).commits;
  });
  const oldest = more[more.length - 1] ?? first.commits;
  const isKnown = first.isLast || first.last > 1;
  const total = isKnown ? (first.last - 1) * PER_PAGE + oldest.length : null;
  const since = isKnown ? firstTime([...first.commits, ...oldest]) : null;
  if (first.last > max.pages) more.pop();
  const commits = sortHistory([first.commits, ...more].flat());
  joinAuthors(commits);

  /** Los archivos que había en un commit. */
  const filesAt = async (sha: string): Promise<string[]> => {
    const answer = await getPage(
      `${root}/git/trees/${sha}?recursive=1`,
      token,
      ({ tree }: { tree: { path: string; type: string }[] }) =>
        tree.filter(({ type }) => type !== 'tree').map(({ path }) => path),
      { isPrivate }
    );
    spend(answer);
    return answer.data;
  };
  const files = await filesAt(head);

  const readFiles = async (commit: SourceCommit_t) => {
    // Las fusiones repiten los cambios de los commits que juntan.
    if (commit.parents.length > 1) return;
    const known = published[commit.sha];
    if (known) {
      commit.files = known;
      return;
    }
    const changes: SourceCommit_t['files'] = [];
    for (let page = 1, hasMore = true; hasMore; page++) {
      const answer = await getCommitFiles(
        github,
        commit.sha,
        token,
        isPrivate,
        page
      );
      spend(answer);
      changes.push(...answer.data.flatMap(toChanges));
      hasMore = page < max.filePages && hasNext(answer);
    }
    commit.files = changes;
  };

  /** Si saber qué archivos cambia no gasta petición. */
  const isFree = async ({ sha, parents }: SourceCommit_t) =>
    parents.length > 1 ||
    sha in published ||
    (await hasCommitFiles(github, sha, isPrivate));

  /** Desde qué commit se sabe qué archivos cambian. */
  let from = commits.length;
  /** Las peticiones que hacen falta para saber lo de todos. */
  let missing = 0;
  /** Mira otros `count` commits, y los anteriores que ya estén guardados. */
  const readOlder = async (
    count: number,
    onProgress: Progress_t
  ): Promise<Repo_t> => {
    let start = Math.max(0, from - count);
    while (start > 0 && (await isFree(commits[start - 1]))) start--;
    const batch = commits.slice(start, from);
    let done = 0;
    await inTurns(batch, async (commit) => {
      await readFiles(commit);
      onProgress(++done, batch.length);
    });
    from = start;
    const free = await Promise.all(commits.slice(0, from).map(isFree));
    missing = free.filter((isFree) => !isFree).length;
    return build();
  };

  let snapshots: Snapshot_t[] | null = null;
  const outline = async (): Promise<Repo_t> => {
    // Por la rama principal: en las demás faltan archivos de las otras.
    const places = new Map(commits.map(({ sha }, at) => [sha, at]));
    const trunk: number[] = [];
    for (
      let at = places.get(head);
      at !== undefined;
      at = places.get(commits[at].parents[0])
    )
      if (at < from) trunk.push(at);
    const count = Math.min(
      files.length > MANY_FILES ? 4 : max.moments,
      trunk.length
    );
    const chosen = Array.from(
      { length: count },
      (_, i) =>
        trunk[Math.round((i * (trunk.length - 1)) / Math.max(count - 1, 1))]
    );
    const found: Snapshot_t[] = [];
    await inTurns(chosen, async (at) => {
      found.push({ at, files: await filesAt(commits[at].sha) });
    });
    snapshots = found;
    return build();
  };

  /** El repositorio con lo que se sabe hasta ahora. */
  const build = (): Repo_t => {
    // settleFiles() los cambia, y con la próxima tanda hay que volver a empezar.
    const ready = commits.map((commit) => ({ ...commit }));
    const known = ready.slice(from);
    settleFiles(known, files, known.length !== total);
    const isOutlined = !!snapshots && from > 0;
    if (snapshots && isOutlined) {
      // Lo que ya había al empezar lo conocido es un momento más.
      const [first] = known;
      const base = first.fixes!.filter(([change]) => change === 'A');
      first.fixes = first.fixes!.filter(([change]) => change !== 'A');
      outlineFiles(ready.slice(0, from), [
        ...snapshots.filter(({ at }) => at < from - 1),
        { at: from - 1, files: base.map(([, path]) => path) }
      ]);
    }
    return {
      name: github,
      commits: toRepoCommits(ready),
      total,
      since,
      filesFrom: from,
      files,
      github,
      branch,
      isOutlined,
      ...(from > 0 && {
        older: (onProgress) => readOlder(max.step, onProgress),
        ...(missing <= left - max.spare && {
          rest: (onProgress) => readOlder(from, onProgress)
        }),
        ...(!snapshots && { outline }),
        isLong: missing > LONG
      })
    };
  };
  return readOlder(FIRST, onProgress);
}

/** Lo apuntado al publicar la web. Si falla, se le pide todo a GitHub. */
async function readPublished(
  github: string
): Promise<Record<string, [Change_t, string][]>> {
  const url = PUBLISHED[github.toLowerCase()];
  if (!url) return {};
  try {
    return await (await fetch(url)).json();
  } catch {
    return {};
  }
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
