import type { Lang_t, ToolKey_t } from '@app/portfolio/i18n/lang';
import type { AlgorithmKey_t } from './encoder/encoder';

interface ToolMeta_t {
  title: string;
  /** Para buscadores, si el título no dice bastante por sí solo. */
  seoTitle?: string;
  /** Resumen visible en el listado y bajo el título. */
  lead: string;
  /** Descripción para buscadores. */
  description: string;
}

/** Textos de la sección de herramientas en español. */
const es = {
  eyebrow: '05 Herramientas',
  title: 'Herramientas',
  lead: 'Utilidades pequeñas para el día a día. Funcionan en tu navegador: lo que escribes no se envía a ningún servidor.',
  description:
    'Herramientas gratuitas de Antonio Mudarra que funcionan en el navegador: Pomodoro, códigos QR, contraseñas, contraste, JSON, CSV y editores de PDF, imágenes y vídeo.',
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
      title: 'Codificador, cifrados y hashes',
      lead: 'Convierte texto a Base64, hexadecimal, URL, Morse y otros formatos, aplica cifrados clásicos y calcula hashes como SHA-256.',
      description:
        'Codifica y decodifica Base64, Base32, hexadecimal, URL, HTML, JWT o Morse, usa cifrados clásicos y calcula MD5, SHA-256 y HMAC en el navegador.'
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
    },
    video: {
      title: 'Editor de vídeo',
      lead: 'Recorta un vídeo, comprímelo, conviértelo a otro formato o a GIF, saca fotogramas o quédate con el audio. No sale del navegador.',
      description:
        'Editor de vídeo gratuito y sin registro: recorta, comprime, convierte a MP4 o WebM, saca fotogramas y audio y crea GIF sin subir el archivo.'
    },
    code: {
      title: 'Code Studio',
      seoTitle: 'Code Studio: herramientas para programar',
      lead: 'Herramientas para programar: JSON, CSV, expresiones regulares, tokens JWT, capturas de código, historial de Git y auditoría de paquetes. Los archivos que abres no salen del navegador.',
      description:
        'Herramientas para programadores, gratis y sin registro: formatea JSON, explora CSV, prueba regex, lee JWT, convierte código en imagen y audita paquetes.'
    },
    share: {
      title: 'Compartir archivos',
      lead: 'Pasa archivos entre dos dispositivos de la misma red escaneando un código QR. Van directos de uno a otro, cifrados.',
      description:
        'Comparte archivos entre el móvil y el ordenador con un código QR, gratis, sin registro y sin instalar nada. Van directos por la red local, cifrados.'
    },
    games: {
      title: 'Juegos',
      seoTitle: 'Juegos para el navegador: karaoke y guitarra',
      lead: 'Para desconectar un rato: canta en un karaoke con tu micrófono o toca la guitarra en un juego de ritmo.',
      description:
        'Juegos gratuitos que funcionan en el navegador, sin registro: canta en el karaoke con tu micrófono o toca la guitarra en Trastea, un juego de ritmo.'
    }
  } as Record<ToolKey_t, ToolMeta_t>,
  qr: {
    type: 'Contenido',
    types: { text: 'Enlace o texto', wifi: 'WiFi' },
    text: 'Enlace o texto',
    ssid: 'Nombre de la red (SSID)',
    security: 'Seguridad',
    securities: {
      WPA: 'WPA / WPA2 / WPA3',
      WEP: 'WEP',
      nopass: 'Sin contraseña'
    },
    password: 'Contraseña',
    hidden: 'La red está oculta',
    ecc: 'Corrección de errores',
    eccLevels: {
      L: 'Baja (7 %)',
      M: 'Media (15 %)',
      Q: 'Alta (25 %)',
      H: 'Máxima (30 %)'
    },
    eccHelp:
      'Cuanto más alta, más se puede tapar o dañar el código sin que deje de leerse.',
    dark: 'Color del código',
    light: 'Color del fondo',
    download: 'Descargar',
    alt: 'Código QR generado',
    empty: 'Escribe algo para generar el código.',
    emptyWifi: 'Escribe el nombre de la red para generar el código.',
    tooLong:
      'El contenido es demasiado largo para un código QR. Acórtalo o baja la corrección de errores.',
    lowContrast:
      'Hay poco contraste entre los colores: algunos lectores no podrán leerlo.',
    inverted:
      'El código es más claro que el fondo: algunos lectores no podrán leerlo.'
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
    algorithm: 'Algoritmo',
    groups: {
      bases: 'Bases numéricas',
      text: 'Web y texto',
      ciphers: 'Cifrados clásicos',
      hashes: 'Hashes y sumas de comprobación'
    },
    algorithms: {
      base64: 'Base64',
      base64url: 'Base64URL',
      base32: 'Base32',
      base58: 'Base58 (Bitcoin)',
      ascii85: 'Base85 (Ascii85)',
      hex: 'Hexadecimal',
      binary: 'Binario',
      octal: 'Octal',
      decimal: 'Decimal',
      url: 'URL',
      html: 'Entidades HTML',
      unicode: 'Escapes Unicode (\\u00f1)',
      jwt: 'JWT',
      morse: 'Código Morse',
      caesar: 'César',
      rot13: 'ROT13',
      rot47: 'ROT47',
      atbash: 'Atbash',
      vigenere: 'Vigenère',
      xor: 'XOR (en hexadecimal)',
      md5: 'MD5',
      sha1: 'SHA-1',
      sha256: 'SHA-256',
      sha384: 'SHA-384',
      sha512: 'SHA-512',
      hmac: 'HMAC-SHA-256',
      crc32: 'CRC-32'
    } satisfies Record<AlgorithmKey_t, string>,
    direction: 'Operación',
    encode: 'Codificar',
    decode: 'Decodificar',
    input: 'Entrada',
    output: 'Resultado',
    swap: 'Usar el resultado como entrada',
    key: 'Clave',
    sampleKey: 'clave',
    shift: 'Desplazamiento',
    weak: 'Este algoritmo no sirve para proteger información.',
    jwtNote: 'Solo se lee el contenido del token: la firma no se comprueba.',
    more: '¿Necesitas más algoritmos o encadenar varias operaciones?',
    moreLink: 'Abrir CyberChef',
    sample: '¡Hola, mundo!',
    error: {
      encode:
        'El texto contiene caracteres que no se pueden representar con este algoritmo.',
      decode:
        'La entrada no es válida para este algoritmo o no contiene texto UTF-8.',
      key: 'Escribe una clave. En Vigenère debe tener alguna letra de la A a la Z.',
      tooLong:
        'El texto es demasiado largo para Base58: el máximo es de unos 5000 caracteres.'
    }
  },
  share: {
    mode: 'Cómo se conectan',
    modes: { qr: 'Solo QR', peerjs: 'PeerJS' },
    modeHelp: {
      qr: 'Sin ningún servidor: cada dispositivo escanea el código del otro. Los dos tienen que estar en la misma red y el primero necesita cámara.',
      peerjs:
        'Basta con escanear o escribir un código. Para encontrarse, los dispositivos usan el servidor público de PeerJS y uno de Google, que ven tu dirección IP pero no los archivos.'
    },
    first: 'En el primer dispositivo',
    second: 'En el segundo',
    offerHelp:
      'Muestra un código QR y, después, escanea la respuesta del otro.',
    offer: 'Mostrar mi código',
    scanHelp: 'Escanea ese código con la cámara del móvil o desde aquí.',
    scan: 'Escanear un código',
    roomHelp: 'Crea una sala y enseña su código.',
    createRoom: 'Crear una sala',
    code: 'Código de la sala',
    join: 'Entrar',
    scanTitle: 'Apunta al código del otro dispositivo',
    camera: 'Imagen de la cámara',
    noCamera:
      'No se puede usar la cámara. Da permiso al navegador o prueba el modo PeerJS.',
    qrAlt: 'Código QR para conectar el otro dispositivo',
    showTitle: '1. Escanéalo con el otro dispositivo',
    showHelp:
      'Sirve la cámara del móvil. Se abrirá esta página allí y te enseñará otro código.',
    next: 'Escanear su respuesta',
    replyTitle: '2. Escanea su respuesta',
    replyHelp:
      'Apunta con esta cámara al código que ha aparecido en el otro dispositivo.',
    backToCode: 'Volver a mi código',
    paste: '¿Sin cámara? Copia la respuesta y pégala aquí',
    answerTitle: 'Escanéalo con el primer dispositivo',
    answerHelp:
      'Pulsa en él «Escanear su respuesta» y apunta a este código. No cierres esta página.',
    roomTitle: 'Escanéalo con el otro dispositivo',
    roomShowHelp:
      'También puedes abrir allí esta herramienta, elegir PeerJS y escribir el código.',
    busy: 'Conectando…',
    connected: 'Dispositivos conectados',
    disconnect: 'Desconectar',
    cancel: 'Cancelar',
    drop: 'Arrastra aquí los archivos que quieras enviar, o elígelos.',
    choose: 'Elegir archivos',
    list: 'Archivos enviados y recibidos',
    save: 'Guardar',
    sent: {
      queued: 'En espera',
      moving: 'Enviando…',
      done: 'Enviado',
      failed: 'No se ha enviado'
    },
    received: {
      queued: 'En espera',
      moving: 'Recibiendo…',
      done: 'Recibido',
      failed: 'No ha llegado entero'
    },
    errors: {
      local:
        'No se han podido conectar. Comprueba que los dos están en la misma red; algunas, como las WiFi de invitados, no dejan que los dispositivos se vean. También puedes probar el modo PeerJS.',
      code: 'El código no es válido. Vuelve a empezar en los dos dispositivos.',
      reply:
        'Ese no es el código de respuesta. Escanea el que aparece en el otro dispositivo después de leer el tuyo.',
      format:
        'El código de una sala tiene ocho letras y números, como ABCD-2345.',
      server:
        'No se ha podido contactar con el servidor de PeerJS. Prueba más tarde o usa el modo «Solo QR».',
      missing:
        'No hay ninguna sala abierta con ese código. Crea otra en el primer dispositivo.',
      direct:
        'No se han podido conectar directamente: la red de alguno de los dos no lo permite. Prueba con los dos en la misma WiFi.',
      lost: 'Se ha perdido la conexión con el otro dispositivo. Lo que ya ha llegado se puede guardar.'
    }
  }
};

export type ToolsUi_t = typeof es;

const en: ToolsUi_t = {
  eyebrow: '05 Tools',
  title: 'Tools',
  lead: 'Small everyday utilities. They run in your browser: nothing you type is sent to a server.',
  description:
    'Free tools by Antonio Mudarra that run in your browser: Pomodoro timer, QR codes, passwords, color contrast, JSON, CSV, and PDF, image and video editors.',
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
      title: 'Encoder, ciphers and hashes',
      lead: 'Convert text to Base64, hexadecimal, URL, Morse and other formats, apply classic ciphers and compute hashes such as SHA-256.',
      description:
        'Encode and decode Base64, Base32, hexadecimal, URL, HTML, JWT or Morse, use classic ciphers and compute MD5, SHA-256 and HMAC in your browser.'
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
    },
    video: {
      title: 'Video editor',
      lead: 'Trim a video, compress it, convert it to another format or a GIF, grab frames or keep just the audio. It never leaves the browser.',
      description:
        'Free video editor, no sign-up: trim, compress, convert to MP4 or WebM, extract frames and audio and make GIFs without uploading your file.'
    },
    code: {
      title: 'Code Studio',
      seoTitle: 'Code Studio: tools for developers',
      lead: 'Tools for developers: JSON, CSV, regular expressions, JWT tokens, code screenshots, Git history and package audits. The files you open never leave the browser.',
      description:
        'Free developer tools, no sign-up: format JSON, explore CSV files, test regex, decode JWT, turn code into images, browse Git history and audit packages.'
    },
    share: {
      title: 'Share files',
      lead: 'Move files between two devices on the same network by scanning a QR code. They go straight from one to the other, encrypted.',
      description:
        'Share files between your phone and computer with a QR code: free, no sign-up, nothing to install. They travel encrypted over your local network.'
    },
    games: {
      title: 'Games',
      seoTitle: 'Browser games: karaoke and guitar',
      lead: 'For a short break: sing karaoke with your microphone or play guitar in a rhythm game.',
      description:
        'Free games that run in your browser, with no sign-up: sing karaoke with your own microphone or play guitar in Trastea, a rhythm game.'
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
    eccHelp:
      'The higher it is, the more of the code can be covered or damaged and still scan.',
    dark: 'Code color',
    light: 'Background color',
    download: 'Download',
    alt: 'Generated QR code',
    empty: 'Type something to generate the code.',
    emptyWifi: 'Type the network name to generate the code.',
    tooLong:
      'The content is too long for a QR code. Shorten it or lower the error correction.',
    lowContrast:
      'The colors have little contrast: some readers will not be able to scan it.',
    inverted:
      'The code is lighter than the background: some readers will not be able to scan it.'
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
    algorithm: 'Algorithm',
    groups: {
      bases: 'Number bases',
      text: 'Web and text',
      ciphers: 'Classic ciphers',
      hashes: 'Hashes and checksums'
    },
    algorithms: {
      base64: 'Base64',
      base64url: 'Base64URL',
      base32: 'Base32',
      base58: 'Base58 (Bitcoin)',
      ascii85: 'Base85 (Ascii85)',
      hex: 'Hexadecimal',
      binary: 'Binary',
      octal: 'Octal',
      decimal: 'Decimal',
      url: 'URL',
      html: 'HTML entities',
      unicode: 'Unicode escapes (\\u00f1)',
      jwt: 'JWT',
      morse: 'Morse code',
      caesar: 'Caesar',
      rot13: 'ROT13',
      rot47: 'ROT47',
      atbash: 'Atbash',
      vigenere: 'Vigenère',
      xor: 'XOR (as hexadecimal)',
      md5: 'MD5',
      sha1: 'SHA-1',
      sha256: 'SHA-256',
      sha384: 'SHA-384',
      sha512: 'SHA-512',
      hmac: 'HMAC-SHA-256',
      crc32: 'CRC-32'
    },
    direction: 'Operation',
    encode: 'Encode',
    decode: 'Decode',
    input: 'Input',
    output: 'Result',
    swap: 'Use the result as input',
    key: 'Key',
    sampleKey: 'key',
    shift: 'Shift',
    weak: 'This algorithm does not protect information.',
    jwtNote: 'The token is only read: its signature is not verified.',
    more: 'Need more algorithms, or to chain several operations?',
    moreLink: 'Open CyberChef',
    sample: 'Hello, world!',
    error: {
      encode:
        'The text contains characters that this algorithm cannot represent.',
      decode:
        'The input is not valid for this algorithm or does not contain UTF-8 text.',
      key: 'Enter a key. For Vigenère it needs at least one letter from A to Z.',
      tooLong:
        'The text is too long for Base58: the maximum is about 5000 characters.'
    }
  },
  share: {
    mode: 'How they connect',
    modes: { qr: 'QR only', peerjs: 'PeerJS' },
    modeHelp: {
      qr: 'No server at all: each device scans the other one’s code. Both must be on the same network, and the first one needs a camera.',
      peerjs:
        'Scan or type a single code. To find each other, the devices use the public PeerJS server and one from Google, which see your IP address but not the files.'
    },
    first: 'On the first device',
    second: 'On the second one',
    offerHelp: 'Show a QR code and then scan the other device’s reply.',
    offer: 'Show my code',
    scanHelp: 'Scan that code with your phone’s camera or from here.',
    scan: 'Scan a code',
    roomHelp: 'Create a room and show its code.',
    createRoom: 'Create a room',
    code: 'Room code',
    join: 'Join',
    scanTitle: 'Point at the other device’s code',
    camera: 'Camera image',
    noCamera:
      'The camera is not available. Allow it in your browser or try PeerJS mode.',
    qrAlt: 'QR code to connect the other device',
    showTitle: '1. Scan it with the other device',
    showHelp:
      'The phone’s camera app works. This page will open there and show you another code.',
    next: 'Scan its reply',
    replyTitle: '2. Scan its reply',
    replyHelp:
      'Point this camera at the code that has appeared on the other device.',
    backToCode: 'Back to my code',
    paste: 'No camera? Copy the reply and paste it here',
    answerTitle: 'Scan it with the first device',
    answerHelp:
      'Press “Scan its reply” there and point it at this code. Keep this page open.',
    roomTitle: 'Scan it with the other device',
    roomShowHelp:
      'You can also open this tool there, choose PeerJS and type the code.',
    busy: 'Connecting…',
    connected: 'Devices connected',
    disconnect: 'Disconnect',
    cancel: 'Cancel',
    drop: 'Drop the files you want to send here, or choose them.',
    choose: 'Choose files',
    list: 'Files sent and received',
    save: 'Save',
    sent: {
      queued: 'Waiting',
      moving: 'Sending…',
      done: 'Sent',
      failed: 'Not sent'
    },
    received: {
      queued: 'Waiting',
      moving: 'Receiving…',
      done: 'Received',
      failed: 'Did not arrive complete'
    },
    errors: {
      local:
        'The devices could not connect. Check that both are on the same network; some, such as guest WiFi, keep devices from seeing each other. You can also try PeerJS mode.',
      code: 'The code is not valid. Start again on both devices.',
      reply:
        'That is not the reply code. Scan the one the other device shows after reading yours.',
      format: 'A room code has eight letters and numbers, such as ABCD-2345.',
      server:
        'The PeerJS server could not be reached. Try again later or use “QR only” mode.',
      missing:
        'There is no open room with that code. Create another one on the first device.',
      direct:
        'The devices could not connect directly: one of their networks does not allow it. Try with both on the same WiFi.',
      lost: 'The connection to the other device was lost. You can still save what has arrived.'
    }
  }
};

export const TOOLS_UI: Record<Lang_t, ToolsUi_t> = { es, en };
