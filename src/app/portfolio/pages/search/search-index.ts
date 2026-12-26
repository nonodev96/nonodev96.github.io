import type { Lang_t } from '@app/portfolio/i18n/lang';

/** Una página del índice que escribe scripts/search-index.mjs. */
interface Page_t {
  path: string;
  title: string;
  description: string;
  text: string;
}

interface IndexedPage_t extends Page_t {
  search: { title: string; description: string; text: string };
}

export interface Result_t {
  path: string;
  title: string;
  /** Lo que rodea a la primera coincidencia, o la descripción. */
  excerpt: string;
}

const EXCERPT = 180;

/**
 * Sin tildes ni mayúsculas. Conserva la longitud, para que una posición valga
 * también en el texto original.
 */
const fold = (text: string) =>
  Array.from(text, (char) => {
    const plain = char
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
    return plain.length === char.length ? plain : char;
  }).join('');

const indexes = new Map<Lang_t, Promise<IndexedPage_t[]>>();

/** El índice de un idioma. Se descarga una vez, con la primera búsqueda. */
export function loadIndex(lang: Lang_t): Promise<IndexedPage_t[]> {
  let index = indexes.get(lang);
  if (!index) {
    index = fetch(`/search-${lang}.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`search-${lang}: ${response.status}`);
        return response.json() as Promise<Page_t[]>;
      })
      .then((pages) =>
        pages.map((page) => ({
          ...page,
          search: {
            title: fold(page.title),
            description: fold(page.description),
            text: fold(page.text)
          }
        }))
      );
    // Si falla, la próxima búsqueda lo vuelve a intentar.
    index.catch(() => indexes.delete(lang));
    indexes.set(lang, index);
  }
  return index;
}

const count = (text: string, word: string) =>
  Math.min(text.split(word).length - 1, 10);

/** Las páginas que tienen todas las palabras, de más a menos relevante. */
export function searchPages(pages: IndexedPage_t[], query: string): Result_t[] {
  const words = [...new Set(fold(query).split(/\s+/).filter(Boolean))];
  if (!words.length) return [];
  return pages
    .map((page) => {
      const { title, description, text } = page.search;
      const scores = words.map(
        (word) =>
          count(title, word) * 20 +
          count(description, word) * 5 +
          count(text, word)
      );
      const total = scores.includes(0)
        ? 0
        : scores.reduce((sum, score) => sum + score, 0);
      return { page, total };
    })
    .filter(({ total }) => total > 0)
    .sort((a, b) => b.total - a.total)
    .map(({ page }) => ({
      path: page.path,
      title: page.title,
      excerpt: excerptOf(page, words)
    }));
}

function excerptOf(page: IndexedPage_t, words: string[]): string {
  if (words.some((word) => page.search.description.includes(word))) {
    return page.description;
  }
  const at = page.search.text.indexOf(words[0]);
  if (at < 0) return page.description;
  // Empieza y termina en palabras completas.
  const from = page.text.lastIndexOf(' ', Math.max(at - 60, 0)) + 1;
  const end = page.text.indexOf(' ', from + EXCERPT);
  const to = end < 0 ? page.text.length : end;
  return `${from ? '…' : ''}${page.text.slice(from, to)}${to < page.text.length ? '…' : ''}`;
}
