import type { ImageTask_t, Lang_t } from '@app/portfolio/i18n/lang';
import type { ImageErrorCode_t } from './image.types';

interface TaskMeta_t {
  title: string;
  /** Resumen de la tarjeta y de la página de la tarea. */
  lead: string;
  /** Descripción para buscadores. */
  description: string;
}

const es = {
  allTasks: 'Todas las tareas de imagen',
  openImages: 'Imágenes abiertas',
  openHelp:
    'Elige qué hacer con ellas, o vacía la lista para empezar de nuevo.',
  restore: 'Volver a las originales',
  drop: 'Arrastra aquí tus imágenes, pégalas o elígelas',
  dropHelp:
    'JPG, PNG, WebP, AVIF, HEIC, GIF o SVG. Puedes abrir varias a la vez. Las animaciones se quedan en su primer fotograma.',
  dropMetadata:
    'JPG, PNG, WebP, AVIF, HEIC o GIF. Puedes abrir varias a la vez.',
  choose: 'Elegir imágenes',
  add: 'Añadir imágenes',
  undo: 'Deshacer',
  clear: 'Vaciar',
  confirmClear: 'Se quitarán todas las imágenes y los cambios. ¿Continuar?',
  images: 'Imágenes',
  remove: 'Quitar',
  linked: 'Los mismos ajustes para todas las imágenes',
  preview: 'Vista previa',
  compare: 'Comparar el antes y el después',
  before: 'Antes',
  after: 'Después',
  measuring: 'Calculando cuánto ocupa…',
  options: 'Opciones',
  loading: 'Abriendo imágenes…',
  working: (n: number, total: number) =>
    total === 1 ? 'Preparando la imagen…' : `Preparando ${n} de ${total}…`,
  removing: 'Buscando el fondo… La primera vez se descarga el modelo.',
  done: 'Descargado.',
  sizes: (before: string, after: string, change: string) =>
    `De ${before} a ${after} (${change}).`,
  suffix: 'editada',
  image: 'imagen',
  /** Nombre del ZIP, sin tildes por si acaso. */
  zip: 'imagenes',
  download: 'Descargar',
  downloadAll: (n: number) => `Descargar las ${n} en ZIP`,
  downloadOne: 'Solo la que se ve',
  carryOn: 'Aplicar y seguir con otra tarea',
  format: 'Formato',
  same: 'El mismo',
  quality: 'Calidad',
  colors: 'Número de colores',
  allColors: 'Todos, sin perder calidad',
  colorsNote:
    'Con menos colores, el PNG pesa mucho menos. Va bien en capturas, logos y dibujos; en fotos se nota más.',
  avifNote:
    'El AVIF suele ocupar menos que el JPG con la misma calidad, pero tarda más en guardarse y algunos programas aún no lo abren.',
  names: {
    label: 'Nombre de los archivos',
    placeholder: 'El que ya tienen',
    result: 'Se guardará como:',
    first: 'Empezar a numerar en'
  },
  presets: {
    title: 'Mis preajustes',
    name: 'Nombre del preajuste',
    placeholder: 'Por ejemplo, blog',
    save: 'Guardar',
    delete: 'Borrar el preajuste',
    help: 'Guarda estas opciones, con el formato y la calidad, para repetirlas otro día. Se quedan en este navegador.',
    saved: (name: string) => `Preajuste «${name}» guardado.`
  },
  privacyNote:
    'Al guardar también se quitan la ubicación y los demás datos ocultos de la foto.',
  whiteNote:
    'El JPG no admite transparencia: lo transparente quedará en blanco.',
  width: 'Ancho (px)',
  height: 'Alto (px)',
  color: 'Color',
  size: 'Tamaño',
  boxHelp:
    'Arrastra el recuadro para moverlo y sus esquinas para cambiarlo de tamaño. Con el teclado: flechas, y Mayús + flechas para el tamaño.',
  markHelp: 'Arrástralo para moverlo, o usa las flechas del teclado.',
  crop: {
    box: 'Zona que se conserva',
    ratio: 'Proporción',
    free: 'Libre',
    margins: 'Márgenes',
    trim: 'Quitar márgenes vacíos',
    trimHelp: 'Ajusta el recorte a lo que hay en cada imagen.',
    nothingToTrim: 'Esta imagen no tiene márgenes vacíos.',
    networks: 'Tamaño para redes',
    none: 'Ninguno',
    presets: {
      profile: 'Foto de perfil',
      square: 'Publicación cuadrada',
      portrait: 'Publicación vertical',
      story: 'Historia o vídeo corto',
      thumbnail: 'Miniatura de vídeo',
      link: 'Vista previa de un enlace',
      header: 'Cabecera de perfil'
    },
    output: (w: number, h: number) => `Se guardará a ${w} × ${h} px.`
  },
  rotate: {
    left: 'Girar a la izquierda',
    right: 'Girar a la derecha',
    flipX: 'Voltear en horizontal',
    flipY: 'Voltear en vertical',
    angle: 'Enderezar',
    angleHelp: 'Se recorta lo justo para que no queden esquinas vacías.'
  },
  resize: {
    mode: 'Cómo cambiar el tamaño',
    modes: { pixels: 'Píxeles', percent: 'Porcentaje' },
    percent: 'Porcentaje del original',
    locked: 'Mantener las proporciones',
    result: (from: string, to: string) => `De ${from} a ${to} px.`,
    enlarged: 'Al ampliar no se gana detalle: la imagen se verá más blanda.'
  },
  adjust: {
    brightness: 'Brillo',
    contrast: 'Contraste',
    saturation: 'Saturación',
    gray: 'Blanco y negro',
    reset: 'Restablecer'
  },
  background: {
    start: 'Quitar el fondo',
    help: 'Funciona con personas, animales, objetos y logos que destaquen sobre el fondo. La primera vez descarga unos 20 MB; la imagen no sale de tu navegador.',
    fill: 'Fondo nuevo',
    fills: { transparent: 'Transparente', color: 'Color' },
    note: 'Con pelo muy fino, cristal u objetos pegados al fondo, los bordes pueden no quedar perfectos.'
  },
  text: {
    add: 'Añadir texto',
    logo: 'Añadir logo',
    sample: 'Texto',
    text: 'Texto',
    logoLabel: 'Logo',
    font: 'Letra',
    fonts: { sans: 'Sin remates', serif: 'Con remates', mono: 'Monoespaciada' },
    bold: 'Negrita',
    angle: 'Giro',
    opacity: 'Opacidad',
    tile: 'Repetir por toda la imagen',
    delete: 'Quitar',
    list: 'Textos y logos',
    empty: 'Añade un texto o un logo para empezar.'
  },
  hide: {
    help: 'Dibuja un recuadro sobre cada cara, matrícula o dato que quieras ocultar.',
    center: 'Añadir una zona en el centro',
    style: 'Cómo ocultarlo',
    styles: { pixelate: 'Pixelar', solid: 'Tapar' },
    detail: 'Tamaño de los cuadros',
    area: 'Zona oculta',
    delete: 'Quitar la zona',
    count: (n: number) => (n === 1 ? '1 zona marcada' : `${n} zonas marcadas`),
    note: 'Para textos y números usa «Tapar»: a veces se pueden adivinar aunque estén pixelados.'
  },
  metadata: {
    found: 'Lo que cuenta esta imagen',
    nothing: 'No se han encontrado datos personales en esta imagen.',
    unknown:
      'No se han podido leer los datos de esta imagen. Al guardarla se quitan igualmente.',
    gps: 'Ubicación',
    map: 'Ver en el mapa',
    date: 'Fecha',
    camera: 'Cámara',
    serial: 'Número de serie',
    software: 'Programa',
    author: 'Autor',
    description: 'Descripción',
    note: 'Los JPG, PNG y WebP se limpian sin volver a comprimirlos, así que no pierden calidad. Los demás formatos se vuelven a guardar.',
    download: 'Descargar sin datos ocultos'
  },
  errors: {
    unreadable: 'no es una imagen que el navegador pueda abrir.',
    large: 'es demasiado grande para este navegador.',
    export: 'no se ha podido guardar.',
    model:
      'no se ha podido procesar. Comprueba la conexión y vuelve a intentarlo.'
  } satisfies Record<ImageErrorCode_t, string>,
  tasks: {
    crop: {
      title: 'Recortar imagen',
      lead: 'Quédate con la parte que quieras, a mano, con una proporción fija o a medida para redes.',
      description:
        'Recorta fotos en el navegador, a mano, con proporción 1:1, 4:5 o 16:9 o al tamaño de las redes sociales. Gratis, sin registro y sin subirlas.'
    },
    rotate: {
      title: 'Girar y voltear',
      lead: 'Gira, voltea como en un espejo o endereza un horizonte torcido.',
      description:
        'Gira, voltea y endereza una foto o muchas a la vez desde el navegador, gratis, sin registro y sin subirlas a ningún servidor.'
    },
    resize: {
      title: 'Redimensionar',
      lead: 'Cambia el tamaño en píxeles o en porcentaje, de una imagen o de todas a la vez.',
      description:
        'Cambia el tamaño de una o varias imágenes en píxeles o en porcentaje, manteniendo las proporciones, gratis y sin subirlas a ningún servidor.'
    },
    convert: {
      title: 'Comprimir y convertir',
      lead: 'Pasa a JPG, PNG, WebP o AVIF y elige la calidad viendo cuánto ocupa antes y después.',
      description:
        'Comprime imágenes y conviértelas a JPG, PNG, WebP o AVIF, también desde HEIC, viendo cuánto ocupan antes y después. Gratis y sin subir archivos.'
    },
    adjust: {
      title: 'Ajustar el color',
      lead: 'Cambia el brillo, el contraste y la saturación, o pásala a blanco y negro.',
      description:
        'Ajusta el brillo, el contraste y la saturación de tus fotos o pásalas a blanco y negro, de una en una o todas a la vez, sin subirlas.'
    },
    background: {
      title: 'Quitar el fondo',
      lead: 'Déjalo transparente o cámbialo por un color, en fotos de personas, objetos y logos.',
      description:
        'Quita el fondo de fotos de personas, objetos y logos con IA en tu navegador: transparente o de un color, gratis y sin subir la imagen.'
    },
    text: {
      title: 'Texto y marca de agua',
      lead: 'Escribe sobre la foto o pon tu nombre o tu logo, en una esquina o por toda la imagen.',
      description:
        'Añade texto, tu logo o una marca de agua repetida a una foto o a muchas a la vez, con la transparencia que quieras y sin subirlas.'
    },
    hide: {
      title: 'Pixelar o tapar',
      lead: 'Oculta caras, matrículas o datos antes de compartir una foto.',
      description:
        'Pixela o tapa caras, matrículas y datos personales de una foto desde el navegador, gratis, sin registro y sin subirla a ningún servidor.'
    },
    metadata: {
      title: 'Borrar datos ocultos',
      lead: 'Mira si la foto guarda dónde y cuándo se hizo, y quítalo sin perder calidad.',
      description:
        'Consulta y borra la ubicación GPS, la fecha y los demás datos EXIF de tus fotos sin perder calidad y sin subirlas a ningún servidor.'
    }
  } satisfies Record<ImageTask_t, TaskMeta_t>
};

type ImageUi_t = typeof es;

const en: ImageUi_t = {
  allTasks: 'All image tasks',
  openImages: 'Open images',
  openHelp: 'Choose what to do with them, or clear the list to start over.',
  restore: 'Back to the originals',
  drop: 'Drop your images here, paste them or choose them',
  dropHelp:
    'JPG, PNG, WebP, AVIF, HEIC, GIF or SVG. You can open several at once. Animations keep only their first frame.',
  dropMetadata:
    'JPG, PNG, WebP, AVIF, HEIC or GIF. You can open several at once.',
  choose: 'Choose images',
  add: 'Add images',
  undo: 'Undo',
  clear: 'Clear',
  confirmClear: 'All images and changes will be removed. Continue?',
  images: 'Images',
  remove: 'Remove',
  linked: 'Same settings for every image',
  preview: 'Preview',
  compare: 'Compare before and after',
  before: 'Before',
  after: 'After',
  measuring: 'Working out the size…',
  options: 'Options',
  loading: 'Opening images…',
  working: (n: number, total: number) =>
    total === 1 ? 'Preparing the image…' : `Preparing ${n} of ${total}…`,
  removing: 'Finding the background… The first time, the model is downloaded.',
  done: 'Downloaded.',
  sizes: (before: string, after: string, change: string) =>
    `From ${before} to ${after} (${change}).`,
  suffix: 'edited',
  image: 'image',
  zip: 'images',
  download: 'Download',
  downloadAll: (n: number) => `Download all ${n} as ZIP`,
  downloadOne: 'Only the one shown',
  carryOn: 'Apply and continue with another task',
  format: 'Format',
  same: 'Same',
  quality: 'Quality',
  colors: 'Number of colors',
  allColors: 'All of them, no quality loss',
  colorsNote:
    'With fewer colors, a PNG is much smaller. It suits screenshots, logos and drawings; in photos it is more noticeable.',
  avifNote:
    'AVIF is usually smaller than JPG at the same quality, but it takes longer to save and some programs cannot open it yet.',
  names: {
    label: 'File names',
    placeholder: 'Keep their own',
    result: 'It will be saved as:',
    first: 'Start numbering at'
  },
  presets: {
    title: 'My presets',
    name: 'Preset name',
    placeholder: 'For example, blog',
    save: 'Save',
    delete: 'Delete preset',
    help: 'Save these options, with the format and quality, to reuse them another day. They stay in this browser.',
    saved: (name: string) => `Preset “${name}” saved.`
  },
  privacyNote:
    'Saving also removes the location and other hidden data from the photo.',
  whiteNote: 'JPG has no transparency: transparent areas will turn white.',
  width: 'Width (px)',
  height: 'Height (px)',
  color: 'Color',
  size: 'Size',
  boxHelp:
    'Drag the box to move it and its corners to resize it. With the keyboard: arrow keys, and Shift + arrows to resize.',
  markHelp: 'Drag it to move it, or use the arrow keys.',
  crop: {
    box: 'Area to keep',
    ratio: 'Aspect ratio',
    free: 'Free',
    margins: 'Margins',
    trim: 'Trim empty margins',
    trimHelp: 'Fits the crop to the content of each image.',
    nothingToTrim: 'This image has no empty margins.',
    networks: 'Social media size',
    none: 'None',
    presets: {
      profile: 'Profile picture',
      square: 'Square post',
      portrait: 'Portrait post',
      story: 'Story or short video',
      thumbnail: 'Video thumbnail',
      link: 'Link preview',
      header: 'Profile header'
    },
    output: (w: number, h: number) => `It will be saved at ${w} × ${h} px.`
  },
  rotate: {
    left: 'Rotate left',
    right: 'Rotate right',
    flipX: 'Flip horizontally',
    flipY: 'Flip vertically',
    angle: 'Straighten',
    angleHelp: 'It is cropped just enough to leave no empty corners.'
  },
  resize: {
    mode: 'How to resize',
    modes: { pixels: 'Pixels', percent: 'Percentage' },
    percent: 'Percentage of the original',
    locked: 'Keep proportions',
    result: (from: string, to: string) => `From ${from} to ${to} px.`,
    enlarged: 'Enlarging adds no detail: the image will look softer.'
  },
  adjust: {
    brightness: 'Brightness',
    contrast: 'Contrast',
    saturation: 'Saturation',
    gray: 'Black and white',
    reset: 'Reset'
  },
  background: {
    start: 'Remove the background',
    help: 'It works with people, animals, objects and logos that stand out from the background. The first time it downloads about 20 MB; the image never leaves your browser.',
    fill: 'New background',
    fills: { transparent: 'Transparent', color: 'Color' },
    note: 'With very fine hair, glass or objects that blend into the background, edges may not be perfect.'
  },
  text: {
    add: 'Add text',
    logo: 'Add logo',
    sample: 'Text',
    text: 'Text',
    logoLabel: 'Logo',
    font: 'Font',
    fonts: { sans: 'Sans serif', serif: 'Serif', mono: 'Monospace' },
    bold: 'Bold',
    angle: 'Rotation',
    opacity: 'Opacity',
    tile: 'Repeat across the whole image',
    delete: 'Remove',
    list: 'Texts and logos',
    empty: 'Add a text or a logo to start.'
  },
  hide: {
    help: 'Draw a box over each face, license plate or piece of data you want to hide.',
    center: 'Add an area in the center',
    style: 'How to hide it',
    styles: { pixelate: 'Pixelate', solid: 'Cover' },
    detail: 'Block size',
    area: 'Hidden area',
    delete: 'Remove the area',
    count: (n: number) => (n === 1 ? '1 area marked' : `${n} areas marked`),
    note: 'For text and numbers use “Cover”: they can sometimes be guessed even when pixelated.'
  },
  metadata: {
    found: 'What this image reveals',
    nothing: 'No personal data was found in this image.',
    unknown:
      'The data in this image could not be read. Saving it removes it all the same.',
    gps: 'Location',
    map: 'See on the map',
    date: 'Date',
    camera: 'Camera',
    serial: 'Serial number',
    software: 'Software',
    author: 'Author',
    description: 'Description',
    note: 'JPG, PNG and WebP files are cleaned without compressing them again, so they lose no quality. Other formats are saved again.',
    download: 'Download without hidden data'
  },
  errors: {
    unreadable: 'is not an image the browser can open.',
    large: 'is too large for this browser.',
    export: 'could not be saved.',
    model: 'could not be processed. Check your connection and try again.'
  },
  tasks: {
    crop: {
      title: 'Crop image',
      lead: 'Keep the part you want, by hand, with a fixed ratio or sized for social media.',
      description:
        'Crop photos in your browser by hand, with a 1:1, 4:5 or 16:9 ratio or at social media sizes. Free, no sign-up and with no uploads.'
    },
    rotate: {
      title: 'Rotate and flip',
      lead: 'Rotate, mirror or straighten a tilted horizon.',
      description:
        'Rotate, flip and straighten one photo or many at once in your browser: free, no sign-up and without uploading them to a server.'
    },
    resize: {
      title: 'Resize',
      lead: 'Change the size in pixels or as a percentage, for one image or all of them.',
      description:
        'Resize one or several images in pixels or by percentage, keeping their proportions, free and without uploading them to any server.'
    },
    convert: {
      title: 'Compress and convert',
      lead: 'Switch to JPG, PNG, WebP or AVIF and pick the quality while seeing the size before and after.',
      description:
        'Compress images and convert them to JPG, PNG, WebP or AVIF, also from HEIC, while seeing the size before and after. Free and with no uploads.'
    },
    adjust: {
      title: 'Adjust colors',
      lead: 'Change brightness, contrast and saturation, or turn it black and white.',
      description:
        'Adjust the brightness, contrast and saturation of your photos or turn them black and white, one by one or all at once, with no uploads.'
    },
    background: {
      title: 'Remove background',
      lead: 'Make it transparent or a solid color, in photos of people, objects and logos.',
      description:
        'Remove the background from photos of people, objects and logos with AI in your browser: transparent or a color, free and with no uploads.'
    },
    text: {
      title: 'Text and watermark',
      lead: 'Write on the photo or add your name or logo, in a corner or across the whole image.',
      description:
        'Add text, your logo or a repeated watermark to one photo or many at once, as transparent as you like and without uploading them.'
    },
    hide: {
      title: 'Pixelate or cover',
      lead: 'Hide faces, license plates or data before sharing a photo.',
      description:
        'Pixelate or cover faces, license plates and personal data in a photo in your browser: free, no sign-up and with no uploads.'
    },
    metadata: {
      title: 'Remove hidden data',
      lead: 'See whether the photo stores where and when it was taken, and remove it with no quality loss.',
      description:
        'View and remove the GPS location, date and other EXIF data from your photos with no quality loss and without uploading them.'
    }
  }
};

export const IMAGE_UI: Record<Lang_t, ImageUi_t> = { es, en };
