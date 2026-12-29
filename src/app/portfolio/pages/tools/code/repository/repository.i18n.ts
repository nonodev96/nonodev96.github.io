import type { Lang_t } from '@app/portfolio/i18n/lang';
import type { GithubErrorCode_t } from '../history/github';
import { GITHUB_TOKEN_UI } from '../shared/github-token.i18n';
import type { RepoErrorCode_t } from './repository.types';

const es = {
  local: 'De tu ordenador',
  localHelp:
    'Elige la carpeta de un proyecto con Git. Se lee aquí, en tu navegador, sin subir nada y sin límite de commits por hora.',
  pick: 'Elegir carpeta',
  github: 'De GitHub',
  githubHelp:
    'Se leen hasta 800 commits. Saber qué archivos cambia cada uno gasta una petición: si hay para todos se leen todos, y si no, de diez en diez según bajas por la página. Lo ya leído se guarda en tu navegador para gastar menos.',
  input: 'Dirección del repositorio',
  open: 'Ver repositorio',
  tokenTitle: 'Repositorios privados o más commits',
  tokenHelp:
    'Sin token, GitHub admite 60 peticiones por hora. Con uno son 5000: se leen enteros repositorios de miles de commits, y puedes abrir tus repositorios privados.',
  reading: 'Leyendo la historia…',
  cancel: 'Cancelar',
  commits: 'Commits',
  authors: 'Autores',
  files: 'Archivos ahora',
  since: 'Primer commit',
  until: 'Último commit',
  cut: (n: string) =>
    `La actividad y los autores son de los ${n} commits más recientes.`,
  shallow:
    'La historia no está entera: faltan los commits más antiguos, como en un clon con --depth.',
  latest: (n: string) =>
    `Solo con los últimos ${n} commits: saber qué archivos cambia cada uno gasta una petición a GitHub.`,
  animation: {
    title: 'Animación',
    canvas:
      'Animación: cada punto es un archivo, junto a los de su carpeta, y los autores van hacia lo que cambian',
    error:
      'No se puede dibujar aquí: hace falta WebGL2. Prueba a actualizar el navegador o a activar la aceleración gráfica.',
    retry: 'Volver a intentarlo',
    play: 'Reproducir',
    pause: 'Pausar',
    previous: 'Commit anterior',
    next: 'Commit siguiente',
    position: 'Momento de la historia',
    speed: 'Velocidad',
    names: 'Nombres',
    chase: 'Seguir la acción',
    types: 'Archivos de cada tipo en este momento',
    zoomIn: 'Acercar',
    zoomOut: 'Alejar',
    showAll: 'Ver todo',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    legend: 'Cada punto es un archivo, con un color por tipo.',
    withMouse:
      'Señálalo para ver su ruta, arrastra para moverte y haz doble clic o usa Ctrl y la rueda para acercarte.',
    withTouch:
      'Tócalo para ver su ruta. Con dos dedos te mueves y te acercas, y con dos toques te acercas a ese punto. A pantalla completa también te mueves con un dedo.',
    added: 'Añade',
    modified: 'Cambia',
    removed: 'Borra'
  },
  onGithub: 'Ver en GitHub',
  another: 'Abrir otro repositorio',
  keep: 'Seguir con este',
  others: 'Otros',
  fewer: 'Menos',
  busier: 'Más',
  older: 'Añadir más antiguos',
  readingOlder: 'Pidiendo más commits…',
  scroll: 'Al llegar aquí se piden más commits.',
  outlining: 'Mirando cómo creció el repositorio…',
  completing: (done: string, total: string) =>
    `Leyendo toda la historia: ${done} de ${total} commits.`,
  whole:
    'No está entero porque sin token GitHub solo admite 60 peticiones por hora. Con un token, o desde la carpeta de tu ordenador, se lee todo.',
  outlined: (n: string) =>
    `En los últimos ${n} commits se ve quién cambia cada archivo. En los anteriores, los archivos aparecen en un momento aproximado.`,
  only: (author: string) => `Solo lo de ${author}.`,
  everyone: 'Ver todos los autores',
  activity: 'Actividad',
  year: 'Año',
  calendar: (n: string, year: number) =>
    `${n} ${n === '1' ? 'commit' : 'commits'} en ${year}`,
  day: (date: string, n: number) =>
    `${date}: ${n} ${n === 1 ? 'commit' : 'commits'}`,
  authorsHelp:
    'Por número de commits. Si alguien firma con varios nombres, sale el que más usa. Pulsa uno para ver solo lo suyo.',
  unknown: 'Sin nombre',
  hot: 'Archivos más cambiados',
  hotHelp: 'En cuántos commits cambian. Pulsa uno para ver su historial.',
  hotNote: 'En cuántos commits cambian.',
  types: 'Tipos de archivo',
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
    ...GITHUB_TOKEN_UI.es.errors,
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
    'Up to 800 commits are read. Finding out which files each one changes uses one request: if there are enough, all are read, and if not, ten at a time as you scroll down the page. What has been read is saved in your browser to use fewer requests.',
  input: 'Repository address',
  open: 'View repository',
  tokenTitle: 'Private repositories or more commits',
  tokenHelp:
    'Without a token, GitHub allows 60 requests per hour. With one you get 5000: repositories with thousands of commits are read in full, and you can open your private repositories.',
  reading: 'Reading the history…',
  cancel: 'Cancel',
  commits: 'Commits',
  authors: 'Authors',
  files: 'Files now',
  since: 'First commit',
  until: 'Latest commit',
  cut: (n) => `Activity and authors are from the latest ${n} commits.`,
  shallow:
    'The history is not complete: the oldest commits are missing, as in a clone made with --depth.',
  latest: (n) =>
    `Only the latest ${n} commits: finding out which files each one changes uses one request to GitHub.`,
  animation: {
    title: 'Animation',
    canvas:
      'Animation: each dot is a file, next to the others in its folder, and authors move towards what they change',
    error:
      'It cannot be drawn here: it needs WebGL2. Try updating your browser or turning on graphics acceleration.',
    retry: 'Try again',
    play: 'Play',
    pause: 'Pause',
    previous: 'Previous commit',
    next: 'Next commit',
    position: 'Point in history',
    speed: 'Speed',
    names: 'Names',
    chase: 'Follow the action',
    types: 'Files of each type at this point',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    showAll: 'Show all',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    legend: 'Each dot is a file, with a color for each type.',
    withMouse:
      'Point at it to see its path, drag to move around, and double-click or use Ctrl and the wheel to zoom.',
    withTouch:
      'Tap it to see its path. Use two fingers to move and zoom, or double-tap to zoom in there. In full screen you can also move with one finger.',
    added: 'Adds',
    modified: 'Changes',
    removed: 'Deletes'
  },
  onGithub: 'See on GitHub',
  another: 'Open another repository',
  keep: 'Keep this one',
  others: 'Others',
  fewer: 'Less',
  busier: 'More',
  older: 'Add older ones',
  readingOlder: 'Requesting more commits…',
  scroll: 'More commits are requested when you get here.',
  outlining: 'Checking how the repository grew…',
  completing: (done, total) =>
    `Reading the whole history: ${done} of ${total} commits.`,
  whole:
    'It is not complete because GitHub only allows 60 requests per hour without a token. With a token, or from the folder on your computer, all of it is read.',
  outlined: (n) =>
    `In the latest ${n} commits you can see who changes each file. In the older ones, files appear at roughly the right time.`,
  only: (author) => `Only the work of ${author}.`,
  everyone: 'Show all authors',
  activity: 'Activity',
  year: 'Year',
  calendar: (n, year) => `${n} ${n === '1' ? 'commit' : 'commits'} in ${year}`,
  day: (date, n) => `${date}: ${n} ${n === 1 ? 'commit' : 'commits'}`,
  authorsHelp:
    'By number of commits. If someone signs with several names, the one they use most is shown. Press one to see only their work.',
  unknown: 'No name',
  hot: 'Most changed files',
  hotHelp: 'In how many commits they change. Press one to see its history.',
  hotNote: 'In how many commits they change.',
  types: 'File types',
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
    ...GITHUB_TOKEN_UI.en.errors,
    tooLarge: 'It is too large to show here.',
    binary: 'It cannot be read.',
    network: 'Could not connect to GitHub. Try again.'
  },
  limitUntil: (time) =>
    `Wait until ${time} or use a token. You can also open the folder from your computer.`
};

export const REPOSITORY_UI: Record<Lang_t, typeof es> = { es, en };
