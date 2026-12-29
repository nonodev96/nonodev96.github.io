import type { RepoCommit_t } from './repository.types';

export interface Count_t {
  name: string;
  count: number;
}

export interface Day_t {
  date: Date;
  count: number;
  /** De 0, sin commits, a 4. */
  level: number;
}

/** De más a menos; con los mismos, por nombre. */
function ranking(names: Iterable<string>): Count_t[] {
  const counts = new Map<string, number>();
  for (const name of names) counts.set(name, (counts.get(name) ?? 0) + 1);
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export const topAuthors = (commits: RepoCommit_t[]): Count_t[] =>
  ranking(commits.map(({ author }) => author));

/** En cuántos commits cambia cada archivo. */
export const topFiles = (commits: RepoCommit_t[]): Count_t[] =>
  ranking(commits.flatMap(({ files }) => files.map(([, path]) => path)));

/** Los archivos de cada extensión. Sin extensión, su nombre: Dockerfile, .gitignore… */
export const fileTypes = (paths: string[]): Count_t[] =>
  ranking(paths.map(fileType));

export function fileType(path: string): string {
  const name = path.slice(path.lastIndexOf('/') + 1);
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(dot).toLowerCase() : name;
}

export const yearOf = ({ time }: RepoCommit_t): number =>
  new Date(time * 1000).getFullYear();

const dayKey = (date: Date) => `${date.getMonth()}-${date.getDate()}`;

/** Los commits de cada día de un año. */
export function calendar(commits: RepoCommit_t[], year: number): Day_t[] {
  const counts = new Map<string, number>();
  for (const commit of commits) {
    if (yearOf(commit) !== year) continue;
    const key = dayKey(new Date(commit.time * 1000));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const max = Math.max(1, ...counts.values());
  const days: Day_t[] = [];
  for (
    let date = new Date(year, 0, 1);
    date.getFullYear() === year;
    date = new Date(year, date.getMonth(), date.getDate() + 1)
  ) {
    const count = counts.get(dayKey(date)) ?? 0;
    days.push({ date, count, level: Math.ceil((count / max) * 4) });
  }
  return days;
}
