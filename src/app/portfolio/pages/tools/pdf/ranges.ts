/**
 * Convierte "1-3, 5, 8-" en grupos de posiciones desde 0: [[0,1,2],[4],[7,…]].
 * Devuelve null si algo no se entiende o se sale del documento.
 */
export function parseRanges(text: string, count: number): number[][] | null {
  const parts = text
    .split(/[,;]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (!parts.length) return null;
  const groups: number[][] = [];
  for (const part of parts) {
    const match = /^(\d+)?\s*(-)?\s*(\d+)?$/.exec(part);
    if (!match || (!match[1] && !match[3])) return null;
    const from = match[1] ? Number(match[1]) : 1;
    const to = match[3] ? Number(match[3]) : match[2] ? count : from;
    if (from < 1 || to > count || from > to) return null;
    groups.push(sequence(from - 1, to - from + 1));
  }
  return groups;
}

/** Grupos consecutivos de `size` páginas. */
export function chunkPages(count: number, size: number): number[][] {
  const groups: number[][] = [];
  for (let i = 0; i < count; i += size) {
    groups.push(sequence(i, Math.min(size, count - i)));
  }
  return groups;
}

function sequence(start: number, length: number): number[] {
  return Array.from({ length }, (_, i) => start + i);
}
