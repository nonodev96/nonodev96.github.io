/**
 * Idiomas del portfolio. El español vive en la raíz (/proyectos) y el inglés
 * bajo /en con rutas traducidas (/en/projects).
 */
export type Lang_t = 'es' | 'en';

export const LANGS: readonly Lang_t[] = ['es', 'en'];

export type PageKey_t =
  | 'home'
  | 'projects'
  | 'workshops'
  | 'blog'
  | 'awards'
  | 'cv';

/**
 * Ruta de cada página por idioma, sin la barra inicial. `workshops` es la
 * página de charlas y talleres (antes /talleres, que redirige a /charlas).
 */
export const PAGE_PATHS: Record<Lang_t, Record<PageKey_t, string>> = {
  es: {
    home: '',
    projects: 'proyectos',
    workshops: 'charlas',
    blog: 'blog',
    awards: 'premios',
    cv: 'cv'
  },
  en: {
    home: '',
    projects: 'projects',
    workshops: 'talks',
    blog: 'blog',
    awards: 'awards',
    cv: 'cv'
  }
};

/** Prefijo de URL de cada idioma. */
export const LANG_PREFIX: Record<Lang_t, string> = { es: '', en: '/en' };

/** URL absoluta (desde la raíz) de una página en un idioma. */
export function pagePath(lang: Lang_t, key: PageKey_t): string {
  const path = PAGE_PATHS[lang][key];
  return `${LANG_PREFIX[lang]}/${path}`.replace(/\/$/, '') || '/';
}

function splitUrl(url: string): string {
  return url.split(/[?#]/)[0] || '/';
}

export function langFromUrl(url: string): Lang_t {
  const path = splitUrl(url);
  return path === '/en' || path.startsWith('/en/') ? 'en' : 'es';
}

/**
 * Traduce una URL del portfolio al otro idioma:
 * /proyectos -> /en/projects, /blog/slug -> /en/blog/slug y viceversa.
 * Si la página no tiene equivalente, lleva a la portada.
 */
export function translateUrl(url: string, to: Lang_t): string {
  const path = splitUrl(url);
  const from = langFromUrl(path);
  const rest = path.slice(LANG_PREFIX[from].length) || '/';
  const [first = '', ...tail] = rest.split('/').filter(Boolean);
  const key = (Object.keys(PAGE_PATHS[from]) as PageKey_t[]).find(
    (k) => PAGE_PATHS[from][k] === first
  );
  if (!key) return pagePath(to, 'home');
  const base = pagePath(to, key);
  return tail.length ? `${base}/${tail.join('/')}` : base;
}
