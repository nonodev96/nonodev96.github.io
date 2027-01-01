/**
 * Idiomas del portfolio. El español vive en la raíz (/proyectos) y el inglés
 * bajo /en con rutas traducidas (/en/projects).
 */
export type Lang_t = 'es' | 'en';

export const LANGS: readonly Lang_t[] = ['es', 'en'];

export type PageKey_t =
  'home' | 'projects' | 'workshops' | 'blog' | 'cv' | 'tools' | 'search';

/** Herramientas de /herramientas, en el orden en que se listan. */
export const TOOL_KEYS = [
  'pomodoro',
  'qr',
  'password',
  'contrast',
  'encoder',
  'pdf',
  'image',
  'video',
  'code',
  'share',
  'games'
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
    cv: 'cv',
    tools: 'herramientas',
    search: 'buscar'
  },
  en: {
    home: '',
    projects: 'projects',
    workshops: 'talks',
    blog: 'blog',
    cv: 'cv',
    tools: 'tools',
    search: 'search'
  }
};

/** El ancla de cada apartado del CV, en el orden en que salen: /cv/#premios. */
export const CV_SECTIONS = {
  es: {
    experience: 'experiencia',
    education: 'formacion',
    awards: 'premios',
    projects: 'proyectos',
    publications: 'publicaciones',
    skills: 'habilidades',
    certifications: 'certificaciones',
    talks: 'charlas',
    additional: 'idiomas'
  },
  en: {
    experience: 'experience',
    education: 'education',
    awards: 'awards',
    projects: 'projects',
    publications: 'publications',
    skills: 'skills',
    certifications: 'certifications',
    talks: 'talks',
    additional: 'languages'
  }
} satisfies Record<Lang_t, Record<string, string>>;

export type CvSection_t = keyof (typeof CV_SECTIONS)['es'];

/** Ruta de cada herramienta por idioma, dentro de la página `tools`. */
export const TOOL_PATHS: Record<Lang_t, Record<ToolKey_t, string>> = {
  es: {
    pomodoro: 'pomodoro',
    qr: 'generador-qr',
    password: 'generador-contrasenas',
    contrast: 'contraste-colores',
    encoder: 'codificador-base64-url',
    pdf: 'editor-pdf',
    image: 'editor-imagenes',
    video: 'editor-video',
    code: 'code-studio',
    share: 'compartir-archivos',
    games: 'juegos'
  },
  en: {
    pomodoro: 'pomodoro',
    qr: 'qr-generator',
    password: 'password-generator',
    contrast: 'color-contrast',
    encoder: 'base64-url-encoder',
    pdf: 'pdf-editor',
    image: 'image-editor',
    video: 'video-editor',
    code: 'code-studio',
    share: 'share-files',
    games: 'games'
  }
};

/** Tareas del editor de PDF, en el orden en que se listan. */
export const PDF_TASKS = [
  'merge',
  'split',
  'organize',
  'rotate',
  'images',
  'export',
  'text',
  'edit',
  'forms',
  'sign',
  'numbers',
  'watermark',
  'crop',
  'redact',
  'metadata'
] as const;

export type PdfTask_t = (typeof PDF_TASKS)[number];

/** Ruta de cada tarea por idioma, dentro de la herramienta `pdf`. */
export const PDF_TASK_PATHS: Record<Lang_t, Record<PdfTask_t, string>> = {
  es: {
    merge: 'unir',
    split: 'dividir',
    organize: 'ordenar',
    rotate: 'girar',
    images: 'imagenes-a-pdf',
    export: 'pdf-a-jpg',
    text: 'pdf-a-texto',
    edit: 'editar',
    forms: 'rellenar-formulario',
    sign: 'firmar',
    numbers: 'numerar-paginas',
    watermark: 'marca-de-agua',
    crop: 'recortar',
    redact: 'censurar',
    metadata: 'metadatos'
  },
  en: {
    merge: 'merge',
    split: 'split',
    organize: 'organize',
    rotate: 'rotate',
    images: 'images-to-pdf',
    export: 'pdf-to-jpg',
    text: 'pdf-to-text',
    edit: 'edit',
    forms: 'fill-form',
    sign: 'sign',
    numbers: 'page-numbers',
    watermark: 'watermark',
    crop: 'crop',
    redact: 'redact',
    metadata: 'metadata'
  }
};

/** Tareas del editor de imágenes, en el orden en que se listan. */
export const IMAGE_TASKS = [
  'crop',
  'rotate',
  'resize',
  'convert',
  'adjust',
  'background',
  'text',
  'hide',
  'metadata'
] as const;

export type ImageTask_t = (typeof IMAGE_TASKS)[number];

/** Ruta de cada tarea por idioma, dentro de la herramienta `image`. */
export const IMAGE_TASK_PATHS: Record<Lang_t, Record<ImageTask_t, string>> = {
  es: {
    crop: 'recortar',
    rotate: 'girar-voltear',
    resize: 'redimensionar',
    convert: 'comprimir-convertir',
    adjust: 'ajustar-color',
    background: 'quitar-fondo',
    text: 'texto-marca-de-agua',
    hide: 'pixelar-tapar',
    metadata: 'borrar-datos-ocultos'
  },
  en: {
    crop: 'crop',
    rotate: 'rotate-flip',
    resize: 'resize',
    convert: 'compress-convert',
    adjust: 'adjust-colors',
    background: 'remove-background',
    text: 'text-watermark',
    hide: 'pixelate-cover',
    metadata: 'remove-hidden-data'
  }
};

/** Tareas del editor de vídeo, en el orden en que se listan. */
export const VIDEO_TASKS = [
  'trim',
  'compress',
  'convert',
  'frames',
  'gif',
  'audio',
  'mute'
] as const;

export type VideoTask_t = (typeof VIDEO_TASKS)[number];

/** Ruta de cada tarea por idioma, dentro de la herramienta `video`. */
export const VIDEO_TASK_PATHS: Record<Lang_t, Record<VideoTask_t, string>> = {
  es: {
    trim: 'recortar',
    compress: 'comprimir',
    convert: 'convertir',
    frames: 'extraer-fotogramas',
    gif: 'video-a-gif',
    audio: 'extraer-audio',
    mute: 'quitar-audio'
  },
  en: {
    trim: 'trim',
    compress: 'compress',
    convert: 'convert',
    frames: 'extract-frames',
    gif: 'video-to-gif',
    audio: 'extract-audio',
    mute: 'remove-audio'
  }
};

/** Herramientas de Code Studio, en el orden en que se listan. */
export const CODE_TASKS = [
  'json',
  'csv',
  'regex',
  'jwt',
  'image',
  'history',
  'repository',
  'audit'
] as const;

export type CodeTask_t = (typeof CODE_TASKS)[number];

/** Ruta de cada una por idioma, dentro de la herramienta `code`. */
export const CODE_TASK_PATHS: Record<Lang_t, Record<CodeTask_t, string>> = {
  es: {
    json: 'json-studio',
    csv: 'csv-studio',
    regex: 'probador-regex',
    jwt: 'lector-jwt',
    image: 'codigo-a-imagen',
    history: 'historial-git',
    repository: 'visualizador-git',
    audit: 'auditor-paquetes'
  },
  en: {
    json: 'json-studio',
    csv: 'csv-studio',
    regex: 'regex-tester',
    jwt: 'jwt-decoder',
    image: 'code-to-image',
    history: 'git-history',
    repository: 'git-visualizer',
    audit: 'package-auditor'
  }
};

/** Juegos, en el orden en que se listan. */
export const GAME_TASKS = ['karaoke'] as const;

export type GameTask_t = (typeof GAME_TASKS)[number];

/** Ruta de cada juego por idioma, dentro de la herramienta `games`. */
export const GAME_TASK_PATHS: Record<Lang_t, Record<GameTask_t, string>> = {
  es: { karaoke: 'karaoke' },
  en: { karaoke: 'karaoke' }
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

/** URL absoluta (desde la raíz) de una tarea del editor de PDF. */
export function pdfTaskPath(lang: Lang_t, task: PdfTask_t): string {
  return `${toolPath(lang, 'pdf')}/${PDF_TASK_PATHS[lang][task]}`;
}

/** URL absoluta (desde la raíz) de una tarea del editor de imágenes. */
export function imageTaskPath(lang: Lang_t, task: ImageTask_t): string {
  return `${toolPath(lang, 'image')}/${IMAGE_TASK_PATHS[lang][task]}`;
}

/** URL absoluta (desde la raíz) de una tarea del editor de vídeo. */
export function videoTaskPath(lang: Lang_t, task: VideoTask_t): string {
  return `${toolPath(lang, 'video')}/${VIDEO_TASK_PATHS[lang][task]}`;
}

/** URL absoluta (desde la raíz) de una herramienta de Code Studio. */
export function codeTaskPath(lang: Lang_t, task: CodeTask_t): string {
  return `${toolPath(lang, 'code')}/${CODE_TASK_PATHS[lang][task]}`;
}

/** URL absoluta (desde la raíz) de un juego. */
export function gameTaskPath(lang: Lang_t, task: GameTask_t): string {
  return `${toolPath(lang, 'games')}/${GAME_TASK_PATHS[lang][task]}`;
}

/**
 * Ruta de una URL, sin parámetros y con las tildes sin codificar. El router la
 * da codificada (/blog/notaci%C3%B3n) y tanto routerLink como absoluteUrl
 * codifican la suya: sin esto saldría dos veces (%25C3%25B3) y daría 404.
 */
function splitUrl(url: string): string {
  const path = url.split(/[?#]/)[0] || '/';
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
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
    if (tool === 'pdf') {
      const task = PDF_TASKS.find((k) => PDF_TASK_PATHS[from][k] === tail[1]);
      if (task) return pdfTaskPath(to, task);
    }
    if (tool === 'image') {
      const task = IMAGE_TASKS.find(
        (k) => IMAGE_TASK_PATHS[from][k] === tail[1]
      );
      if (task) return imageTaskPath(to, task);
    }
    if (tool === 'video') {
      const task = VIDEO_TASKS.find(
        (k) => VIDEO_TASK_PATHS[from][k] === tail[1]
      );
      if (task) return videoTaskPath(to, task);
    }
    if (tool === 'code') {
      const task = CODE_TASKS.find((k) => CODE_TASK_PATHS[from][k] === tail[1]);
      if (task) return codeTaskPath(to, task);
    }
    if (tool === 'games') {
      const task = GAME_TASKS.find((k) => GAME_TASK_PATHS[from][k] === tail[1]);
      if (task) return gameTaskPath(to, task);
    }
    return tool ? toolPath(to, tool) : pagePath(to, 'tools');
  }
  const base = pagePath(to, key);
  return tail.length ? `${base}/${tail.join('/')}` : base;
}
