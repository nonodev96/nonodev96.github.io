import type { Lang_t, VideoTask_t } from '@app/portfolio/i18n/lang';
import type { Level_t } from './compress';
import type {
  AudioFormat_t,
  Container_t,
  VideoErrorCode_t
} from './video.types';

interface TaskMeta_t {
  title: string;
  /** Resumen de la tarjeta y de la página de la tarea. */
  lead: string;
  /** Descripción para buscadores. */
  description: string;
}

const es = {
  allTasks: 'Todas las tareas de vídeo',
  openVideo: 'Vídeo abierto',
  openHelp: 'Elige qué hacer con él, o ciérralo para empezar con otro.',
  restore: 'Volver al original',
  drop: 'Arrastra aquí tu vídeo o elígelo',
  dropHelp:
    'MP4, MOV, WebM o MKV. Se queda en tu dispositivo: no se sube a ningún servidor.',
  choose: 'Elegir vídeo',
  change: 'Abrir otro vídeo',
  close: 'Cerrar el vídeo',
  confirmClose: 'Se perderán los cambios que no hayas descargado. ¿Continuar?',
  loading: 'Abriendo el vídeo…',
  working: 'Procesando…',
  cancel: 'Cancelar',
  cancelled: 'Cancelado.',
  done: 'Descargado.',
  size: (size: string) => `Ocupa ${size}.`,
  sizes: (before: string, after: string) => `De ${before} a ${after}.`,
  preview: 'Vista previa',
  options: 'Opciones',
  silent: 'sin sonido',
  /** FFmpeg es la alternativa cuando no bastan los códecs del navegador. */
  ffmpeg: {
    read: 'Este navegador no sabe leer la imagen de este vídeo, pero FFmpeg sí.',
    open: 'FFmpeg abre muchos más formatos, como AVI, WMV o FLV. Pasa el vídeo a MP4 para poder usarlo aquí.',
    retry: 'Con FFmpeg puede que sí funcione.',
    load: 'Descargar FFmpeg (12 MB)',
    loading: 'Descargando FFmpeg…',
    ready: 'FFmpeg está listo.',
    converting: 'Pasando el vídeo a MP4…',
    help: 'Trabaja en tu dispositivo, así que el vídeo sigue sin subirse a ningún sitio. Es bastante más lento. Es software libre:',
    licence: 'licencia GPL',
    source: 'código fuente'
  },
  range: {
    title: 'Tramo',
    start: 'Inicio',
    end: 'Final',
    startHere: 'Empezar aquí',
    endHere: 'Acabar aquí',
    play: 'Reproducir el tramo',
    all: 'Todo el vídeo',
    length: (time: string) => `Dura ${time}.`,
    help: 'Arrastra los extremos de la tira o escribe los tiempos. Con el teclado: flechas, y Mayús + flechas para ir de segundo en segundo.'
  },
  trim: {
    mode: 'Tipo de corte',
    modes: { fast: 'Rápido', exact: 'Exacto' },
    fast: 'No pierde calidad y tarda muy poco, pero solo puede empezar en un fotograma clave.',
    exact:
      'Empieza en el instante justo. Vuelve a codificar la imagen, así que tarda más.',
    keyFrame: (time: string) =>
      `Empezará en ${time}, el fotograma clave anterior.`
  },
  compress: {
    level: 'Cuánto comprimir',
    levels: {
      light: 'Poco',
      medium: 'Medio',
      strong: 'Mucho'
    } satisfies Record<Level_t, string>,
    bySize: 'Hasta un tamaño',
    megabytes: 'Tamaño máximo (MB)',
    side: 'Resolución',
    auto: 'Automática',
    same: (w: number, h: number) => `La que tiene (${w} × ${h})`,
    about: (size: string) => `Ocupará unos ${size}, a`,
    max: (size: string) => `Ocupará ${size} como máximo, a`,
    fits: 'El vídeo ya ocupa menos que eso.',
    impossible:
      'El vídeo es demasiado largo para ese tamaño. Pide más MB o recórtalo antes.',
    blurry:
      'Es poco espacio para tantos píxeles y puede verse borroso. Mejor con menos resolución.',
    help: 'Se guarda en MP4 (H.264). Comprimir quita calidad, así que conserva el original.',
    adjusting: 'Ha salido un poco grande. Ajustando el tamaño…'
  },
  convert: {
    format: 'Formato nuevo',
    formats: {
      mp4: 'MP4',
      mov: 'MOV',
      webm: 'WebM',
      mkv: 'MKV'
    } satisfies Record<Container_t, string>,
    notes: {
      mp4: 'Se abre en cualquier sitio: móviles, televisores, redes sociales…',
      mov: 'El de Apple, para editarlo en iMovie o Final Cut.',
      webm: 'Pensado para páginas web.',
      mkv: 'Admite cualquier vídeo sin tocarlo, pero no todos los reproductores lo abren.'
    } satisfies Record<Container_t, string>,
    copy: 'La imagen de este vídeo se copia tal cual, sin perder calidad.',
    encode:
      'Hay que volver a codificar la imagen, así que tarda más y puede cambiar lo que ocupa.'
  },
  frames: {
    mode: 'Qué fotogramas',
    modes: { pick: 'Los que elija', every: 'Cada cierto tiempo' },
    previous: 'Fotograma anterior',
    next: 'Fotograma siguiente',
    add: 'Añadir este fotograma',
    remove: 'Quitar el fotograma de',
    list: 'Fotogramas elegidos',
    pickHelp:
      'Para el vídeo donde quieras y añade el fotograma. Si no añades ninguno, se descarga el que se ve.',
    every: 'Segundos entre fotogramas',
    count: (n: number) =>
      n === 1 ? 'Saldrá 1 imagen.' : `Saldrán ${n} imágenes.`,
    tooMany: (max: number) =>
      `Son demasiadas: el máximo es ${max}. Separa más los fotogramas o acorta el tramo.`,
    format: 'Formato',
    quality: 'Calidad',
    size: (w: number, h: number) =>
      `Se guardan a ${w} × ${h} px, el tamaño del vídeo.`
  },
  gif: {
    width: 'Ancho',
    frameRate: 'Fotogramas por segundo',
    colors: 'Colores',
    loop: 'Repetir sin parar',
    create: 'Crear GIF',
    result: 'GIF creado',
    help: 'Los GIF pesan mucho. Para que ocupe menos: tramo corto, menos ancho y menos fotogramas.',
    tooLong: (max: number) => `Elige un tramo de ${max} segundos como máximo.`,
    summary: (w: number, h: number, n: number) =>
      `${w} × ${h} px, ${n} fotogramas.`
  },
  audio: {
    format: 'Formato',
    formats: {
      mp3: 'MP3',
      original: 'El original',
      wav: 'WAV'
    } satisfies Record<AudioFormat_t, string>,
    notes: {
      mp3: 'Se abre en cualquier sitio.',
      original: 'Copia el sonido tal cual, sin perder calidad.',
      wav: 'Sin comprimir, para seguir editándolo. Ocupa unos 10 MB por minuto.'
    } satisfies Record<AudioFormat_t, string>,
    bitrate: 'Calidad (kbit/s)'
  },
  mute: {
    help: 'La imagen se copia tal cual, sin perder calidad.'
  },
  noAudio: 'Este vídeo no tiene sonido.',
  privacyNote:
    'Al guardar también se quitan la ubicación, la fecha y los demás datos que añade la cámara.',
  names: {
    label: 'Nombre del archivo',
    placeholder: 'El que ya tiene',
    result: 'Se guardará como:'
  },
  /** Lo que se añade al nombre del archivo, sin tildes por si acaso. */
  suffix: {
    trim: 'recortado',
    compress: 'comprimido',
    mute: 'sin-audio',
    frames: 'fotogramas'
  },
  download: 'Descargar',
  downloadAll: (n: number) => `Descargar los ${n} en ZIP`,
  carryOn: 'Aplicar y seguir con otra tarea',
  errors: {
    unreadable:
      'No es un vídeo que se pueda abrir. Funcionan los MP4, MOV, WebM y MKV, y otros con FFmpeg.',
    noVideo: 'Este archivo no tiene imagen, solo sonido.',
    noAudio: 'Este vídeo no tiene sonido.',
    larger:
      'Este vídeo ya está muy comprimido y así no ocuparía menos. Prueba con más compresión o menos resolución.',
    target:
      'No se ha podido dejar en ese tamaño. Pide más MB, baja la resolución o recorta el vídeo antes.',
    download:
      'No se ha podido descargar FFmpeg. Comprueba la conexión y vuelve a probar.',
    codec: 'Este navegador no sabe leer o guardar el formato de este vídeo.',
    export:
      'No se ha podido completar. Si el vídeo es muy grande, puede que falte memoria: prueba con un tramo más corto.'
  } satisfies Record<VideoErrorCode_t, string>,
  tasks: {
    trim: {
      title: 'Recortar vídeo',
      lead: 'Quédate con un tramo: marca dónde empieza y dónde acaba.',
      description:
        'Recorta la duración de un vídeo MP4, MOV, WebM o MKV en el navegador, sin perder calidad, gratis, sin registro y sin subir el archivo.'
    },
    compress: {
      title: 'Comprimir vídeo',
      lead: 'Haz que ocupe menos: elige cuánto comprimirlo o el tamaño máximo.',
      description:
        'Comprime un vídeo para que ocupe menos: elige cuánto, un tamaño máximo en MB o menos resolución, gratis, sin registro y sin subir el archivo.'
    },
    convert: {
      title: 'Convertir vídeo',
      lead: 'Pásalo a MP4, MOV, WebM o MKV.',
      description:
        'Convierte un vídeo a MP4, MOV, WebM o MKV en el navegador, también HEVC, AVI o WMV, gratis, sin registro y sin subir el archivo.'
    },
    frames: {
      title: 'Extraer fotogramas',
      lead: 'Guarda como imagen el instante que quieras, o uno cada pocos segundos.',
      description:
        'Saca fotogramas de un vídeo en PNG, JPG o WebP a tamaño completo: los que elijas o uno cada pocos segundos, gratis y sin subir el archivo.'
    },
    gif: {
      title: 'Pasar vídeo a GIF',
      lead: 'Convierte un tramo corto en una animación, con el tamaño y la fluidez que elijas.',
      description:
        'Convierte un tramo de un vídeo en un GIF animado: elige el ancho, los fotogramas por segundo y los colores, gratis y sin subir el archivo.'
    },
    audio: {
      title: 'Extraer el audio',
      lead: 'Guarda el sonido de un vídeo en MP3, en WAV o tal cual, sin perder calidad.',
      description:
        'Extrae el audio de un vídeo en MP3, en WAV o en su formato original, entero o solo un tramo, gratis, sin registro y sin subir el archivo.'
    },
    mute: {
      title: 'Quitar el audio',
      lead: 'Deja el vídeo sin sonido y con la misma calidad de imagen.',
      description:
        'Quita el sonido de un vídeo MP4, MOV, WebM o MKV en segundos y sin perder calidad de imagen, gratis, sin registro y sin subir el archivo.'
    }
  } satisfies Record<VideoTask_t, TaskMeta_t>
};

export type VideoUi_t = typeof es;

const en: VideoUi_t = {
  allTasks: 'All video tasks',
  openVideo: 'Open video',
  openHelp: 'Choose what to do with it, or close it to start with another one.',
  restore: 'Back to the original',
  drop: 'Drop your video here or choose it',
  dropHelp:
    'MP4, MOV, WebM or MKV. It stays on your device: nothing is uploaded to a server.',
  choose: 'Choose video',
  change: 'Open another video',
  close: 'Close the video',
  confirmClose: 'Changes you have not downloaded will be lost. Continue?',
  loading: 'Opening the video…',
  working: 'Processing…',
  cancel: 'Cancel',
  cancelled: 'Cancelled.',
  done: 'Downloaded.',
  size: (size) => `It takes up ${size}.`,
  sizes: (before, after) => `From ${before} to ${after}.`,
  preview: 'Preview',
  options: 'Options',
  silent: 'no sound',
  ffmpeg: {
    read: 'This browser cannot read the picture of this video, but FFmpeg can.',
    open: 'FFmpeg opens many more formats, such as AVI, WMV or FLV. It turns the video into an MP4 so you can use it here.',
    retry: 'It may work with FFmpeg.',
    load: 'Download FFmpeg (12 MB)',
    loading: 'Downloading FFmpeg…',
    ready: 'FFmpeg is ready.',
    converting: 'Turning the video into an MP4…',
    help: 'It works on your device, so the video is still not uploaded anywhere. It is considerably slower. It is free software:',
    licence: 'GPL licence',
    source: 'source code'
  },
  range: {
    title: 'Section',
    start: 'Start',
    end: 'End',
    startHere: 'Start here',
    endHere: 'End here',
    play: 'Play the section',
    all: 'Whole video',
    length: (time) => `It lasts ${time}.`,
    help: 'Drag the ends of the strip or type the times. With the keyboard: arrows, and Shift + arrows to move one second at a time.'
  },
  trim: {
    mode: 'Type of cut',
    modes: { fast: 'Fast', exact: 'Exact' },
    fast: 'It loses no quality and takes very little time, but it can only start on a key frame.',
    exact:
      'It starts at the exact moment. The picture is encoded again, so it takes longer.',
    keyFrame: (time) => `It will start at ${time}, the previous key frame.`
  },
  compress: {
    level: 'How much to compress',
    levels: { light: 'A little', medium: 'Medium', strong: 'A lot' },
    bySize: 'Down to a size',
    megabytes: 'Maximum size (MB)',
    side: 'Resolution',
    auto: 'Automatic',
    same: (w, h) => `The one it has (${w} × ${h})`,
    about: (size) => `It will take up about ${size}, at`,
    max: (size) => `It will take up ${size} at most, at`,
    fits: 'The video already takes up less than that.',
    impossible:
      'The video is too long for that size. Allow more MB or trim it first.',
    blurry:
      'That is little space for so many pixels and it may look blurry. A lower resolution works better.',
    help: 'It is saved as MP4 (H.264). Compressing loses quality, so keep the original.',
    adjusting: 'It came out slightly too big. Adjusting the size…'
  },
  convert: {
    format: 'New format',
    formats: { mp4: 'MP4', mov: 'MOV', webm: 'WebM', mkv: 'MKV' },
    notes: {
      mp4: 'It opens anywhere: phones, TVs, social networks…',
      mov: 'Apple’s format, to edit it in iMovie or Final Cut.',
      webm: 'Made for web pages.',
      mkv: 'It takes any video untouched, but not every player opens it.'
    },
    copy: 'The picture of this video is copied as it is, with no quality loss.',
    encode:
      'The picture has to be encoded again, so it takes longer and the file size may change.'
  },
  frames: {
    mode: 'Which frames',
    modes: { pick: 'The ones I choose', every: 'At regular intervals' },
    previous: 'Previous frame',
    next: 'Next frame',
    add: 'Add this frame',
    remove: 'Remove the frame at',
    list: 'Chosen frames',
    pickHelp:
      'Pause the video wherever you want and add the frame. If you add none, the one on screen is downloaded.',
    every: 'Seconds between frames',
    count: (n) =>
      n === 1 ? 'You will get 1 image.' : `You will get ${n} images.`,
    tooMany: (max) =>
      `That is too many: the maximum is ${max}. Space the frames further apart or shorten the section.`,
    format: 'Format',
    quality: 'Quality',
    size: (w, h) => `They are saved at ${w} × ${h} px, the size of the video.`
  },
  gif: {
    width: 'Width',
    frameRate: 'Frames per second',
    colors: 'Colors',
    loop: 'Loop forever',
    create: 'Create GIF',
    result: 'GIF created',
    help: 'GIFs are heavy. To make it smaller: a short section, less width and fewer frames.',
    tooLong: (max) => `Choose a section of ${max} seconds at most.`,
    summary: (w, h, n) => `${w} × ${h} px, ${n} frames.`
  },
  audio: {
    format: 'Format',
    formats: { mp3: 'MP3', original: 'The original', wav: 'WAV' },
    notes: {
      mp3: 'It opens anywhere.',
      original: 'It copies the sound as it is, with no quality loss.',
      wav: 'Uncompressed, to keep editing it. It takes about 10 MB per minute.'
    },
    bitrate: 'Quality (kbit/s)'
  },
  mute: {
    help: 'The picture is copied as it is, with no quality loss.'
  },
  noAudio: 'This video has no sound.',
  privacyNote:
    'Saving also removes the location, the date and any other data added by the camera.',
  names: {
    label: 'File name',
    placeholder: 'The one it has',
    result: 'It will be saved as:'
  },
  suffix: {
    trim: 'trimmed',
    compress: 'compressed',
    mute: 'no-audio',
    frames: 'frames'
  },
  download: 'Download',
  downloadAll: (n) => `Download all ${n} as ZIP`,
  carryOn: 'Apply and continue with another task',
  errors: {
    unreadable:
      'This is not a video that can be opened. MP4, MOV, WebM and MKV work, and others with FFmpeg.',
    noVideo: 'This file has no picture, only sound.',
    noAudio: 'This video has no sound.',
    larger:
      'This video is already very compressed and would not get smaller this way. Try more compression or a lower resolution.',
    target:
      'It could not be brought down to that size. Allow more MB, lower the resolution or trim the video first.',
    download:
      'FFmpeg could not be downloaded. Check your connection and try again.',
    codec: 'This browser cannot read or save the format of this video.',
    export:
      'It could not be completed. If the video is very large, there may not be enough memory: try a shorter section.'
  },
  tasks: {
    trim: {
      title: 'Trim video',
      lead: 'Keep one section: mark where it starts and where it ends.',
      description:
        'Trim the length of an MP4, MOV, WebM or MKV video in your browser with no quality loss, free, with no sign-up and without uploading the file.'
    },
    compress: {
      title: 'Compress video',
      lead: 'Make it smaller: choose how much to compress it or the maximum size.',
      description:
        'Compress a video to make it smaller: choose how much, a maximum size in MB or a lower resolution, free, with no sign-up and no uploads.'
    },
    convert: {
      title: 'Convert video',
      lead: 'Turn it into an MP4, MOV, WebM or MKV.',
      description:
        'Convert a video to MP4, MOV, WebM or MKV in your browser, HEVC, AVI and WMV included, free, with no sign-up and without uploading the file.'
    },
    frames: {
      title: 'Extract frames',
      lead: 'Save any moment as an image, or one every few seconds.',
      description:
        'Get frames from a video as full-size PNG, JPG or WebP: the ones you choose or one every few seconds, free and without uploading the file.'
    },
    gif: {
      title: 'Video to GIF',
      lead: 'Turn a short section into an animation, with the size and smoothness you choose.',
      description:
        'Turn a section of a video into an animated GIF: choose the width, the frames per second and the colors, free and without uploading the file.'
    },
    audio: {
      title: 'Extract the audio',
      lead: 'Save the sound of a video as MP3, WAV or as it is, with no quality loss.',
      description:
        'Extract the audio of a video as MP3, WAV or in its original format, all of it or one section, free, with no sign-up and no uploads.'
    },
    mute: {
      title: 'Remove the audio',
      lead: 'Leave the video silent with the same picture quality.',
      description:
        'Remove the sound of an MP4, MOV, WebM or MKV video in seconds with no loss of picture quality, free, with no sign-up and no uploads.'
    }
  }
};

export const VIDEO_UI: Record<Lang_t, VideoUi_t> = { es, en };
