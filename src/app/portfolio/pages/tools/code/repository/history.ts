/** Lo que hay que hacer con los commits antes de contarlos, vengan de donde vengan. */
import type { Change_t, Repo_t, RepoCommit_t } from './repository.types';

/** Un commit con lo que hace falta para ordenarlo y saber de quién es. */
export interface SourceCommit_t extends RepoCommit_t {
  parents: string[];
  /** Cuándo se guardó, en segundos. `time` es de cuando se escribió. */
  committed: number;
  email: string;
  /** Su usuario de GitHub. */
  login?: string;
}

/** Los que usa mucha gente, o ningún correo de verdad: no dicen quién es. */
const SHARED_EMAIL = /^(noreply@github\.com|[^@]*|.*@[^.]*)$/i;
const SHARED_NAME =
  /^(|root|admin|administrator|user|unknown|ubuntu|your name|you)$/i;

/**
 * Del más antiguo al más nuevo, y siempre los padres antes que los hijos: las fechas
 * pueden estar mal, o cambiadas al reescribir la historia.
 */
export function sortHistory<T extends SourceCommit_t>(commits: T[]): T[] {
  const bySha = new Map(commits.map((commit) => [commit.sha, commit]));
  const order = new Map<T, { time: number; at: number }>();
  for (const start of commits) {
    const stack = [start];
    while (stack.length) {
      const commit = stack[stack.length - 1];
      const parents = commit.parents.flatMap((sha) => bySha.get(sha) ?? []);
      const waiting = parents.filter((parent) => !order.has(parent));
      if (!order.has(commit) && waiting.length) {
        stack.push(...waiting);
        continue;
      }
      stack.pop();
      if (order.has(commit)) continue;
      let time = commit.committed;
      for (const parent of parents)
        time = Math.max(time, order.get(parent)!.time);
      order.set(commit, { time, at: order.size });
    }
  }
  return [...commits].sort((a, b) => {
    const x = order.get(a)!;
    const y = order.get(b)!;
    return x.time - y.time || x.at - y.at;
  });
}

/**
 * Da un solo nombre, el que más usa, a quien firma con varios. Son de la misma
 * persona los que comparten correo, usuario de GitHub o nombre.
 */
export function joinAuthors(commits: SourceCommit_t[]): void {
  const parents = new Map<string, string>();
  const find = (key: string): string => {
    let root = key;
    for (let up = parents.get(root); up !== undefined; up = parents.get(root))
      root = up;
    if (root !== key) parents.set(key, root);
    return root;
  };
  const keyOf = ({ author, email }: SourceCommit_t) => `${author}\n${email}`;
  const join = (a: string, b: string) => {
    const from = find(a);
    const to = find(b);
    if (from !== to) parents.set(from, to);
  };
  for (const commit of commits) {
    const { author, email, login } = commit;
    const key = keyOf(commit);
    if (!SHARED_EMAIL.test(email)) join(key, `email ${email.toLowerCase()}`);
    if (!SHARED_NAME.test(author)) join(key, `name ${author}`);
    if (login) join(key, `login ${login}`);
  }
  const names = new Map<string, Map<string, number>>();
  for (const commit of commits) {
    const person = find(keyOf(commit));
    const counts = names.get(person) ?? new Map<string, number>();
    counts.set(commit.author, (counts.get(commit.author) ?? 0) + 1);
    names.set(person, counts);
  }
  const best = new Map(
    [...names].map(([person, counts]) => [
      person,
      [...counts].reduce((a, b) => (b[1] > a[1] ? b : a))[0]
    ])
  );
  for (const commit of commits) commit.author = best.get(find(keyOf(commit)))!;
}

/**
 * Deja en `fixes` solo lo necesario para que, al recorrer los commits, los archivos
 * acaben siendo `files`. Si la historia está cortada, el primero pone los que ya había.
 */
export function settleFiles(
  commits: RepoCommit_t[],
  files: string[],
  isCut: boolean
): void {
  if (!commits.length) return;
  const present = new Set<string>();
  if (isCut) {
    const seen = new Set<string>();
    for (const { files: changes, fixes = [] } of commits)
      for (const [change, path] of [...fixes, ...changes]) {
        if (seen.has(path)) continue;
        seen.add(path);
        if (change !== 'A') present.add(path);
      }
    for (const path of files) if (!seen.has(path)) present.add(path);
  }
  const base = [...present];
  const last = commits[commits.length - 1];
  for (const commit of commits) {
    const fixes = (commit.fixes ?? []).filter(
      ([change, path]) => present.has(path) !== (change === 'A')
    );
    for (const [change, path] of [...fixes, ...commit.files])
      if (change === 'D') present.delete(path);
      else present.add(path);
    commit.fixes = fixes;
  }
  const real = new Set(files);
  for (const path of present)
    if (!real.has(path)) last.fixes!.push(['D', path]);
  for (const path of files)
    if (!present.has(path)) last.fixes!.push(['A', path]);
  if (base.length)
    commits[0].fixes = [
      ...base.map((path): ['A', string] => ['A', path]),
      ...commits[0].fixes!
    ];
}

/** Los archivos que había tras un commit. */
export interface Snapshot_t {
  at: number;
  files: string[];
}

/**
 * Reparte entre los commits lo que cambia de un momento conocido al siguiente. No se
 * sabe en cuál fue cada cosa, así que van en `fixes`: no son de su autor.
 */
export function outlineFiles(
  commits: RepoCommit_t[],
  snapshots: Snapshot_t[]
): void {
  for (const commit of commits) commit.fixes = [];
  let before = new Set<string>();
  let from = -1;
  for (const { at, files } of [...snapshots].sort((a, b) => a.at - b.at)) {
    const now = new Set(files);
    const changes: [change: Change_t, path: string][] = [
      ...[...before]
        .filter((path) => !now.has(path))
        .map((path): ['D', string] => ['D', path]),
      ...files
        .filter((path) => !before.has(path))
        .map((path): ['A', string] => ['A', path])
    ].sort((a, b) => (a[1] < b[1] ? -1 : 1));
    // Lo del primero ya estaba desde el principio.
    const room = from < 0 ? 1 : at - from;
    changes.forEach((change, i) => {
      const step = Math.floor((i * room) / changes.length);
      commits[from + 1 + step].fixes!.push(change);
    });
    before = now;
    from = at;
  }
}

/** Quita lo que solo hacía falta para prepararlos. */
export const toRepoCommits = (commits: SourceCommit_t[]): Repo_t['commits'] =>
  commits.map(({ sha, title, author, time, files, fixes }) => ({
    sha,
    title,
    author,
    time,
    files,
    ...(fixes?.length && { fixes })
  }));

export const firstTime = (commits: RepoCommit_t[]): number =>
  commits.reduce(
    (min, { time }) => Math.min(min, time),
    Number.POSITIVE_INFINITY
  );
