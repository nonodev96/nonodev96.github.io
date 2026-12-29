/** Saca la historia de un repositorio de su carpeta .git, como `git log`. */
import { findGit, type GitFiles_t } from './git-files';
import { GitObjects, readId } from './git-objects';
import {
  firstTime,
  joinAuthors,
  type SourceCommit_t,
  settleFiles,
  sortHistory,
  toRepoCommits
} from './history';
import {
  type Change_t,
  type Repo_t,
  type RepoCommit_t,
  RepoError,
  type RepoSource_t
} from './repository.types';

/** De los más antiguos no se miran los archivos: la página no podría con todos. */
const MAX_COMMITS = 50_000;

interface Entry_t {
  id: string;
  isFolder: boolean;
}

type Folder_t = Map<string, Entry_t>;

interface RawCommit_t extends SourceCommit_t {
  tree: string;
}

const decoder = new TextDecoder();
const EMPTY: Folder_t = new Map();
/** Las carpetas leídas hace poco: los commits seguidos comparten casi todas. */
const MAX_FOLDERS = 20_000;
const folders = new Map<string, Folder_t>();

export async function readRepo(
  source: RepoSource_t,
  onProgress: (done: number, total: number) => void
): Promise<Omit<Repo_t, 'name'>> {
  const files = await findGit(source);
  if (!files) throw new RepoError('notRepo');
  const config = await readText(files, 'config');
  if (
    /^\s*(objectformat\s*=\s*sha256|refstorage\s*=\s*reftable)/im.test(config)
  )
    throw new RepoError('unsupported');
  const { id, branch } = await readHead(files);
  const objects = await GitObjects.open(files);
  const shallow = await readShallow(files);
  const all = sortHistory(await readCommits(objects, id, shallow));
  const isShallow = all.some(({ sha }) => shallow.has(sha));
  const trees = new Map(all.map(({ sha, tree }) => [sha, tree]));
  const head = trees.get(id)!;
  joinAuthors(all);
  const recent = all.slice(-MAX_COMMITS);
  let done = 0;
  for (const commit of recent) {
    const { sha, tree, parents } = commit;
    if (shallow.has(sha)) {
      // No se sabe qué cambió: solo qué archivos había.
      commit.fixes = [];
      await compare(objects, null, tree, '', commit.fixes);
    } else if (parents.length < 2)
      await compare(
        objects,
        trees.get(parents[0]) ?? null,
        tree,
        '',
        commit.files
      );
    else {
      const merged: RepoCommit_t['files'] = [];
      for (const parent of parents)
        await compare(objects, trees.get(parent) ?? null, tree, '', merged);
      commit.fixes = merged.filter(([change]) => change !== 'M');
    }
    onProgress(++done, recent.length);
  }
  const current: RepoCommit_t['files'] = [];
  await compare(objects, null, head, '', current);
  const paths = current.map(([, path]) => path);
  settleFiles(recent, paths, all.length > recent.length);
  return {
    commits: toRepoCommits(recent),
    total: isShallow ? null : all.length,
    since: isShallow ? null : firstTime(all),
    filesFrom: 0,
    files: paths,
    github:
      /^\s*url\s*=.*github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?\s*$/im.exec(
        config
      )?.[1] ?? null,
    branch
  };
}

async function readText(files: GitFiles_t, path: string): Promise<string> {
  return (await (await files.get(path))?.text()) ?? '';
}

async function readHead(files: GitFiles_t) {
  const head = (await readText(files, 'HEAD')).trim();
  if (!head.startsWith('ref: ')) return { id: head, branch: null };
  const ref = head.slice(5);
  const packed = (await readText(files, 'packed-refs'))
    .split('\n')
    .find((line) => line.endsWith(` ${ref}`));
  const id = (await readText(files, ref)).trim() || packed?.slice(0, 40);
  if (!id) throw new RepoError('empty');
  return { id, branch: ref.replace('refs/heads/', '') };
}

/** Los commits donde se cortó un clon con --depth. */
async function readShallow(files: GitFiles_t): Promise<Set<string>> {
  return new Set((await readText(files, 'shallow')).split('\n'));
}

async function readCommits(
  objects: GitObjects,
  head: string,
  shallow: Set<string>
): Promise<RawCommit_t[]> {
  const seen = new Set([head]);
  const commits: RawCommit_t[] = [];
  // Los nuevos se añaden al conjunto mientras se recorre.
  for (const sha of seen) {
    const commit = parseCommit(sha, decoder.decode(await objects.read(sha)));
    if (shallow.has(sha)) commit.parents = [];
    commits.push(commit);
    for (const parent of commit.parents) seen.add(parent);
  }
  return commits;
}

function parseCommit(sha: string, text: string): RawCommit_t {
  const end = text.indexOf('\n\n');
  const head = end < 0 ? text : text.slice(0, end);
  const [, author = '', email = '', time = '0'] =
    /^author (.*?) ?<([^>]*)> (-?\d+)/m.exec(head) ?? [];
  const [, committed = time] = /^committer .*> (-?\d+)/m.exec(head) ?? [];
  return {
    sha,
    tree: /^tree (\w+)/.exec(head)?.[1] ?? '',
    parents: [...head.matchAll(/^parent (\w+)$/gm)].map(([, id]) => id),
    title:
      end < 0
        ? ''
        : text
            .slice(end + 2)
            .trimStart()
            .split(/\r?\n/, 1)[0],
    author,
    email,
    time: Number(time),
    committed: Number(committed),
    files: []
  };
}

async function readFolder(
  objects: GitObjects,
  id: string | null
): Promise<Folder_t> {
  if (!id) return EMPTY;
  const known = folders.get(id);
  if (known) return known;
  const bytes = await objects.read(id);
  const folder: Folder_t = new Map();
  for (let at = 0; at < bytes.length; ) {
    const space = bytes.indexOf(32, at);
    const end = bytes.indexOf(0, space);
    folder.set(decoder.decode(bytes.subarray(space + 1, end)), {
      id: readId(bytes, end + 1),
      // El modo de una carpeta es 40000; los de los archivos empiezan por 1.
      isFolder: bytes[at] === 0x34
    });
    at = end + 21;
  }
  if (folders.size >= MAX_FOLDERS) folders.clear();
  folders.set(id, folder);
  return folder;
}

/** Apunta en `changes` lo que cambia entre dos carpetas y las que llevan dentro. */
async function compare(
  objects: GitObjects,
  before: string | null,
  after: string | null,
  path: string,
  changes: [Change_t, string][]
): Promise<void> {
  if (before === after) return;
  const old = await readFolder(objects, before);
  const now = await readFolder(objects, after);
  for (const name of new Set([...old.keys(), ...now.keys()])) {
    const a = old.get(name);
    const b = now.get(name);
    if (a?.id === b?.id) continue;
    const full = path + name;
    if (a?.isFolder || b?.isFolder)
      await compare(
        objects,
        a?.isFolder ? a.id : null,
        b?.isFolder ? b.id : null,
        `${full}/`,
        changes
      );
    const oldFile = a && !a.isFolder;
    const newFile = b && !b.isFolder;
    if (oldFile && newFile) changes.push(['M', full]);
    else if (newFile) changes.push(['A', full]);
    else if (oldFile) changes.push(['D', full]);
  }
}
