import type { Lang_t, ToolKey_t } from '@app/portfolio/i18n/lang';

interface ToolMeta_t {
  title: string;
  /** Resumen visible en el listado y bajo el título. */
  lead: string;
  /** Descripción para buscadores. */
  description: string;
}

/** Textos de la sección de herramientas en español. */
const es = {
  eyebrow: '06 Herramientas',
  title: 'Herramientas',
  lead: 'Utilidades pequeñas para el día a día. Funcionan en tu navegador: lo que escribes no se envía a ningún servidor.',
  description:
    'Herramientas gratuitas de Antonio Mudarra que funcionan en el navegador: Pomodoro, códigos QR, contraseñas, contraste de colores, Base64 y editores de PDF e imágenes.',
  listTitle: 'Listado de herramientas',
  back: 'Todas las herramientas',
  copy: 'Copiar',
  copied: 'Copiado',
  copyError: 'No se pudo copiar',
  invalidColor: 'Escribe un color hexadecimal, como #1f2937.',
  picker: 'Elegir',
  items: {
    pomodoro: {
      title: 'Temporizador Pomodoro',
      lead: 'Bloques de concentración con descansos, lista de tareas e informes. Sigue contando aunque cambies de página o de pestaña.',
      description:
        'Temporizador Pomodoro online y gratuito, sin registro: tareas con estimación, plantillas, proyectos, sonidos, avisos e informes con descarga en CSV.'
    },
    qr: {
      title: 'Generador de códigos QR',
      lead: 'Códigos QR para enlaces, texto o redes WiFi, en SVG o PNG. No caducan ni pasan por ningún acortador.',
      description:
        'Generador de códigos QR gratuito y sin registro para enlaces, texto y redes WiFi. Descarga en SVG o PNG, con colores y corrección de errores.'
    },
    password: {
      title: 'Generador de contraseñas',
      lead: 'Contraseñas aleatorias creadas con el generador criptográfico del navegador. No se guardan ni se envían.',
      description:
        'Generador de contraseñas seguras y aleatorias en el navegador: elige la longitud y los caracteres y consulta su entropía. No se guardan ni se envían.'
    },
    contrast: {
      title: 'Contraste de colores',
      lead: 'Comprueba si un texto se lee bien sobre su fondo según los criterios de accesibilidad WCAG 2.2.',
      description:
        'Comprobador de contraste de colores según WCAG 2.2: calcula la relación entre texto y fondo y si cumple los niveles AA y AAA de accesibilidad.'
    },
    encoder: {
      title: 'Codificador Base64 y URL',
      lead: 'Codifica y decodifica texto en Base64, Base64URL y codificación de URL, con soporte para acentos y emojis.',
      description:
        'Codifica y decodifica texto en Base64, Base64URL y codificación de URL (percent-encoding) desde el navegador, con soporte completo de UTF-8.'
    },
    pdf: {
      title: 'Editor de PDF',
      lead: 'Une, divide, convierte, edita, firma o censura archivos PDF. Elige una tarea: tus archivos no salen del navegador.',
      description:
        'Herramientas PDF gratuitas y sin registro: une, divide, convierte a JPG, numera, firma, recorta y censura documentos sin subir tus archivos.'
    },
    image: {
      title: 'Editor de imágenes',
      lead: 'Recorta, gira, comprime, quita el fondo o tapa datos de una foto o de muchas a la vez. No salen del navegador.',
      description:
        'Editor de imágenes gratuito y sin registro: recorta, redimensiona, comprime, convierte, quita el fondo y pixela fotos sin subirlas a ningún servidor.'
    }
  } satisfies Record<ToolKey_t, ToolMeta_t>,
  qr: {
    type: 'Contenido',
    types: { text: 'Enlace o texto', wifi: 'WiFi' },
    text: 'Enlace o texto',
    ssid: 'Nombre de la red (SSID)',
    security: 'Seguridad',
    securities: { WPA: 'WPA / WPA2 / WPA3', WEP: 'WEP', nopass: 'Sin contraseña' },
    password: 'Contraseña',
    hidden: 'La red está oculta',
    ecc: 'Corrección de errores',
    eccLevels: {
      L: 'Baja (7 %)',
      M: 'Media (15 %)',
      Q: 'Alta (25 %)',
      H: 'Máxima (30 %)'
    },
    eccHelp: 'Cuanto más alta, más se puede tapar o dañar el código sin que deje de leerse.',
    dark: 'Color del código',
    light: 'Color del fondo',
    download: 'Descargar',
    alt: 'Código QR generado',
    empty: 'Escribe algo para generar el código.',
    emptyWifi: 'Escribe el nombre de la red para generar el código.',
    tooLong: 'El contenido es demasiado largo para un código QR. Acórtalo o baja la corrección de errores.',
    lowContrast: 'Hay poco contraste entre los colores: algunos lectores no podrán leerlo.',
    inverted: 'El código es más claro que el fondo: algunos lectores no podrán leerlo.'
  },
  password: {
    result: 'Contraseña',
    length: 'Longitud',
    sets: 'Caracteres',
    lower: 'Minúsculas (a-z)',
    upper: 'Mayúsculas (A-Z)',
    digits: 'Números (0-9)',
    symbols: 'Símbolos (!@#…)',
    ambiguous: 'Evitar caracteres que se confunden (l, I, 1, O, 0…)',
    generate: 'Generar otra',
    entropy: 'bits de entropía',
    strength: { weak: 'Débil', good: 'Buena', strong: 'Fuerte' }
  },
  contrast: {
    foreground: 'Color del texto',
    background: 'Color del fondo',
    swap: 'Intercambiar colores',
    ratio: 'Relación de contraste',
    sampleTitle: 'Texto grande',
    sample: 'Así se lee un párrafo normal con estos dos colores.',
    pass: 'Cumple',
    fail: 'No cumple',
    needs: 'mínimo',
    checks: {
      aaNormal: 'AA, texto normal',
      aaLarge: 'AA, texto grande',
      ui: 'AA, iconos y controles',
      aaaNormal: 'AAA, texto normal',
      aaaLarge: 'AAA, texto grande'
    },
    large: 'Texto grande es el de 24 px o más, o 18,66 px o más en negrita.'
  },
  encoder: {
    format: 'Formato',
    direction: 'Operación',
    encode: 'Codificar',
    decode: 'Decodificar',
    input: 'Entrada',
    output: 'Resultado',
    swap: 'Usar el resultado como entrada',
    sample: '¡Hola, mundo! 👋',
    error: {
      encode: 'El texto contiene caracteres que no se pueden codificar.',
      base64: 'La entrada no es Base64 válido o no contiene texto UTF-8.',
      url: 'La entrada no es una codificación de URL válida.'
    }
  }
};

export type ToolsUi_t = typeof es;

const en: ToolsUi_t = {
  eyebrow: '06 Tools',
  title: 'Tools',
  lead: 'Small everyday utilities. They run in your browser: nothing you type is sent to a server.',
  description:
    'Free tools by Antonio Mudarra that run in your browser: Pomodoro timer, QR codes, passwords, color contrast, Base64 encoding, and PDF and image editors.',
  listTitle: 'Tool list',
  back: 'All tools',
  copy: 'Copy',
  copied: 'Copied',
  copyError: 'Could not copy',
  invalidColor: 'Enter a hexadecimal color, such as #1f2937.',
  picker: 'Pick',
  items: {
    pomodoro: {
      title: 'Pomodoro timer',
      lead: 'Focus blocks with breaks, a task list and reports. It keeps counting if you switch page or tab.',
      description:
        'Free online Pomodoro timer, no sign-up: tasks with estimates, templates, projects, sounds, notifications and reports you can download as CSV.'
    },
    qr: {
      title: 'QR code generator',
      lead: 'QR codes for links, text or WiFi networks, as SVG or PNG. They never expire and use no link shortener.',
      description:
        'Free QR code generator, no sign-up, for links, text and WiFi networks. Download as SVG or PNG, with custom colors and error correction.'
    },
    password: {
      title: 'Password generator',
      lead: 'Random passwords made with your browser’s cryptographic generator. They are never stored or sent.',
      description:
        'Generate strong random passwords in your browser: choose the length and characters and see the entropy. Passwords are never stored or sent.'
    },
    contrast: {
      title: 'Color contrast',
      lead: 'Check whether text is readable on its background under the WCAG 2.2 accessibility criteria.',
      description:
        'WCAG 2.2 color contrast checker: get the ratio between text and background and see whether it meets the AA and AAA accessibility levels.'
    },
    encoder: {
      title: 'Base64 and URL encoder',
      lead: 'Encode and decode text as Base64, Base64URL and URL encoding, with support for accents and emoji.',
      description:
        'Encode and decode text as Base64, Base64URL and URL encoding (percent-encoding) in your browser, with full UTF-8 support.'
    },
    pdf: {
      title: 'PDF editor',
      lead: 'Merge, split, convert, edit, sign or redact PDF files. Pick a task: your files never leave the browser.',
      description:
        'Free PDF tools, no sign-up: merge, split, convert to JPG, number, sign, crop and redact documents without uploading your files.'
    },
    image: {
      title: 'Image editor',
      lead: 'Crop, rotate, compress, remove the background or cover data in one photo or many at once. They never leave the browser.',
      description:
        'Free image editor, no sign-up: crop, resize, compress, convert, remove backgrounds and pixelate photos without uploading them to any server.'
    }
  },
  qr: {
    type: 'Content',
    types: { text: 'Link or text', wifi: 'WiFi' },
    text: 'Link or text',
    ssid: 'Network name (SSID)',
    security: 'Security',
    securities: { WPA: 'WPA / WPA2 / WPA3', WEP: 'WEP', nopass: 'No password' },
    password: 'Password',
    hidden: 'The network is hidden',
    ecc: 'Error correction',
    eccLevels: {
      L: 'Low (7%)',
      M: 'Medium (15%)',
      Q: 'High (25%)',
      H: 'Highest (30%)'
    },
    eccHelp: 'The higher it is, the more of the code can be covered or damaged and still scan.',
    dark: 'Code color',
    light: 'Background color',
    download: 'Download',
    alt: 'Generated QR code',
    empty: 'Type something to generate the code.',
    emptyWifi: 'Type the network name to generate the code.',
    tooLong: 'The content is too long for a QR code. Shorten it or lower the error correction.',
    lowContrast: 'The colors have little contrast: some readers will not be able to scan it.',
    inverted: 'The code is lighter than the background: some readers will not be able to scan it.'
  },
  password: {
    result: 'Password',
    length: 'Length',
    sets: 'Characters',
    lower: 'Lowercase (a-z)',
    upper: 'Uppercase (A-Z)',
    digits: 'Numbers (0-9)',
    symbols: 'Symbols (!@#…)',
    ambiguous: 'Avoid look-alike characters (l, I, 1, O, 0…)',
    generate: 'Generate another',
    entropy: 'bits of entropy',
    strength: { weak: 'Weak', good: 'Good', strong: 'Strong' }
  },
  contrast: {
    foreground: 'Text color',
    background: 'Background color',
    swap: 'Swap colors',
    ratio: 'Contrast ratio',
    sampleTitle: 'Large text',
    sample: 'This is how a regular paragraph reads with these two colors.',
    pass: 'Pass',
    fail: 'Fail',
    needs: 'minimum',
    checks: {
      aaNormal: 'AA, normal text',
      aaLarge: 'AA, large text',
      ui: 'AA, icons and controls',
      aaaNormal: 'AAA, normal text',
      aaaLarge: 'AAA, large text'
    },
    large: 'Large text is 24 px or more, or 18.66 px or more in bold.'
  },
  encoder: {
    format: 'Format',
    direction: 'Operation',
    encode: 'Encode',
    decode: 'Decode',
    input: 'Input',
    output: 'Result',
    swap: 'Use the result as input',
    sample: 'Hello, world! 👋',
    error: {
      encode: 'The text contains characters that cannot be encoded.',
      base64: 'The input is not valid Base64 or does not contain UTF-8 text.',
      url: 'The input is not valid URL encoding.'
    }
  }
};

export const TOOLS_UI: Record<Lang_t, ToolsUi_t> = { es, en };
