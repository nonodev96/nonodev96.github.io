import type { Lang_t, PdfTask_t } from '@app/portfolio/i18n/lang';
import type { PdfErrorCode_t } from './pdf.types';

interface TaskMeta_t {
  title: string;
  /** Resumen de la tarjeta y de la página de la tarea. */
  lead: string;
  /** Descripción para buscadores. */
  description: string;
}

const es = {
  drop: 'Arrastra aquí tus archivos o elígelos',
  dropHelp:
    'PDF, JPG, PNG o WebP. Puedes añadir varios: se unen en el orden en que los pongas.',
  choose: 'Elegir archivos',
  add: 'Añadir archivos',
  blank: 'Página en blanco',
  undo: 'Deshacer',
  clear: 'Vaciar',
  confirmClear: 'Se quitarán todas las páginas y los cambios. ¿Continuar?',
  loading: 'Abriendo archivos…',
  pages: 'Páginas',
  pagesHelp: 'Arrastra una página para cambiarla de sitio.',
  page: 'Página',
  of: 'de',
  selectPage: 'Seleccionar la página',
  selectAll: 'Seleccionar todas',
  selectNone: 'Quitar selección',
  selected: (n: number) => (n === 1 ? '1 seleccionada' : `${n} seleccionadas`),
  moveBack: 'Mover antes la página',
  moveForward: 'Mover después la página',
  rotateLeft: 'Girar a la izquierda',
  rotateRight: 'Girar a la derecha',
  delete: 'Borrar',
  previous: 'Página anterior',
  next: 'Página siguiente',
  addText: 'Añadir texto',
  addImage: 'Añadir imagen',
  placeHelp: 'Haz clic en el punto de la página donde lo quieres.',
  placeCenter: 'Ponerlo en el centro',
  cancel: 'Cancelar',
  newText: 'Texto',
  text: 'Texto',
  size: 'Tamaño',
  color: 'Color',
  width: 'Ancho',
  image: 'Imagen añadida',
  deleteStamp: 'Quitar de la página',
  moveHelp: 'Arrástralo para moverlo, o usa las flechas del teclado.',
  export: 'Descargar',
  flatten: 'Fijar el formulario: los datos rellenados ya no se podrán cambiar',
  flattenNote:
    'Los formularios siguen siendo editables si el resultado incluye todas las páginas de su PDF. Al unir varios, solo los del primero que tenga formulario.',
  download: 'Descargar PDF',
  downloadSelected: 'Solo las seleccionadas',
  downloadText: 'Texto (.txt)',
  noText:
    'No hay texto que extraer. Si es un documento escaneado, sus páginas son imágenes.',
  split: 'Dividir en varios PDF',
  splitMode: 'Cómo dividir',
  splitModes: { every: 'Cada cierto número de páginas', ranges: 'Por rangos' },
  splitEvery: 'Páginas por archivo',
  splitRanges: 'Rangos',
  splitRangesHelp: 'Un PDF por rango. Por ejemplo: 1-3, 5, 8-',
  splitInvalid: (count: number) =>
    `Revisa los rangos: usa números del 1 al ${count}, como 1-3, 5.`,
  splitDownload: 'Descargar ZIP',
  working: 'Preparando el archivo…',
  done: 'Archivo descargado.',
  suffix: 'editado',
  document: 'documento',
  errors: {
    protected: 'está protegido con contraseña o permisos y no se puede editar.',
    unreadable: 'no se puede leer: está dañado o no es un PDF.',
    image: 'no es una imagen que el navegador pueda abrir.',
    characters: 'Hay caracteres que no se pueden escribir en el PDF:',
    export: 'No se ha podido crear el archivo.'
  } satisfies Record<PdfErrorCode_t, string>,
  tasks: {
    merge: {
      title: 'Unir PDF',
      lead: 'Junta varios PDF e imágenes en un solo documento, en el orden que quieras.',
      description:
        'Une varios archivos PDF e imágenes en un solo documento desde el navegador, gratis, sin registro y sin subir tus archivos a ningún servidor.'
    },
    split: {
      title: 'Dividir PDF',
      lead: 'Separa un PDF por rangos o cada varias páginas, o extrae solo las que elijas.',
      description:
        'Divide un PDF por rangos o cada cierto número de páginas, o extrae solo las que elijas, desde el navegador y sin subir el archivo.'
    },
    organize: {
      title: 'Ordenar páginas',
      lead: 'Cambia páginas de sitio, borra las que sobren y añade otras o páginas en blanco.',
      description:
        'Ordena las páginas de un PDF arrastrándolas, borra las que sobren y añade otras o páginas en blanco, gratis y desde el navegador.'
    },
    rotate: {
      title: 'Girar PDF',
      lead: 'Gira todas las páginas o solo las que selecciones.',
      description:
        'Gira todas las páginas de un PDF, o solo las que selecciones, y descarga el documento con el giro guardado. Gratis y sin subir archivos.'
    },
    images: {
      title: 'Imágenes a PDF',
      lead: 'Convierte fotos y capturas JPG, PNG o WebP en un PDF, una por página.',
      description:
        'Convierte imágenes JPG, PNG y WebP en un único PDF, una por página y en el orden que elijas, desde el navegador y sin subirlas.'
    },
    export: {
      title: 'PDF a JPG o PNG',
      lead: 'Guarda cada página como imagen, con la resolución que necesites.',
      description:
        'Convierte cada página de un PDF en una imagen JPG o PNG, con la resolución que elijas, gratis y sin que el archivo salga del navegador.'
    },
    text: {
      title: 'PDF a texto',
      lead: 'Extrae el texto del documento a un archivo .txt.',
      description:
        'Extrae el texto de un PDF a un archivo .txt desde el navegador, gratis, sin registro y sin subir el documento a ningún servidor.'
    },
    edit: {
      title: 'Añadir texto e imágenes',
      lead: 'Escribe sobre la página o coloca imágenes donde hagas clic.',
      description:
        'Añade texto e imágenes a un PDF haciendo clic donde los quieras, cambia su tamaño y color y descarga el resultado, sin subir el archivo.'
    },
    forms: {
      title: 'Rellenar formulario',
      lead: 'Completa los campos de un formulario PDF y, si quieres, fíjalos.',
      description:
        'Rellena los campos de un formulario PDF en el navegador y fíjalos, si quieres, para que no se puedan cambiar. Gratis y sin subir archivos.'
    },
    sign: {
      title: 'Firmar PDF',
      lead: 'Dibuja tu firma o sube una imagen y colócala en la página.',
      description:
        'Firma un PDF dibujando tu firma con el ratón o el dedo, o con una imagen, y colócala en la página. Gratis y sin subir el documento.'
    },
    numbers: {
      title: 'Numerar páginas',
      lead: 'Pon el número de página en la posición y con el formato que elijas.',
      description:
        'Añade números de página a un PDF: elige la posición, el formato, el número inicial y las páginas que se saltan. Gratis y sin subir archivos.'
    },
    watermark: {
      title: 'Marca de agua',
      lead: 'Cruza un texto sobre todas las páginas, con la transparencia que quieras.',
      description:
        'Añade una marca de agua de texto a todas las páginas de un PDF, con el tamaño, el color y la transparencia que quieras, sin subirlo.'
    },
    crop: {
      title: 'Recortar PDF',
      lead: 'Quita márgenes dibujando la zona que quieres conservar.',
      description:
        'Recorta los márgenes de un PDF dibujando la zona que quieres conservar, en una página o en todas, desde el navegador y sin subirlo.'
    },
    redact: {
      title: 'Censurar PDF',
      lead: 'Tapa datos sensibles y elimínalos de verdad del archivo.',
      description:
        'Censura datos sensibles de un PDF y elimínalos de verdad del archivo: lo tapado no se puede seleccionar, copiar ni recuperar.'
    },
    metadata: {
      title: 'Metadatos',
      lead: 'Mira qué cuenta el archivo de ti, cámbialo o bórralo antes de compartirlo.',
      description:
        'Consulta los metadatos de un PDF (autor, programa, fechas), cámbialos o bórralos antes de compartirlo, gratis y sin subir el archivo.'
    }
  } satisfies Record<PdfTask_t, TaskMeta_t>,
  allTasks: 'Todas las tareas de PDF',
  filter: 'Filtrar tareas',
  openDocument: 'Documento abierto',
  openHelp: 'Elige qué hacer con él, o vacíalo para empezar con otro.',
  dropImages: 'Arrastra aquí tus imágenes o elígelas',
  dropImagesHelp: 'JPG, PNG o WebP. Cada imagen será una página.',
  rotateAllLeft: 'Girar todas a la izquierda',
  rotateAllRight: 'Girar todas a la derecha',
  carryOn: 'Seguir con el resultado en otra tarea',
  noFields:
    'Este documento no tiene campos de formulario. Para escribir en él, usa «Añadir texto e imágenes».',
  options: 'Opciones',
  height: 'Alto',
  format: 'Formato',
  resolution: 'Resolución',
  downloadImages: 'Descargar imágenes',
  box: 'Zona censurada',
  groups: {
    all: 'Todas',
    organize: 'Organizar',
    convert: 'Convertir',
    edit: 'Editar',
    privacy: 'Privacidad'
  },
  resolutions: {
    96: 'Pantalla (96 ppp)',
    150: 'Media (150 ppp)',
    300: 'Impresión (300 ppp)'
  },
  sign: {
    title: 'Dibuja tu firma',
    canvas: 'Recuadro para dibujar la firma',
    use: 'Usar esta firma',
    clear: 'Borrar',
    upload: 'O sube una imagen',
    note: 'Es una firma manuscrita en imagen, no una firma electrónica con certificado.'
  },
  numbers: {
    position: 'Posición',
    positions: {
      'top-left': 'Arriba a la izquierda',
      'top-center': 'Arriba en el centro',
      'top-right': 'Arriba a la derecha',
      'bottom-left': 'Abajo a la izquierda',
      'bottom-center': 'Abajo en el centro',
      'bottom-right': 'Abajo a la derecha'
    },
    formats: {
      '{n}': '1',
      '{n} / {total}': '1 / 10',
      'Página {n}': 'Página 1',
      'Página {n} de {total}': 'Página 1 de 10'
    } as Record<string, string>,
    start: 'Primer número',
    skip: 'Páginas sin numerar al principio'
  },
  watermark: {
    text: 'Texto de la marca',
    sample: 'BORRADOR',
    opacity: 'Opacidad',
    diagonal: 'En diagonal'
  },
  crop: {
    help: 'Dibuja sobre la página la zona que quieres conservar, o escribe los márgenes que se quitan.',
    margins: {
      top: 'Arriba (mm)',
      right: 'Derecha (mm)',
      bottom: 'Abajo (mm)',
      left: 'Izquierda (mm)'
    },
    onlyThis: 'Recortar solo esta página',
    reset: 'Quitar recorte',
    note: 'Recortar oculta lo de fuera, pero no lo borra del archivo. Para eliminar datos, usa «Censurar PDF».'
  },
  redact: {
    help: 'Dibuja un rectángulo sobre cada dato que quieras eliminar.',
    center: 'Añadir una zona en el centro',
    count: (n: number) => (n === 1 ? '1 zona marcada' : `${n} zonas marcadas`),
    note: 'Al descargar, las páginas con zonas marcadas se convierten en imagen: su texto ya no se podrá seleccionar. También se quitan los metadatos y el índice del documento. Revisa que el mismo dato no aparezca en otras páginas.',
    download: 'Descargar censurado'
  },
  metadata: {
    title: 'Título',
    author: 'Autor',
    subject: 'Asunto',
    keywords: 'Palabras clave',
    creator: 'Creado con',
    producer: 'Generado con',
    created: 'Fecha de creación',
    modified: 'Última modificación',
    clear: 'Borrarlos todos',
    restore: 'Recuperar los originales',
    note: 'Se guardan solo los datos que dejes escritos. No se tocan los metadatos propios de las imágenes ni de los archivos adjuntos que haya dentro del PDF.'
  }
};

type PdfUi_t = typeof es;

const en: PdfUi_t = {
  drop: 'Drop your files here or choose them',
  dropHelp:
    'PDF, JPG, PNG or WebP. Add as many as you like: they are merged in the order you arrange them.',
  choose: 'Choose files',
  add: 'Add files',
  blank: 'Blank page',
  undo: 'Undo',
  clear: 'Clear',
  confirmClear: 'All pages and changes will be removed. Continue?',
  loading: 'Opening files…',
  pages: 'Pages',
  pagesHelp: 'Drag a page to move it.',
  page: 'Page',
  of: 'of',
  selectPage: 'Select page',
  selectAll: 'Select all',
  selectNone: 'Clear selection',
  selected: (n: number) => `${n} selected`,
  moveBack: 'Move earlier: page',
  moveForward: 'Move later: page',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  delete: 'Delete',
  previous: 'Previous page',
  next: 'Next page',
  addText: 'Add text',
  addImage: 'Add image',
  placeHelp: 'Click the spot on the page where you want it.',
  placeCenter: 'Place it in the center',
  cancel: 'Cancel',
  newText: 'Text',
  text: 'Text',
  size: 'Size',
  color: 'Color',
  width: 'Width',
  image: 'Added image',
  deleteStamp: 'Remove from page',
  moveHelp: 'Drag it to move it, or use the arrow keys.',
  export: 'Download',
  flatten: 'Lock the form: filled-in data can no longer be changed',
  flattenNote:
    'Forms stay editable if the result includes every page of their PDF. When merging, only those of the first PDF that has a form.',
  download: 'Download PDF',
  downloadSelected: 'Selected pages only',
  downloadText: 'Text (.txt)',
  noText:
    'There is no text to extract. If this is a scanned document, its pages are images.',
  split: 'Split into several PDFs',
  splitMode: 'How to split',
  splitModes: { every: 'Every few pages', ranges: 'By ranges' },
  splitEvery: 'Pages per file',
  splitRanges: 'Ranges',
  splitRangesHelp: 'One PDF per range. For example: 1-3, 5, 8-',
  splitInvalid: (count: number) =>
    `Check the ranges: use numbers from 1 to ${count}, such as 1-3, 5.`,
  splitDownload: 'Download ZIP',
  working: 'Preparing the file…',
  done: 'File downloaded.',
  suffix: 'edited',
  document: 'document',
  errors: {
    protected:
      'is protected by a password or permissions and cannot be edited.',
    unreadable: 'cannot be read: it is damaged or not a PDF.',
    image: 'is not an image the browser can open.',
    characters: 'Some characters cannot be written to the PDF:',
    export: 'The file could not be created.'
  },
  tasks: {
    merge: {
      title: 'Merge PDF',
      lead: 'Combine several PDFs and images into one document, in any order.',
      description:
        'Merge several PDF files and images into one document in your browser: free, no sign-up and without uploading your files to a server.'
    },
    split: {
      title: 'Split PDF',
      lead: 'Split a PDF by ranges or every few pages, or extract only the ones you pick.',
      description:
        'Split a PDF by ranges or every few pages, or extract only the pages you pick, in your browser and without uploading the file.'
    },
    organize: {
      title: 'Organize pages',
      lead: 'Move pages around, delete the ones you don’t need and add others or blank ones.',
      description:
        'Reorder PDF pages by dragging them, delete the ones you don’t need and add others or blank pages, free and in your browser.'
    },
    rotate: {
      title: 'Rotate PDF',
      lead: 'Rotate every page or only the ones you select.',
      description:
        'Rotate every page of a PDF, or only the ones you select, and download it with the rotation saved. Free and without uploading files.'
    },
    images: {
      title: 'Images to PDF',
      lead: 'Turn JPG, PNG or WebP photos and screenshots into a PDF, one per page.',
      description:
        'Convert JPG, PNG and WebP images into a single PDF, one per page and in the order you choose, in your browser without uploading them.'
    },
    export: {
      title: 'PDF to JPG or PNG',
      lead: 'Save each page as an image, at the resolution you need.',
      description:
        'Convert each page of a PDF into a JPG or PNG image, at the resolution you choose, free and without the file leaving your browser.'
    },
    text: {
      title: 'PDF to text',
      lead: 'Extract the text of the document to a .txt file.',
      description:
        'Extract the text of a PDF to a .txt file in your browser: free, no sign-up and without uploading the document to any server.'
    },
    edit: {
      title: 'Add text and images',
      lead: 'Write on the page or place images where you click.',
      description:
        'Add text and images to a PDF by clicking where you want them, change their size and color and download it, without uploading the file.'
    },
    forms: {
      title: 'Fill in a form',
      lead: 'Complete the fields of a PDF form and lock them if you like.',
      description:
        'Fill in the fields of a PDF form in your browser and lock them, if you like, so they can’t be changed. Free and without uploading files.'
    },
    sign: {
      title: 'Sign PDF',
      lead: 'Draw your signature or upload an image and place it on the page.',
      description:
        'Sign a PDF by drawing your signature with a mouse or finger, or with an image, and place it on the page. Free, with no uploads.'
    },
    numbers: {
      title: 'Page numbers',
      lead: 'Add page numbers with the position and format you choose.',
      description:
        'Add page numbers to a PDF: choose the position, format, first number and which pages to skip. Free and without uploading files.'
    },
    watermark: {
      title: 'Watermark',
      lead: 'Stamp a text across every page, as transparent as you like.',
      description:
        'Add a text watermark to every page of a PDF, with the size, color and transparency you want, without uploading the document.'
    },
    crop: {
      title: 'Crop PDF',
      lead: 'Trim the margins by drawing the area you want to keep.',
      description:
        'Crop the margins of a PDF by drawing the area you want to keep, on one page or on all of them, in your browser with no uploads.'
    },
    redact: {
      title: 'Redact PDF',
      lead: 'Black out sensitive data and actually remove it from the file.',
      description:
        'Redact sensitive data in a PDF and actually remove it from the file: what you black out cannot be selected, copied or recovered.'
    },
    metadata: {
      title: 'Metadata',
      lead: 'See what the file says about you, and change or delete it before sharing.',
      description:
        'View the metadata of a PDF (author, software, dates) and change or delete it before sharing the file, free and with no uploads.'
    }
  },
  allTasks: 'All PDF tasks',
  filter: 'Filter tasks',
  openDocument: 'Open document',
  openHelp: 'Choose what to do with it, or clear it to start with another.',
  dropImages: 'Drop your images here or choose them',
  dropImagesHelp: 'JPG, PNG or WebP. Each image becomes a page.',
  rotateAllLeft: 'Rotate all left',
  rotateAllRight: 'Rotate all right',
  carryOn: 'Use the result in another task',
  noFields:
    'This document has no form fields. To write on it, use “Add text and images”.',
  options: 'Options',
  height: 'Height',
  format: 'Format',
  resolution: 'Resolution',
  downloadImages: 'Download images',
  box: 'Redacted area',
  groups: {
    all: 'All',
    organize: 'Organize',
    convert: 'Convert',
    edit: 'Edit',
    privacy: 'Privacy'
  },
  resolutions: {
    96: 'Screen (96 dpi)',
    150: 'Medium (150 dpi)',
    300: 'Print (300 dpi)'
  },
  sign: {
    title: 'Draw your signature',
    canvas: 'Box to draw your signature',
    use: 'Use this signature',
    clear: 'Clear',
    upload: 'Or upload an image',
    note: 'This is a handwritten signature as an image, not a certificate-based electronic signature.'
  },
  numbers: {
    position: 'Position',
    positions: {
      'top-left': 'Top left',
      'top-center': 'Top center',
      'top-right': 'Top right',
      'bottom-left': 'Bottom left',
      'bottom-center': 'Bottom center',
      'bottom-right': 'Bottom right'
    },
    formats: {
      '{n}': '1',
      '{n} / {total}': '1 / 10',
      'Page {n}': 'Page 1',
      'Page {n} of {total}': 'Page 1 of 10'
    },
    start: 'First number',
    skip: 'Unnumbered pages at the start'
  },
  watermark: {
    text: 'Watermark text',
    sample: 'DRAFT',
    opacity: 'Opacity',
    diagonal: 'Diagonal'
  },
  crop: {
    help: 'Draw the area you want to keep on the page, or type the margins to remove.',
    margins: {
      top: 'Top (mm)',
      right: 'Right (mm)',
      bottom: 'Bottom (mm)',
      left: 'Left (mm)'
    },
    onlyThis: 'Crop only this page',
    reset: 'Remove crop',
    note: 'Cropping hides what is outside, but does not delete it from the file. To remove data, use “Redact PDF”.'
  },
  redact: {
    help: 'Draw a rectangle over each piece of data you want to remove.',
    center: 'Add an area in the center',
    count: (n: number) => (n === 1 ? '1 area marked' : `${n} areas marked`),
    note: 'When you download, pages with marked areas become images: their text can no longer be selected. The document’s metadata and outline are removed too. Check that the same data does not appear on other pages.',
    download: 'Download redacted'
  },
  metadata: {
    title: 'Title',
    author: 'Author',
    subject: 'Subject',
    keywords: 'Keywords',
    creator: 'Created with',
    producer: 'Produced with',
    created: 'Creation date',
    modified: 'Last modified',
    clear: 'Delete all',
    restore: 'Restore the originals',
    note: 'Only the data you leave filled in is saved. Metadata inside embedded images or attached files is not touched.'
  }
};

export const PDF_UI: Record<Lang_t, PdfUi_t> = { es, en };
