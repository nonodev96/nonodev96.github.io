import type { Lang_t } from '@app/portfolio/i18n/lang';
import type { GithubErrorCode_t } from '../history/github';
import type { RepoErrorCode_t } from './repository.types';

const es = {
  local: 'De tu ordenador',
  localHelp:
    'Elige la carpeta de un proyecto con Git. Se lee aquí, en tu navegador, sin subir nada y sin límite de commits por hora.',
  pick: 'Elegir carpeta',
  github: 'De GitHub',
  githubHelp:
    'Sin identificarte salen los últimos 40 commits, y gasta casi todas las 60 peticiones por hora que admite GitHub. Con un token, los últimos 500.',
  input: 'Dirección del repositorio',
  open: 'Ver repositorio',
  tokenTitle: 'Repositorios privados o más commits',
  token: 'Token de GitHub (opcional)',
  tokenNote:
    'Solo se envía a GitHub y se borra al cerrar esta pestaña. Para repositorios privados, dale solo permiso de lectura del contenido (Contents: Read-only).',
  tokenLink: 'Crear un token',
  reading: 'Leyendo la historia…',
  cancel: 'Cancelar',
  commits: 'Commits',
  authors: 'Autores',
  files: 'Archivos ahora',
  since: 'Primer commit',
  until: 'Último commit',
  cut: (n: string) =>
    `Son los ${n} commits más recientes: hay otros más antiguos.`,
  animation: {
    title: 'Animación',
    canvas:
      'Animación: cada punto es un archivo, junto a los de su carpeta, y los autores van hacia lo que cambian',
    error:
      'No se puede dibujar aquí: hace falta WebGL2. Prueba a actualizar el navegador o a activar la aceleración gráfica.',
    retry: 'Volver a intentarlo',
    play: 'Reproducir',
    pause: 'Pausar',
    position: 'Momento de la historia',
    speed: 'Velocidad',
    names: 'Nombres',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    showAll: 'Ver todo',
    fullscreen: 'Pantalla completa',
    legend:
      'Cada punto es un archivo, con un color por tipo. Señálalo para ver su ruta, y arrastra para moverte.',
    added: 'Añade',
    modified: 'Cambia',
    removed: 'Borra'
  },
  only: (author: string) => `Solo lo de ${author}.`,
  everyone: 'Ver todos los autores',
  activity: 'Actividad',
  year: 'Año',
  calendar: (n: string, year: number) =>
    `${n} ${n === '1' ? 'commit' : 'commits'} en ${year}`,
  day: (date: string, n: number) =>
    `${date}: ${n} ${n === 1 ? 'commit' : 'commits'}`,
  authorsHelp: 'Por número de commits. Pulsa uno para ver solo lo suyo.',
  unknown: 'Sin nombre',
  hot: 'Archivos más cambiados',
  hotHelp: 'En cuántos commits cambian. Pulsa uno para ver su historial.',
  hotNote: 'En cuántos commits cambian.',
  types: 'Tipos de archivo',
  typesHelp: 'Los que tiene ahora.',
  more: 'Ver más',
  less: 'Ver menos',
  errors: {
    notRepo:
      'En esa carpeta no hay un repositorio de Git. Elige la que tiene dentro la carpeta .git, que suele estar oculta.',
    empty: 'El repositorio aún no tiene commits.',
    unsupported:
      'Este repositorio usa un formato de Git que aquí no se puede leer.',
    incomplete:
      'Faltan partes de la historia. Pasa con los clones parciales: prueba con uno completo.',
    unreadable: 'No se ha podido leer la carpeta. Vuelve a elegirla.',
    url: 'Escribe la dirección de un repositorio, como https://github.com/usuario/proyecto.',
    notFound:
      'No existe, o es privado. Si es privado, hace falta un token que pueda leerlo.',
    limit: 'Has llegado al límite de peticiones de GitHub.',
    token: 'GitHub no acepta el token. Puede estar mal copiado o caducado.',
    tooLarge: 'Es demasiado grande para verlo aquí.',
    binary: 'No se puede leer.',
    network: 'No se ha podido conectar con GitHub. Prueba otra vez.'
  } satisfies Record<RepoErrorCode_t | GithubErrorCode_t, string>,
  limitUntil: (time: string) =>
    `Espera hasta las ${time} o usa un token. También puedes abrir la carpeta desde tu ordenador.`
};

const en: typeof es = {
  local: 'From your computer',
  localHelp:
    'Choose the folder of a project that uses Git. It is read here, in your browser, with no upload and no hourly commit limit.',
  pick: 'Choose folder',
  github: 'From GitHub',
  githubHelp:
    'Without signing in you get the latest 40 commits, which uses most of the 60 requests per hour GitHub allows. With a token, the latest 500.',
  input: 'Repository address',
  open: 'View repository',
  tokenTitle: 'Private repositories or more commits',
  token: 'GitHub token (optional)',
  tokenNote:
    'It is only sent to GitHub and is deleted when you close this tab. For private repositories, give it read-only access to the contents (Contents: Read-only).',
  tokenLink: 'Create a token',
  reading: 'Reading the history…',
  cancel: 'Cancel',
  commits: 'Commits',
  authors: 'Authors',
  files: 'Files now',
  since: 'First commit',
  until: 'Latest commit',
  cut: (n) => `These are the latest ${n} commits: there are older ones.`,
  animation: {
    title: 'Animation',
    canvas:
      'Animation: each dot is a file, next to the others in its folder, and authors move towards what they change',
    error:
      'It cannot be drawn here: it needs WebGL2. Try updating your browser or turning on graphics acceleration.',
    retry: 'Try again',
    play: 'Play',
    pause: 'Pause',
    position: 'Point in history',
    speed: 'Speed',
    names: 'Names',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    showAll: 'Show all',
    fullscreen: 'Full screen',
    legend:
      'Each dot is a file, with a color for each type. Point at it to see its path, and drag to move around.',
    added: 'Adds',
    modified: 'Changes',
    removed: 'Deletes'
  },
  only: (author) => `Only the work of ${author}.`,
  everyone: 'Show all authors',
  activity: 'Activity',
  year: 'Year',
  calendar: (n, year) => `${n} ${n === '1' ? 'commit' : 'commits'} in ${year}`,
  day: (date, n) => `${date}: ${n} ${n === 1 ? 'commit' : 'commits'}`,
  authorsHelp: 'By number of commits. Press one to see only their work.',
  unknown: 'No name',
  hot: 'Most changed files',
  hotHelp: 'In how many commits they change. Press one to see its history.',
  hotNote: 'In how many commits they change.',
  types: 'File types',
  typesHelp: 'The ones it has now.',
  more: 'Show more',
  less: 'Show less',
  errors: {
    notRepo:
      'There is no Git repository in that folder. Choose the one that contains the .git folder, which is usually hidden.',
    empty: 'The repository has no commits yet.',
    unsupported: 'This repository uses a Git format that cannot be read here.',
    incomplete:
      'Parts of the history are missing. This happens with partial clones: try a full one.',
    unreadable: 'The folder could not be read. Choose it again.',
    url: 'Enter the address of a repository, such as https://github.com/user/project.',
    notFound:
      'It does not exist, or it is private. If it is private, you need a token that can read it.',
    limit: 'You have reached the GitHub request limit.',
    token: 'GitHub rejects the token. It may be miscopied or expired.',
    tooLarge: 'It is too large to show here.',
    binary: 'It cannot be read.',
    network: 'Could not connect to GitHub. Try again.'
  },
  limitUntil: (time) =>
    `Wait until ${time} or use a token. You can also open the folder from your computer.`
};

export const REPOSITORY_UI: Record<Lang_t, typeof es> = { es, en };
