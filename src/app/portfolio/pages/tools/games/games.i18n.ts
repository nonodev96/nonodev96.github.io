import type { GameTask_t, Lang_t } from '@app/portfolio/i18n/lang';
import type { MicError_t } from './karaoke/audio';
import type { DemoKey_t } from './karaoke/demos';
import type { Grade_t } from './karaoke/score';

interface TaskMeta_t {
  title: string;
  /** Para buscadores, si el título no dice bastante por sí solo. */
  seoTitle?: string;
  /** Resumen de la tarjeta y de la página. */
  lead: string;
  /** Descripción para buscadores. */
  description: string;
}

const es = {
  allTasks: 'Todos los juegos',
  tasks: {
    karaoke: {
      title: 'Karaoke',
      seoTitle: 'Karaoke online con micrófono',
      lead: 'Enchufa un micrófono, elige una canción y canta con la letra en pantalla. Ni tu voz ni tus canciones salen del navegador.',
      description:
        'Karaoke gratis en el navegador: conecta tu micrófono, abre tus canciones con letra LRC o UltraStar, baja la voz original y consigue puntos al cantar.'
    }
  } as Record<GameTask_t, TaskMeta_t>,
  trastea: {
    title: 'Trastea',
    lead: 'Juego de ritmo para guitarra: toca con el teclado, en la pantalla del móvil o con una guitarra que funcione como mando. También abre canciones de Clone Hero.'
  },
  karaoke: {
    stage: 'Escenario',
    empty: 'Elige una canción para empezar.',
    loading: 'Preparando la canción…',
    noLyrics: 'Esta canción no tiene letra. Ábrela o pégala más abajo.',
    play: 'Reproducir',
    pause: 'Pausar',
    restart: 'Volver al principio',
    position: 'Posición en la canción',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de la pantalla completa',
    notes: 'Las notas de este verso y el tono de tu voz',
    points: 'puntos',
    again: 'Cantar otra vez',
    versesSung: 'versos cantados',
    of: 'de',
    grades: {
      star: '¡De escenario!',
      great: '¡Muy bien!',
      good: 'Bien cantado',
      practice: 'Otra vez y sale mejor'
    } satisfies Record<Grade_t, string>,
    song: 'Canción',
    demos: 'Canciones de prueba',
    demoTitles: {
      frere: 'Martinillo',
      twinkle: 'Estrellita, ¿dónde estás?'
    } satisfies Record<DemoKey_t, string>,
    own: 'Tus canciones',
    ownHelp:
      'Arrastra aquí el audio o el vídeo junto con su letra (.lrc, o .txt de UltraStar), o elígelos a la vez. Un vídeo de karaoke no necesita letra.',
    choose: 'Elegir archivos',
    paste: 'Pegar la letra',
    pasteHelp:
      'En LRC, en UltraStar o solo el texto, con un verso por línea. Si no lleva tiempos, los marcas mientras suena.',
    useLyrics: 'Usar esta letra',
    sync: 'Marca los tiempos',
    syncHelp:
      'Reproduce la canción y pulsa «Ahora» justo cuando empiece cada verso.',
    now: 'Ahora',
    undo: 'Deshacer',
    next: 'Después',
    saveLrc: 'Guardar la letra en LRC',
    offset: 'Retrasar o adelantar la letra',
    music: 'Volumen de la música',
    reduce: 'Atenuar la voz original',
    reduceHelp: 'Solo en canciones en estéreo. No siempre la quita del todo.',
    mic: 'Micrófono',
    connect: 'Conectar el micrófono',
    connecting: 'Conectando…',
    disconnect: 'Desconectar',
    device: 'Micrófono en uso',
    unnamed: 'Micrófono',
    level: 'Nivel del micrófono',
    levelHelp: 'Canta algo: la barra tiene que moverse.',
    hear: 'Oír mi voz por los altavoces',
    hearHelp:
      'Mejor con auriculares o con el micrófono lejos de los altavoces, para que no se acople.',
    voice: 'Volumen de la voz',
    echo: 'Eco',
    privacy: 'Tu voz no se graba ni se envía.',
    micErrors: {
      denied:
        'El navegador no tiene permiso para usar el micrófono. Dáselo en el icono que hay junto a la dirección de la página.',
      missing:
        'No se encuentra ningún micrófono. Enchúfalo y vuelve a intentarlo.',
      failed:
        'No se ha podido abrir el micrófono. Puede que otro programa lo esté usando.',
      lost: 'Se ha desconectado el micrófono.'
    } satisfies Record<MicError_t, string>,
    errors: {
      media: 'El navegador no puede reproducir este archivo.',
      lyrics: 'No se ha encontrado ninguna letra en ese texto.',
      file: 'Ese archivo no es un audio, un vídeo ni una letra.'
    }
  }
};

export type GamesUi_t = typeof es;

const en: GamesUi_t = {
  allTasks: 'All games',
  tasks: {
    karaoke: {
      title: 'Karaoke',
      seoTitle: 'Online karaoke with your microphone',
      lead: 'Plug in a microphone, pick a song and sing along to the lyrics on screen. Neither your voice nor your songs leave the browser.',
      description:
        'Free karaoke in your browser: connect your microphone, open your own songs with LRC or UltraStar lyrics, lower the original vocals and score points.'
    }
  },
  trastea: {
    title: 'Trastea',
    lead: 'A guitar rhythm game: play with the keyboard, on your phone’s screen or with a guitar controller. It also opens Clone Hero songs.'
  },
  karaoke: {
    stage: 'Stage',
    empty: 'Pick a song to start.',
    loading: 'Getting the song ready…',
    noLyrics: 'This song has no lyrics. Open or paste them below.',
    play: 'Play',
    pause: 'Pause',
    restart: 'Back to the start',
    position: 'Position in the song',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    notes: 'The notes of this line and the pitch of your voice',
    points: 'points',
    again: 'Sing again',
    versesSung: 'lines sung',
    of: 'of',
    grades: {
      star: 'Ready for the stage!',
      great: 'Very good!',
      good: 'Well sung',
      practice: 'Try again, it gets better'
    },
    song: 'Song',
    demos: 'Sample songs',
    demoTitles: {
      frere: 'Brother John',
      twinkle: 'Twinkle, Twinkle, Little Star'
    },
    own: 'Your songs',
    ownHelp:
      'Drop the audio or video here together with its lyrics (.lrc, or an UltraStar .txt), or choose both at once. A karaoke video needs no lyrics.',
    choose: 'Choose files',
    paste: 'Paste the lyrics',
    pasteHelp:
      'As LRC, UltraStar or just the text, one line per verse. If it has no times, you mark them while the song plays.',
    useLyrics: 'Use these lyrics',
    sync: 'Mark the times',
    syncHelp: 'Play the song and press “Now” right when each line starts.',
    now: 'Now',
    undo: 'Undo',
    next: 'Next',
    saveLrc: 'Save the lyrics as LRC',
    offset: 'Delay or advance the lyrics',
    music: 'Music volume',
    reduce: 'Reduce the original vocals',
    reduceHelp: 'Stereo songs only. It does not always remove them completely.',
    mic: 'Microphone',
    connect: 'Connect the microphone',
    connecting: 'Connecting…',
    disconnect: 'Disconnect',
    device: 'Microphone in use',
    unnamed: 'Microphone',
    level: 'Microphone level',
    levelHelp: 'Sing something: the bar should move.',
    hear: 'Hear my voice through the speakers',
    hearHelp:
      'Best with headphones, or with the microphone away from the speakers, so that it does not howl.',
    voice: 'Voice volume',
    echo: 'Echo',
    privacy: 'Your voice is neither recorded nor sent.',
    micErrors: {
      denied:
        'The browser is not allowed to use the microphone. Allow it from the icon next to the page address.',
      missing: 'No microphone was found. Plug it in and try again.',
      failed:
        'The microphone could not be opened. Another program may be using it.',
      lost: 'The microphone was disconnected.'
    },
    errors: {
      media: 'The browser cannot play this file.',
      lyrics: 'No lyrics were found in that text.',
      file: 'That file is not audio, video or lyrics.'
    }
  }
};

export const GAMES_UI: Record<Lang_t, GamesUi_t> = { es, en };
