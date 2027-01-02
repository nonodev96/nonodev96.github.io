import type { Guides_t } from './guides';

export const GUIDES_ES: Guides_t = {
  pomodoro: {
    steps: [
      'Apunta las tareas de hoy y cuántos pomodoros crees que te llevará cada una.',
      'Elige una y empieza: son 25 minutos de concentración y 5 de descanso.',
      'Cada cuatro pomodoros toca un descanso largo, de 15 minutos.'
    ],
    faq: [
      [
        '¿Qué es la técnica Pomodoro?',
        'Una forma de repartir el trabajo en bloques cortos con descansos entre medias. Durante el bloque solo se atiende una tarea; lo que surja se apunta para después.'
      ],
      [
        '¿Puedo cambiar los tiempos?',
        'Sí. En los ajustes eliges la duración de cada fase, de 1 a 180 minutos, y cada cuántos pomodoros llega el descanso largo.'
      ],
      [
        '¿Dónde se guarda mi historial?',
        'Solo en este navegador. Puedes descargarlo en CSV desde el informe; si borras los datos del navegador, se pierde.'
      ]
    ]
  },
  qr: {
    steps: [
      'Elige si el código llevará un enlace o texto, o los datos de una red WiFi.',
      'Escribe el contenido y, si quieres, cambia los colores y la corrección de errores.',
      'Pruébalo con la cámara del móvil y descárgalo en SVG o PNG.'
    ],
    faq: [
      [
        '¿Caduca el código QR?',
        'No. El contenido va dentro del propio dibujo, sin acortadores ni servidores por medio. Un enlace funciona mientras exista la página a la que lleva.'
      ],
      [
        '¿SVG o PNG?',
        'SVG para imprimir, porque se amplía sin perder nitidez. PNG, de unos 1024 px, para documentos, webs y mensajes.'
      ],
      [
        '¿Qué corrección de errores me conviene?',
        'La media sirve casi siempre. Súbela si vas a imprimirlo donde se pueda manchar o rozar; a cambio, el dibujo es más denso.'
      ]
    ]
  },
  password: {
    steps: [
      'Elige la longitud, de 8 a 64 caracteres.',
      'Marca qué caracteres admite el sitio donde la vas a usar.',
      'Cópiala y guárdala en un gestor de contraseñas.'
    ],
    faq: [
      [
        '¿Qué son los bits de entropía?',
        'Miden cuántas combinaciones tendría que probar alguien para acertarla: cada bit las dobla. Aquí se considera débil por debajo de 60 bits y fuerte a partir de 90.'
      ],
      [
        '¿Es mejor larga o con símbolos?',
        'Larga. Añadir caracteres suma más que añadir símbolos, aunque muchos sitios obligan a poner alguno.'
      ],
      [
        '¿Es seguro generarla en una web?',
        'Esta se crea en tu dispositivo con el generador criptográfico del navegador, y no se guarda ni se envía.'
      ]
    ]
  },
  contrast: {
    steps: [
      'Escribe o elige el color del texto y el del fondo.',
      'Mira la relación de contraste y qué niveles cumple.',
      'Si no llega, oscurece uno de los dos o aclara el otro hasta que cumpla.'
    ],
    faq: [
      [
        '¿Qué contraste hace falta?',
        'Para el nivel AA de WCAG 2.2, 4,5:1 en texto normal y 3:1 en texto grande, iconos y controles. Para el AAA, 7:1 y 4,5:1.'
      ],
      [
        '¿Qué se considera texto grande?',
        'El de 24 px o más, o el de 18,66 px o más si va en negrita.'
      ],
      [
        '¿Basta con cumplir el contraste?',
        'No. Además, la información no debe depender solo del color: un error, por ejemplo, necesita también un texto o un icono.'
      ]
    ]
  },
  encoder: {
    steps: [
      'Elige el algoritmo: bases numéricas, formatos web, cifrados clásicos o hashes.',
      'Escribe o pega el texto; el resultado aparece al momento.',
      'Para deshacerlo, cambia a «Decodificar» o usa el resultado como entrada.'
    ],
    faq: [
      [
        '¿Base64 cifra el texto?',
        'No. Solo lo escribe con otros caracteres para que viaje bien por correo, URL o JSON. Cualquiera puede decodificarlo.'
      ],
      [
        '¿Se puede deshacer un hash?',
        'No. SHA-256 o MD5 dan una huella del texto que sirve para comprobar que no ha cambiado, pero de ella no se recupera el original.'
      ],
      [
        '¿MD5 y SHA-1 son seguros?',
        'Ya no: se pueden fabricar dos contenidos con la misma huella. Sirven para detectar errores de copia; para lo demás, usa SHA-256.'
      ]
    ]
  },
  pdf: {
    steps: [
      'Elige la tarea: organizar, convertir, editar o proteger el documento.',
      'Abre el archivo o arrástralo a la página.',
      'Descarga el resultado, o sigue con él en otra tarea sin volver a abrirlo.'
    ],
    faq: [
      [
        '¿Hay límite de tamaño o de archivos?',
        'No hay uno fijo: depende de la memoria de tu dispositivo. En un móvil, un PDF de cientos de páginas puede ir lento.'
      ],
      [
        '¿Funciona con PDF protegidos?',
        'No. Si el documento tiene contraseña o permisos, antes hay que quitárselos con el programa con el que se creó.'
      ],
      [
        '¿Puedo cambiar el texto que ya tiene el PDF?',
        'No directamente. Puedes escribir encima, añadir imágenes o censurar una zona, pero no reescribir un párrafo existente.'
      ]
    ]
  },
  image: {
    steps: [
      'Elige la tarea y abre una imagen o varias: también puedes pegarlas.',
      'Ajusta las opciones viendo el antes y el después.',
      'Descarga el resultado, en un ZIP si son varias, o sigue con otra tarea.'
    ],
    faq: [
      [
        '¿Qué formatos admite?',
        'Abre JPG, PNG, WebP, AVIF, HEIC, GIF y SVG, y guarda en JPG, PNG, WebP o AVIF. De las animaciones se queda el primer fotograma.'
      ],
      [
        '¿Puedo repetir los mismos ajustes otro día?',
        'Sí. Guárdalos como preajuste con un nombre: se quedan en este navegador.'
      ],
      [
        '¿Qué pasa con la ubicación de la foto?',
        'Se quita al guardar, junto con el resto de datos ocultos, en todas las tareas.'
      ]
    ]
  },
  video: {
    steps: [
      'Elige la tarea y abre un vídeo de tu dispositivo.',
      'Marca el tramo o el instante en la tira de fotogramas.',
      'Descarga el resultado, o sigue con el vídeo recortado o sin sonido en otra tarea.'
    ],
    faq: [
      [
        '¿Qué formatos admite?',
        'MP4, MOV, WebM y MKV. Los MP4 con H.264, los más habituales, funcionan en todos los navegadores actuales. Si tu navegador no sabe leer un vídeo, como los HEVC de algunos móviles, o es de otro formato, como AVI, se puede descargar FFmpeg (12 MB) desde la propia página.'
      ],
      [
        '¿Hay límite de tamaño?',
        'No hay uno fijo, pero el resultado se prepara en la memoria del dispositivo. Con vídeos de más de 1 GB, mejor en un ordenador y con tramos cortos.'
      ],
      [
        '¿Se sube mi vídeo a algún sitio?',
        'No. Lo procesa tu navegador, y también funciona sin conexión si ya has usado la herramienta.'
      ]
    ]
  },
  'pdf-merge': {
    steps: [
      'Añade los PDF y las imágenes que quieras juntar.',
      'Arrastra las páginas para ordenarlas y borra las que sobren.',
      'Descarga el documento, entero o solo con las páginas seleccionadas.'
    ],
    faq: [
      [
        '¿Puedo mezclar PDF con fotos?',
        'Sí. Cada imagen JPG, PNG o WebP se convierte en una página con su misma proporción.'
      ],
      [
        '¿Se conservan los formularios?',
        'Los del primer PDF que tenga formulario y del que incluyas todas las páginas. Los demás quedan como contenido fijo, con lo que tuvieran escrito.'
      ]
    ]
  },
  'pdf-split': {
    steps: [
      'Abre el PDF.',
      'Elige si quieres un archivo cada cierto número de páginas o por rangos.',
      'Descarga el ZIP con todos los documentos.'
    ],
    faq: [
      [
        '¿Cómo se escriben los rangos?',
        'Separados por comas: «1-3, 5, 8-» crea tres archivos, con las páginas 1 a 3, la 5 y de la 8 al final.'
      ],
      [
        '¿Y si solo quiero unas páginas sueltas?',
        'Selecciónalas en las miniaturas y usa «Solo las seleccionadas»: se descargan juntas en un único PDF.'
      ]
    ]
  },
  'pdf-organize': {
    steps: [
      'Abre el PDF y mira las miniaturas de todas sus páginas.',
      'Arrástralas a su sitio, o muévelas con las flechas de cada una.',
      'Borra las que sobren, añade otras y descarga el resultado.'
    ],
    faq: [
      [
        '¿Para qué sirve la página en blanco?',
        'Para que un capítulo empiece en la cara derecha al imprimir a doble cara, o para dejar sitio a notas.'
      ],
      [
        '¿Queda algo de las páginas que borro?',
        'No. El archivo nuevo se monta solo con las páginas que dejas.'
      ]
    ]
  },
  'pdf-rotate': {
    steps: [
      'Abre el PDF.',
      'Gira todas las páginas a la vez, o selecciona solo las que estén mal.',
      'Descarga el documento: el giro queda guardado.'
    ],
    faq: [
      [
        '¿Por qué mi lector no guardaba el giro?',
        'Muchos programas solo giran la vista mientras lees. Aquí se cambia la orientación de la página dentro del archivo, así que se ve bien en cualquier lector.'
      ],
      [
        '¿Se pierde calidad?',
        'No. Solo cambia la orientación: el texto sigue siendo texto y las imágenes no se vuelven a comprimir.'
      ]
    ]
  },
  'pdf-images': {
    steps: [
      'Elige las fotos o capturas, en JPG, PNG o WebP.',
      'Ordénalas arrastrando y gira las que lo necesiten.',
      'Descarga el PDF, con una imagen por página.'
    ],
    faq: [
      [
        '¿Qué tamaño tienen las páginas?',
        'Cada una se ajusta a la proporción de su imagen, con el lado largo de un A4. No quedan márgenes blancos.'
      ],
      [
        '¿Sirve para enviar documentos escaneados?',
        'Sí, para juntar las fotos de un documento en un solo archivo. El texto seguirá siendo imagen: no se podrá buscar ni copiar.'
      ]
    ]
  },
  'pdf-export': {
    steps: [
      'Abre el PDF.',
      'Elige JPG o PNG y la resolución.',
      'Descarga las imágenes, una por página.'
    ],
    faq: [
      [
        '¿JPG o PNG?',
        'JPG para páginas con fotos, porque ocupa menos. PNG para texto, tablas y dibujos, que quedan más nítidos.'
      ],
      [
        '¿Cómo hago que quepa una línea muy larga?',
        'Elige un ancho fijo, como 80 caracteres: las líneas que no caben se parten, y todas tus capturas quedan igual de anchas.'
      ],
      [
        '¿Qué resolución elijo?',
        '96 ppp para verla en pantalla, 150 ppp para compartirla con buena lectura y 300 ppp para imprimirla.'
      ]
    ]
  },
  'pdf-text': {
    steps: [
      'Abre el PDF.',
      'Pulsa el botón de texto para extraerlo.',
      'Se descarga un archivo .txt que puedes abrir en cualquier editor.'
    ],
    faq: [
      [
        '¿Por qué no sale texto?',
        'Porque el documento está escaneado y sus páginas son fotos. Haría falta un programa de reconocimiento de texto (OCR), que esta herramienta no tiene.'
      ],
      [
        '¿Se conserva el formato?',
        'No: el .txt solo guarda las palabras. Las tablas y las columnas pueden quedar desordenadas.'
      ]
    ]
  },
  'pdf-edit': {
    steps: [
      'Abre el PDF y ve a la página que quieras cambiar.',
      'Pulsa «Añadir texto» o «Añadir imagen» y haz clic donde lo quieras.',
      'Cambia el tamaño y el color, muévelo a su sitio y descarga el archivo.'
    ],
    faq: [
      [
        '¿Puedo borrar texto del original?',
        'Aquí no: solo se añade contenido encima. Para eliminar un dato de verdad usa «Censurar PDF».'
      ],
      [
        '¿Admite tildes y otros alfabetos?',
        'Sí: tildes, eñes, griego y cirílico. Si algún carácter no se puede escribir, te avisa antes de descargar.'
      ]
    ]
  },
  'pdf-forms': {
    steps: [
      'Abre el formulario PDF.',
      'Rellena los campos sobre la propia página.',
      'Decide si quieres fijar las respuestas y descárgalo.'
    ],
    faq: [
      [
        '¿Qué significa fijar el formulario?',
        'Que las respuestas pasan a ser parte de la página y ya no se pueden cambiar. Déjalo sin fijar si otra persona tiene que completarlo.'
      ],
      [
        '¿Y si el PDF no tiene campos?',
        'Es un formulario pensado para imprimir. Usa «Añadir texto e imágenes» para escribir encima de cada línea.'
      ]
    ]
  },
  'pdf-sign': {
    steps: [
      'Abre el documento y ve a la página de la firma.',
      'Dibuja tu firma con el ratón o el dedo, o sube una imagen.',
      'Colócala, ajusta su tamaño y descarga el PDF.'
    ],
    faq: [
      [
        '¿Tiene validez legal?',
        'Es la imagen de tu firma, no una firma electrónica con certificado. Puede bastar para un acuerdo sencillo, pero para trámites oficiales suelen pedir certificado digital.'
      ],
      [
        '¿Cómo consigo una firma limpia?',
        'Fírmala en un papel blanco, hazle una foto y quítale el fondo con el editor de imágenes. Guárdala en PNG y súbela aquí.'
      ]
    ]
  },
  'pdf-numbers': {
    steps: [
      'Abre el PDF.',
      'Elige la posición y el formato: «1», «1 / 10» o «Página 1 de 10».',
      'Indica por qué número empieza y descarga el documento.'
    ],
    faq: [
      [
        '¿Cómo dejo la portada sin número?',
        'Escribe 1 en «Páginas sin numerar al principio». Si también hay un índice, cuenta sus páginas.'
      ],
      [
        '¿Puedo numerar un PDF que continúa otro?',
        'Sí: cambia el primer número. Si el documento anterior acaba en la 24, empieza por la 25.'
      ]
    ]
  },
  'pdf-watermark': {
    steps: [
      'Abre el PDF.',
      'Escribe el texto, por ejemplo «BORRADOR» o «CONFIDENCIAL».',
      'Ajusta el tamaño, el color y la opacidad, y descarga el resultado.'
    ],
    faq: [
      [
        '¿Qué opacidad conviene?',
        'Una baja: la marca debe verse sin estorbar la lectura. Compruébalo en una página con mucho texto.'
      ],
      [
        '¿Impide que copien el documento?',
        'No. Avisa de su estado o de su origen, pero el texto se puede seleccionar y la marca se puede quitar con un editor.'
      ]
    ]
  },
  'pdf-crop': {
    steps: [
      'Abre el PDF.',
      'Dibuja la zona que quieres conservar, o escribe los márgenes en milímetros.',
      'Aplícalo a todas las páginas o solo a esa, y descárgalo.'
    ],
    faq: [
      [
        '¿Lo recortado desaparece del archivo?',
        'No: queda oculto y se puede recuperar. Si hay datos privados fuera del recorte, elimínalos con «Censurar PDF».'
      ],
      [
        '¿Para qué se recorta un PDF?',
        'Sobre todo para leer en un móvil o una tableta sin márgenes anchos, o para quitar los bordes de un escaneado.'
      ]
    ]
  },
  'pdf-redact': {
    steps: [
      'Abre el PDF.',
      'Dibuja un rectángulo sobre cada dato que quieras eliminar, en todas las páginas donde aparezca.',
      'Descarga el censurado y revísalo antes de enviarlo.'
    ],
    faq: [
      [
        '¿En qué se diferencia de pintar un rectángulo negro?',
        'Un rectángulo dibujado encima deja el texto debajo, y se puede copiar. Aquí la página se convierte en imagen y el dato deja de existir en el archivo.'
      ],
      [
        '¿Por qué ya no puedo seleccionar el texto?',
        'Porque las páginas con zonas marcadas pasan a ser imágenes. Las demás conservan su texto.'
      ]
    ]
  },
  'pdf-metadata': {
    steps: [
      'Abre el PDF y mira qué datos guarda.',
      'Cambia los que quieras o bórralos todos.',
      'Descarga el archivo con los datos nuevos.'
    ],
    faq: [
      [
        '¿Qué datos lleva un PDF?',
        'El título, el autor, el programa con el que se hizo y las fechas de creación y modificación. Suelen ponerse solos, a veces con tu nombre de usuario.'
      ],
      [
        '¿Para qué sirve el título?',
        'Es el que muestran muchos lectores en la pestaña, y a menudo los buscadores. Uno claro ayuda más que «Documento1».'
      ]
    ]
  },
  'image-crop': {
    steps: [
      'Abre la imagen.',
      'Mueve el recuadro, elige una proporción o un tamaño para redes.',
      'Descárgala con las medidas que ves en pantalla.'
    ],
    faq: [
      [
        '¿Qué proporción uso?',
        '1:1 para fotos de perfil, 4:5 para publicaciones verticales, 16:9 para vídeo y presentaciones, y 9:16 para historias.'
      ],
      [
        '¿Puedo quitar los bordes blancos sin medir?',
        'Sí. «Quitar márgenes vacíos» busca dónde empieza el contenido y ajusta el recorte en cada imagen.'
      ]
    ]
  },
  'image-rotate': {
    steps: [
      'Abre una foto o varias.',
      'Gíralas a la izquierda o a la derecha, voltéalas o endereza el horizonte.',
      'Descarga el resultado.'
    ],
    faq: [
      [
        '¿Por qué mi foto sale tumbada en otras webs?',
        'El móvil guarda la orientación como un dato aparte que algunos programas no leen. Al guardarla aquí, los píxeles ya quedan en su posición.'
      ],
      [
        '¿Por qué se recorta al enderezar?',
        'Al inclinar la foto quedarían esquinas vacías. Se corta lo justo para que no se vean.'
      ]
    ]
  },
  'image-resize': {
    steps: [
      'Abre una imagen o varias.',
      'Escribe el ancho o el alto en píxeles, o elige un porcentaje.',
      'Comprueba las medidas nuevas y descárgalas.'
    ],
    faq: [
      [
        '¿Qué tamaño necesito para una web?',
        'El ancho con el que se va a ver, o el doble si quieres que se vea nítida en pantallas de alta densidad. Más grande solo la hace más lenta.'
      ],
      [
        '¿Puedo ampliar una imagen pequeña?',
        'Sí, hasta el 200 % o las medidas que escribas, pero no gana detalle y se verá más blanda.'
      ]
    ]
  },
  'image-convert': {
    steps: [
      'Abre las imágenes, también las HEIC de un iPhone.',
      'Elige el formato y baja la calidad hasta que notes la diferencia.',
      'Mira cuánto ocupa antes y después, y descárgalas.'
    ],
    faq: [
      [
        '¿Qué formato elijo?',
        'JPG si tiene que abrirse en cualquier sitio, WebP o AVIF para webs porque ocupan menos, y PNG para capturas, logos y transparencias.'
      ],
      [
        '¿Qué calidad es buena?',
        'Entre 75 y 85 casi no se nota la diferencia en fotos. Compara el antes y el después en las zonas con texto o bordes marcados.'
      ],
      [
        '¿Cómo reduzco un PNG?',
        'Baja su número de colores. En capturas y dibujos suele ahorrar mucho sin que se note.'
      ]
    ]
  },
  'image-adjust': {
    steps: [
      'Abre una foto o varias.',
      'Mueve el brillo, el contraste y la saturación, o pásala a blanco y negro.',
      'Compara el antes y el después, y descárgala.'
    ],
    faq: [
      [
        '¿Por dónde empiezo con una foto oscura?',
        'Sube primero el brillo y después un poco el contraste, para que no quede lavada. La saturación, al final y con moderación.'
      ],
      [
        '¿Puedo dar el mismo aspecto a varias?',
        'Sí: con «Los mismos ajustes para todas las imágenes», o guardando un preajuste para otro día.'
      ]
    ]
  },
  'image-background': {
    steps: [
      'Abre la foto.',
      'Pulsa «Quitar el fondo»: la primera vez descarga el modelo, de unos 5 MB.',
      'Déjalo transparente o elige un color, y descárgala.'
    ],
    faq: [
      [
        '¿Con qué fotos sale mejor?',
        'Con una persona, un animal o un objeto que destaque sobre el fondo y tenga buena luz. El pelo fino y el cristal son lo más difícil.'
      ],
      [
        '¿En qué formato la guardo?',
        'PNG, WebP o AVIF conservan la transparencia. El JPG no la admite: el fondo quedaría blanco.'
      ]
    ]
  },
  'image-text': {
    steps: [
      'Abre una foto o varias.',
      'Añade un texto o tu logo y colócalo donde quieras.',
      'Ajusta el tamaño, el giro y la opacidad, y descárgalas.'
    ],
    faq: [
      [
        '¿Cómo hago una marca de agua difícil de quitar?',
        'Márcala como repetida por toda la imagen, con poca opacidad y algo de giro. En una esquina basta con recortar.'
      ],
      [
        '¿Puedo marcar todas mis fotos a la vez?',
        'Sí. Ábrelas juntas, mantén los mismos ajustes para todas y descárgalas en un ZIP.'
      ]
    ]
  },
  'image-hide': {
    steps: [
      'Abre la foto.',
      'Dibuja un recuadro sobre cada cara, matrícula o dato.',
      'Elige si se pixela o se tapa, y descárgala.'
    ],
    faq: [
      [
        '¿Pixelar o tapar?',
        'Pixelar queda más discreto en caras. Para textos y números, tapa: a veces se pueden adivinar aunque estén pixelados.'
      ],
      [
        '¿Se puede recuperar lo que tapo?',
        'No. La imagen se guarda con los píxeles ya cambiados, sin capas ni copia del original.'
      ]
    ]
  },
  'image-metadata': {
    steps: [
      'Abre las fotos, también las HEIC.',
      'Mira qué guardan: lugar, fecha, cámara, programa o autor.',
      'Descárgalas sin esos datos.'
    ],
    faq: [
      [
        '¿Qué riesgo tiene compartir una foto con ubicación?',
        'Si la hiciste en casa, puede decir dónde vives con pocos metros de error. Pasa sobre todo al enviarla como archivo o por correo.'
      ],
      [
        '¿Las redes sociales no los quitan ya?',
        'Muchas los quitan de la foto publicada, pero antes la han recibido entera. Limpiarla antes de subirla no depende de lo que haga cada red.'
      ]
    ]
  },
  'video-trim': {
    steps: [
      'Abre el vídeo.',
      'Arrastra los extremos de la tira, o para el vídeo y pulsa «Empezar aquí» y «Acabar aquí».',
      'Elige un corte rápido o exacto y descárgalo.'
    ],
    faq: [
      [
        '¿En qué se diferencian el corte rápido y el exacto?',
        'El rápido copia el vídeo sin tocarlo, así que no pierde calidad, pero solo puede empezar en un fotograma clave, que suele haber cada pocos segundos. El exacto empieza donde digas a cambio de volver a codificar la imagen.'
      ],
      [
        '¿Por qué el corte rápido empieza un poco antes?',
        'Porque el fotograma que has elegido se guarda como diferencia con los anteriores. Se empieza en el fotograma clave previo para que se vea bien.'
      ]
    ]
  },
  'video-compress': {
    steps: [
      'Abre el vídeo.',
      'Elige cuánto comprimirlo, o «Hasta un tamaño» si tiene que caber en un límite.',
      'Baja la resolución si quieres que ocupe todavía menos, y descárgalo.'
    ],
    faq: [
      [
        '¿Cómo lo dejo listo para enviarlo por correo o por chat?',
        'Elige «Hasta un tamaño» y escribe el límite que te pongan, en MB. Si al comprimir se pasa un poco, se ajusta solo.'
      ],
      [
        '¿Se nota la pérdida de calidad?',
        'Con «Poco», casi nada. Con «Mucho» o con un tamaño muy pequeño, sí: ayuda bajar la resolución, porque cada píxel conserva más detalle.'
      ],
      [
        '¿Cuánto tarda?',
        'Depende del equipo y de lo que dure el vídeo, porque hay que volver a codificarlo entero. Puedes ver el progreso y cancelar.'
      ]
    ]
  },
  'video-convert': {
    steps: [
      'Abre el vídeo.',
      'Elige el formato nuevo.',
      'Descárgalo, o aplícalo y sigue con otra tarea.'
    ],
    faq: [
      [
        '¿Qué formato elijo?',
        'MP4, salvo que te pidan otro: es el que se abre en más sitios.'
      ],
      [
        '¿Pierde calidad?',
        'Si la imagen sirve para el formato nuevo, se copia tal cual y no pierde nada. Si no, se vuelve a codificar con calidad alta y la diferencia apenas se nota. La página te dice cuál de los dos casos es.'
      ],
      [
        '¿Puedo convertir un AVI o un WMV?',
        'Sí. Al abrirlo se ofrece descargar FFmpeg (12 MB), que lo pasa a MP4. Después puedes descargarlo así o elegir otro formato.'
      ]
    ]
  },
  'video-frames': {
    steps: [
      'Abre el vídeo y páralo en el instante que quieras.',
      'Afina con los botones de fotograma anterior y siguiente, y añádelo. O pide uno cada ciertos segundos.',
      'Elige el formato y descárgalos, en un ZIP si son varios.'
    ],
    faq: [
      [
        '¿Con qué calidad salen?',
        'Al tamaño completo del vídeo. En PNG no pierden nada; en JPG y WebP ocupan menos.'
      ],
      [
        '¿Por qué sale borroso?',
        'Si la cámara o la escena se mueven, cada fotograma está movido. Prueba con los de al lado: suele haber uno más nítido.'
      ]
    ]
  },
  'video-gif': {
    steps: [
      'Abre el vídeo y marca un tramo corto.',
      'Elige el ancho, los fotogramas por segundo y los colores.',
      'Crea el GIF, mira cómo queda y cuánto ocupa, y descárgalo.'
    ],
    faq: [
      [
        '¿Cómo hago que ocupe menos?',
        'Acorta el tramo y baja el ancho, que es lo que más pesa. Después, prueba con 10 fotogramas por segundo y 128 colores.'
      ],
      [
        '¿Por qué se ven peor los colores?',
        'Un GIF admite 256 colores por fotograma. En degradados y escenas oscuras se nota; en capturas de pantalla y dibujos, casi nada.'
      ],
      [
        '¿Un GIF tiene sonido?',
        'No, el formato no lo admite. Si lo necesitas, recorta el vídeo y compártelo como vídeo.'
      ]
    ]
  },
  'video-audio': {
    steps: [
      'Abre el vídeo.',
      'Déjalo entero o marca el tramo que te interesa.',
      'Elige MP3, WAV o el formato original, y descárgalo.'
    ],
    faq: [
      [
        '¿Qué formato elijo?',
        'El original si no quieres perder nada, MP3 si tiene que abrirse en cualquier sitio y WAV si lo vas a editar.'
      ],
      [
        '¿Qué calidad de MP3 es suficiente?',
        'Para voz bastan 128 kbit/s. Para música, 192 o más. Subirla por encima de la que tenía el vídeo no mejora el sonido.'
      ]
    ]
  },
  'video-mute': {
    steps: [
      'Abre el vídeo.',
      'Comprueba en la vista previa, que ya va en silencio, que se entiende sin sonido.',
      'Descárgalo sin audio, o aplícalo y sigue con otra tarea.'
    ],
    faq: [
      [
        '¿Pierde calidad la imagen?',
        'No. Se copia tal cual y solo se deja fuera el sonido, por eso tarda tan poco.'
      ],
      [
        '¿Se puede recuperar el sonido después?',
        'No desde el archivo nuevo: el audio no se silencia, se elimina. Conserva el original si lo vas a necesitar.'
      ]
    ]
  },
  code: {
    steps: [
      'Elige la herramienta: JSON, CSV, regex, JWT, código a imagen, historial o visualizador de Git, o auditor de paquetes.',
      'Pega tu texto, abre un archivo o arrástralo encima. Hay un ejemplo para probar.',
      'Mira el resultado, que cambia al escribir, y cópialo o descárgalo.'
    ],
    faq: [
      [
        '¿Se envían mis datos a algún servidor?',
        'No. Todo se hace en tu navegador, así que puedes usarlo con datos de trabajo. Al cerrar la página no queda nada guardado. Las herramientas de Git son distintas si abres algo de GitHub: tu navegador se lo pide a GitHub. Y el auditor envía los nombres y las versiones de los paquetes a los servicios que consulta, pero no el archivo.'
      ],
      [
        '¿Hay límite de tamaño?',
        'Se abren archivos de hasta 100 MB, según la memoria del dispositivo. Los textos largos no se enseñan enteros, pero se usan completos.'
      ],
      [
        '¿Funciona sin conexión?',
        'Sí, lo que ya hayas usado. Si instalas la web como aplicación, se guardan todas las herramientas.'
      ]
    ]
  },
  'code-json': {
    steps: [
      'Pega el JSON o abre un archivo. Si tiene un error, verás la línea y el motivo.',
      'Elige qué hacer: formatearlo, explorarlo en árbol, compararlo con otro o convertirlo.',
      'Copia el resultado o descárgalo.'
    ],
    faq: [
      [
        '¿Cambia mis números o el orden de las claves?',
        'No. Los identificadores largos conservan todas sus cifras y las claves siguen donde estaban, salvo que pidas ordenarlas.'
      ],
      [
        '¿Qué rutas entiende el buscador?',
        'Las habituales de JSONPath: $.a.b, [0], [-1] para el último, [*] para todos y ..clave para buscar en cualquier nivel. No admite filtros.'
      ],
      [
        '¿Cómo hace los tipos de TypeScript?',
        'Mira todos los elementos de cada lista: si una clave falta en alguno, la marca como opcional, y si tiene valores de varios tipos, los une.'
      ]
    ]
  },
  'code-csv': {
    steps: [
      'Abre un CSV o pega los datos. El separador se detecta solo.',
      'Limpia lo que sobre, busca y ordena pulsando el nombre de una columna.',
      'Haz un gráfico o descarga la tabla en CSV, TSV o JSON.'
    ],
    faq: [
      [
        '¿Entiende los decimales con coma?',
        'Sí. Cada columna se lee entera antes de decidir si 1.234,5 y 1,234.5 llevan coma decimal o de millares.'
      ],
      [
        '¿Se ven bien las tildes de un CSV de Excel?',
        'Sí, aunque no esté en UTF-8. Y los que se descargan de aquí llevan la marca que Excel necesita para enseñarlas bien.'
      ],
      [
        '¿Puedo abrir archivos .xlsx?',
        'No. En Excel o en Hojas de cálculo, guarda antes la hoja como CSV.'
      ]
    ]
  },
  'code-regex': {
    steps: [
      'Escribe la expresión, sin las barras, y marca las opciones.',
      'Pega el texto de prueba: las coincidencias salen marcadas y sus grupos, en la tabla.',
      'Si quieres sustituir, escribe por qué y copia el resultado.'
    ],
    faq: [
      [
        '¿Sirve para Python, Java o PHP?',
        'Usa las reglas de JavaScript. Lo básico es igual en todos, pero cambian detalles: en Python, por ejemplo, un grupo con nombre es (?P<nombre>…).'
      ],
      [
        '¿Por qué dice que tarda demasiado?',
        'Hay expresiones, como (a+)+$, que prueban millones de caminos antes de rendirse. A los dos segundos se para. En un servidor, eso mismo puede dejarlo bloqueado.'
      ]
    ]
  },
  'code-jwt': {
    steps: [
      'Pega el token. Si lleva «Bearer» delante, no hace falta quitarlo.',
      'Mira su contenido y si sigue en vigor.',
      'Para saber si es auténtico, escribe la clave y comprueba la firma.'
    ],
    faq: [
      [
        '¿Es seguro pegar aquí un token?',
        'No sale del navegador ni se guarda. Aun así, un token en vigor es como una contraseña: no lo compartas ni lo dejes en una captura.'
      ],
      [
        '¿Leerlo significa que es válido?',
        'No. El contenido de un JWT lo puede leer y escribir cualquiera; lo que demuestra quién lo hizo es la firma.'
      ],
      [
        '¿Qué firmas comprueba?',
        'HS256, HS384 y HS512 con la clave secreta, y las familias RS, PS y ES con la clave pública en PEM (BEGIN PUBLIC KEY), JWK o JWKS.'
      ]
    ]
  },
  'code-image': {
    steps: [
      'Pega el código o abre un archivo. Si solo quieres unas líneas, selecciónalas.',
      'Elige el tema, el fondo y el margen.',
      'Descarga la imagen en PNG o cópiala para pegarla donde quieras.'
    ],
    faq: [
      [
        '¿Cómo hago que quepa una línea muy larga?',
        'Elige un ancho fijo, como 80 caracteres: las líneas que no caben se parten, y todas tus capturas quedan igual de anchas.'
      ],
      [
        '¿Qué resolución elijo?',
        '2× se ve nítida en casi cualquier pantalla. Usa 3× para proyectarla o imprimirla.'
      ],
      [
        '¿Se puede leer el código con un lector de pantalla?',
        'En una imagen, no. Al publicarla, pon el código en el texto alternativo o junto a ella, y así también se podrá copiar.'
      ]
    ]
  },
  'code-history': {
    steps: [
      'Abre un archivo en GitHub, copia su dirección y pégala aquí.',
      'Elige un commit o recorre la historia con «Anterior» y «Siguiente».',
      'Mira en verde lo que añadió y en rojo lo que quitó. Marca «Solo los cambios» si el archivo es largo.',
      'Despliega «Archivos de este commit» para ver qué más cambió o se añadió, y pasa al historial de cualquiera.'
    ],
    faq: [
      [
        '¿Qué se envía y a quién?',
        'Tu navegador pide los commits y el archivo directamente a GitHub, sin ningún servidor en medio. El token, si lo pones, también va solo a GitHub.'
      ],
      [
        '¿Puedo ver repositorios privados?',
        'Sí, con un token de GitHub que tenga permiso para leer su contenido. Se queda guardado en tu navegador hasta que pulses «Quitar». Cada versión gasta entonces una petición de las 5000 por hora, pero solo la primera vez.'
      ],
      [
        '¿Por qué la historia empieza tarde?',
        'GitHub no sigue los cambios de nombre: si el archivo se llamaba de otra forma, ve a su primera versión, despliega «Archivos de este commit» y elige el que pone «Nombre anterior».'
      ]
    ]
  },
  'code-repository': {
    steps: [
      'Elige la carpeta de un proyecto con Git, o escribe la dirección de un repositorio de GitHub.',
      'Pulsa «Reproducir» para ver crecer el repositorio: cada punto es un archivo, y los autores van hacia lo que cambian.',
      'Mira en qué días hubo más trabajo, quién lo hizo y qué archivos cambian más. Pulsa un autor para ver solo lo suyo.',
      'Pulsa uno de los archivos más cambiados para ver su historial, si el repositorio está en GitHub.'
    ],
    faq: [
      [
        '¿Se sube mi repositorio a algún sitio?',
        'No. La carpeta se lee en tu navegador y no sale de él. Si escribes una dirección de GitHub, los commits se piden directamente a GitHub.'
      ],
      [
        '¿Por qué a veces la animación no tiene todo el detalle?',
        'Saber qué archivos cambió un commit gasta una petición, y sin token GitHub admite 60 por hora. Si no llegan, el repositorio también crece desde el principio, pero en los commits antiguos los archivos aparecen en un momento aproximado. Para verlo exacto, usa un token o elige la carpeta del repositorio en tu ordenador.'
      ],
      [
        'No encuentra el repositorio en mi carpeta',
        'Elige la carpeta principal del proyecto, la que tiene dentro .git, que suele estar oculta. En el móvil, el navegador puede no dejar elegir carpetas.'
      ]
    ]
  },
  'code-audit': {
    steps: [
      'Pega el enlace de un repositorio de GitHub, abre los archivos de dependencias de tu proyecto o pega el contenido de uno. Mejor los de bloqueo, como package-lock.json o Cargo.lock, que dicen la versión exacta de todo lo instalado.',
      'Pulsa «Auditar» y mira qué paquetes son vulnerables, del más grave al menos.',
      'Despliega un paquete para ver cada fallo, la versión que lo corrige, su licencia y cómo va su proyecto.',
      'Descarga el resultado en CSV si quieres guardarlo o repartir el trabajo.'
    ],
    faq: [
      [
        '¿De dónde salen los datos?',
        'Las vulnerabilidades, de OSV.dev, que reúne los avisos de GitHub, PyPA, RustSec, Go y los de paquetes maliciosos. Las licencias, las fechas y la nota de OpenSSF Scorecard, de deps.dev. Las versiones nuevas, del registro de cada lenguaje o de deps.dev.'
      ],
      [
        '¿Qué se envía y a quién?',
        'Solo el nombre y la versión de cada paquete, directamente a esos servicios. El archivo se lee en tu navegador. Si pones el enlace de un repositorio, sus archivos se piden a GitHub, y el token, si lo usas, va solo a GitHub. Lo que el archivo marca como local, de Git o de un registro privado no se consulta, pero un package.json no dice de qué registro es cada paquete: si tienes paquetes privados, usa el archivo de bloqueo.'
      ],
      [
        'Si no sale nada, ¿es seguro?',
        'Quiere decir que no hay fallos publicados de esas versiones, no que no los haya. Repítelo de vez en cuando, porque salen avisos nuevos todos los días.'
      ],
      [
        '¿Qué hago con una vulnerabilidad?',
        'Actualiza a la versión que se indica, que corrige todas las conocidas, y prueba tu proyecto. Si es de un paquete indirecto, suele bastar con actualizar el que lo pide. No todas afectan a todos los proyectos: lee el aviso para saber si usas la parte que falla.'
      ]
    ]
  },
  share: {
    steps: [
      'En el primer dispositivo, pulsa «Mostrar mi código» y escanéalo con el segundo.',
      'El segundo enseña otro código: escanéalo con el primero y quedan conectados.',
      'Elige los archivos en cualquiera de los dos y pulsa «Guardar» en el que los recibe.'
    ],
    faq: [
      [
        '¿Pasan los archivos por algún servidor?',
        'No, en ninguno de los dos modos. Van cifrados de un dispositivo a otro por WebRTC. En «Solo QR» tampoco hay servidor para conectarlos: todo lo necesario va en los códigos.'
      ],
      [
        '¿Cuándo me conviene PeerJS?',
        'Cuando el primer dispositivo no tiene cámara o quieres escanear una sola vez. A cambio, el servidor público de PeerJS pone en contacto a los dos.'
      ],
      [
        '¿Por qué no se conectan?',
        'Lo normal es que no estén en la misma red, o que sea una WiFi de invitados o de empresa que aísla los dispositivos. Una VPN encendida también puede impedirlo.'
      ],
      [
        '¿Hay límite de tamaño?',
        'No hay uno fijo, pero el archivo se guarda en el navegador hasta que lo descargas: en un móvil, uno de varios gigas puede fallar.'
      ]
    ]
  },
  games: {
    steps: [
      'Elige un juego de la lista.',
      'Da permiso al navegador si lo pide: el karaoke necesita el micrófono.',
      'Juega. No hay que registrarse ni instalar nada.'
    ],
    faq: [
      [
        '¿Funcionan sin conexión?',
        'El karaoke sí, después de abrirlo una vez. Si instalas la web como aplicación, se descarga con las demás herramientas. Trastea necesita conexión para abrirse.'
      ],
      [
        '¿Se guarda o se envía algo?',
        'Nada se envía a ningún servidor. Lo que capta tu micrófono en el karaoke no se graba, y las canciones que abres en Trastea se guardan solo en tu dispositivo.'
      ]
    ]
  },
  'game-karaoke': {
    steps: [
      'Enchufa el micrófono, pulsa «Conectar el micrófono» y da permiso al navegador. Si tienes varios, elige cuál usar.',
      'Elige una canción de prueba o abre una tuya: el audio o el vídeo y, si la tienes, su letra en LRC o UltraStar.',
      'Dale a reproducir y canta. Con auriculares o altavoces externos puedes oír tu voz con la música.'
    ],
    faq: [
      [
        '¿De dónde saco la letra sincronizada?',
        'De un archivo LRC, que guarda el momento de cada verso, o de una canción de UltraStar, que además lleva las notas. Si solo tienes el texto, pégalo y marca los tiempos mientras suena: después puedes guardarlo en LRC.'
      ],
      [
        '¿Cómo se puntúa?',
        'En las canciones de prueba y en las de UltraStar se compara tu tono con cada nota, hasta 10 000 puntos. Da igual la octava en la que cantes. Un archivo LRC no lleva notas, así que ahí solo se cuenta cuántos versos has cantado.'
      ],
      [
        '¿Se puede quitar la voz de una canción?',
        'Se puede bajar. «Atenuar la voz original» quita lo que suena igual por los dos altavoces, que suele ser la voz. Solo sirve en canciones en estéreo, y el resultado depende de cada mezcla: lo mejor es una versión instrumental.'
      ],
      [
        'Se oye un pitido al activar mi voz',
        'El micrófono está captando los altavoces. Usa auriculares, aléjalo de ellos o baja el volumen de la voz. Los auriculares también evitan que la música cuente como si cantaras.'
      ],
      [
        'Mi voz se oye con retraso',
        'Es lo que tardan el navegador y la tarjeta de sonido. Por cable es pequeño; con auriculares o altavoces Bluetooth se nota mucho, así que es mejor evitarlos.'
      ],
      [
        '¿Se graba o se envía mi voz?',
        'No. El sonido se analiza en tu navegador y se descarta al momento, y las canciones que abres tampoco salen de él.'
      ]
    ]
  }
};
