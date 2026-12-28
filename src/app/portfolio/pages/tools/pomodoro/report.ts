import type { FocusEntry_t } from '@app/services/pomodoro/pomodoro-log.service';

export const RANGES = ['week', 'month', 'year'] as const;
export type Range_t = (typeof RANGES)[number];

export interface Bucket_t {
  start: Date;
  seconds: number;
}

/** Inicio del periodo (lunes, día 1 o 1 de enero) a `offset` periodos de hoy. */
export function periodStart(range: Range_t, offset: number, now: Date): Date {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (range === 'year') return new Date(y + offset, 0, 1);
  if (range === 'month') return new Date(y, m + offset, 1);
  const monday = now.getDate() - ((now.getDay() + 6) % 7);
  return new Date(y, m, monday + offset * 7);
}

/** Un tramo por día, o por mes en la vista anual. */
export function buckets(
  entries: FocusEntry_t[],
  range: Range_t,
  start: Date,
  end: Date
): Bucket_t[] {
  const result: Bucket_t[] = [];
  const [y, m, d] = [start.getFullYear(), start.getMonth(), start.getDate()];
  for (let i = 0; ; i++) {
    const from = range === 'year' ? new Date(y, i, 1) : new Date(y, m, d + i);
    if (from >= end) break;
    const to =
      range === 'year' ? new Date(y, i + 1, 1) : new Date(y, m, d + i + 1);
    result.push({ start: from, seconds: total(between(entries, from, to)) });
  }
  return result;
}

export function between(entries: FocusEntry_t[], from: Date, to: Date) {
  return entries.filter((e) => e.start >= +from && e.start < +to);
}

export function total(entries: FocusEntry_t[]): number {
  return entries.reduce((sum, e) => sum + e.seconds, 0);
}

/** Días seguidos con concentración hasta hoy, o hasta ayer si hoy aún no hay. */
export function streak(entries: FocusEntry_t[], now: Date): number {
  const days = new Set(entries.map((e) => new Date(e.start).toDateString()));
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(day.toDateString())) day.setDate(day.getDate() - 1);
  let count = 0;
  while (days.has(day.toDateString())) {
    count++;
    day.setDate(day.getDate() - 1);
  }
  return count;
}

export function activeDays(entries: FocusEntry_t[]): number {
  return new Set(entries.map((e) => new Date(e.start).toDateString())).size;
}

/** Tiempo por proyecto o tarea, de mayor a menor. */
export function totalsBy(entries: FocusEntry_t[], key: 'project' | 'task') {
  const totals = new Map<string, number>();
  for (const e of entries) {
    totals.set(e[key], (totals.get(e[key]) ?? 0) + e.seconds);
  }
  return [...totals]
    .map(([name, seconds]) => ({ name, seconds }))
    .sort((a, b) => b.seconds - a.seconds);
}

/** Tope del eje, en horas, con una mitad también redonda. */
export function axisHours(maxSeconds: number): number {
  const hours = maxSeconds / 3600;
  return (
    [0.5, 1, 2, 4, 6, 8, 10, 12, 16, 20, 40, 60, 80].find((h) => h >= hours) ??
    Math.ceil(hours / 100) * 100
  );
}

/** Historial en CSV (con BOM, para que Excel lea bien los acentos). */
export function toCsv(entries: FocusEntry_t[], header: string[]): string {
  const cell = (value: string | number) =>
    `"${String(value).replace(/"/g, '""')}"`;
  const pad = (n: number) => String(n).padStart(2, '0');
  const rows = entries.map((e) => {
    const d = new Date(e.start);
    return [
      `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      `${pad(d.getHours())}:${pad(d.getMinutes())}`,
      e.project,
      e.task,
      (e.seconds / 60).toFixed(1),
      e.completed ? 1 : 0
    ];
  });
  return `\ufeff${[header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;
}
