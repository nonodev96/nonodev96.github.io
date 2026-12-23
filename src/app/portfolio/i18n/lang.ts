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
  | 'cv'
  | 'tools';

/** Herramientas de /herramientas, en el orden en que se listan. */
export const TOOL_KEYS = [
  'pomodoro',
  'qr',
  'password',
  'contrast',
  'encoder',
  'pdf'
] as const;

export type ToolKey_t = (typeof TOOL_KEYS)[number];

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
    cv: 'cv',
    tools: 'herramientas'
  },
  en: {
    home: '',
    projects: 'projects',
    workshops: 'talks',
    blog: 'blog',
    awards: 'awards',
    cv: 'cv',
    tools: 'tools'
  }
};

/** Ruta de cada herramienta por idioma, dentro de la página `tools`. */
export const TOOL_PATHS: Record<Lang_t, Record<ToolKey_t, string>> = {
  es: {
    pomodoro: 'pomodoro',
    qr: 'generador-qr',
    password: 'generador-contrasenas',
    contrast: 'contraste-colores',
    encoder: 'codificador-base64-url',
    pdf: 'editor-pdf'
  },
  en: {
    pomodoro: 'pomodoro',
    qr: 'qr-generator',
    password: 'password-generator',
    contrast: 'color-contrast',
    encoder: 'base64-url-encoder',
    pdf: 'pdf-editor'
  }
};

/** Prefijo de URL de cada idioma. */
export const LANG_PREFIX: Record<Lang_t, string> = { es: '', en: '/en' };

/** URL absoluta (desde la raíz) de una página en un idioma. */
export function pagePath(lang: Lang_t, key: PageKey_t): string {
  const path = PAGE_PATHS[lang][key];
  return `${LANG_PREFIX[lang]}/${path}`.replace(/\/$/, '') || '/';
}

/** URL absoluta (desde la raíz) de una herramienta en un idioma. */
export function toolPath(lang: Lang_t, tool: ToolKey_t): string {
  return `${pagePath(lang, 'tools')}/${TOOL_PATHS[lang][tool]}`;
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
  if (key === 'tools' && tail.length) {
    const tool = TOOL_KEYS.find((k) => TOOL_PATHS[from][k] === tail[0]);
    return tool ? toolPath(to, tool) : pagePath(to, 'tools');
  }
  const base = pagePath(to, key);
  return tail.length ? `${base}/${tail.join('/')}` : base;
}
