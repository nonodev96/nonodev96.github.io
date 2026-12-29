import type { CodeTask_t, Lang_t } from '@app/portfolio/i18n/lang';
import type { Aggregate_t, ChartKind_t } from './csv/chart';
import type { Cleaner_t, ColumnType_t, Delimiter_t } from './csv/csv';
import type { FileChange_t, GithubErrorCode_t } from './history/github';
import type { Backdrop_t } from './image/draw';
import type { ThemeKey_t } from './image/themes';
import type { JsonErrorCode_t } from './json/json';
import type { JwtErrorCode_t, JwtStatus_t } from './jwt/jwt';
import { GITHUB_TOKEN_UI } from './shared/github-token.i18n';
import type { TextFileError_t } from './shared/text-file';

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
  allTasks: 'Todo Code Studio',
  tasks: {
    json: {
      title: 'JSON Studio',
      seoTitle: 'JSON Studio: formatear, validar y comparar JSON',
      lead: 'Formatea, valida, explora y compara JSON, y conviértelo a YAML, CSV o TypeScript.',
      description:
        'Formatea y valida JSON, explóralo en árbol, busca por ruta, compara dos documentos y conviértelo a YAML, CSV o TypeScript sin enviarlo a nadie.'
    },
    csv: {
      title: 'CSV Studio',
      seoTitle: 'CSV Studio: ver y limpiar CSV y hacer gráficos',
      lead: 'Abre un CSV, ordénalo, búscalo y límpialo, mira qué hay en cada columna y haz gráficos.',
      description:
        'Abre archivos CSV y TSV en el navegador: ordena, busca, limpia duplicados, resume cada columna, crea gráficos y expórtalo a CSV, TSV o JSON.'
    },
    regex: {
      title: 'Probador de regex',
      lead: 'Prueba expresiones regulares de JavaScript: coincidencias en color, grupos y sustituciones.',
      description:
        'Prueba expresiones regulares de JavaScript online: resalta las coincidencias, enseña los grupos de captura y sustituye texto al momento.'
    },
    jwt: {
      title: 'Lector de JWT',
      lead: 'Lee un token JWT, mira si ha caducado y comprueba su firma. El token no sale del navegador.',
      description:
        'Decodifica tokens JWT en el navegador: cabecera, contenido y fechas de caducidad, y comprueba la firma HS, RS, PS o ES sin enviar el token.'
    },
    image: {
      title: 'Código a imagen',
      lead: 'Convierte un trozo de código en una imagen con colores para un artículo, una charla o las redes.',
      description:
        'Crea capturas de código bonitas: colores por lenguaje, temas claros y oscuros, fondo, márgenes y números de línea. Descárgalas en PNG, sin marcas.'
    },
    history: {
      title: 'Historial de Git',
      seoTitle: 'Historial de Git: ver los cambios de un archivo',
      lead: 'Recorre las versiones de un archivo de GitHub y mira qué cambió en cada commit.',
      description:
        'Mira la historia de un archivo de GitHub commit a commit, con lo añadido y lo quitado en color. Gratis, sin registro y sin servidor intermedio.'
    },
    repository: {
      title: 'Visualizador de Git',
      seoTitle: 'Visualizador de Git: actividad y autores',
      lead: 'Abre un repositorio de Git y mira cómo ha crecido: animación, actividad, autores y archivos más cambiados.',
      description:
        'Mira la historia de un repositorio de Git en el navegador: animación, calendario de actividad, autores y archivos más cambiados, sin subir nada.'
    },
    audit: {
      title: 'Auditor de paquetes',
      seoTitle: 'Auditor de paquetes: npm, PyPI, Maven y más',
      lead: 'Busca vulnerabilidades, paquetes abandonados, versiones nuevas y licencias en las dependencias de tu proyecto, en diez lenguajes.',
      description:
        'Audita las dependencias de npm, Python, Rust, Go, Java, .NET, Ruby o PHP: vulnerabilidades, licencias y versiones nuevas. Gratis y sin registro.'
    }
  } as Record<CodeTask_t, TaskMeta_t>,
  shared: {
    open: 'Abrir archivo',
    clear: 'Vaciar',
    download: 'Descargar',
    big: (millions: string) =>
      `El texto tiene ${millions} millones de caracteres y no se enseña aquí, pero se está usando entero.`,
    cut: 'Solo se enseña el principio. Al copiarlo o descargarlo va entero.',
    fileErrors: {
      tooLarge: 'El archivo ocupa más de 100 MB. Prueba con uno más pequeño.',
      binary: 'No se puede leer: no parece un archivo de texto.'
    } satisfies Record<TextFileError_t, string>
  },
  json: {
    view: 'Qué hacer',
    views: {
      format: 'Formatear',
      tree: 'Explorar',
      compare: 'Comparar',
      convert: 'Convertir'
    },
    input: 'JSON',
    output: 'Resultado',
    indent: 'Sangría',
    indents: {
      two: '2 espacios',
      four: '4 espacios',
      tab: 'Tabulador',
      none: 'Minificar'
    },
    sort: 'Ordenar las claves por orden alfabético',
    valid: (keys: number, values: number, depth: number) =>
      `JSON válido: ${keys} ${keys === 1 ? 'clave' : 'claves'}, ${values} ${values === 1 ? 'valor' : 'valores'} y ${depth} ${depth === 1 ? 'nivel' : 'niveles'}.`,
    duplicates: (paths: string) =>
      `Hay claves repetidas, y casi todos los programas se quedan solo con la última: ${paths}`,
    errorAt: (message: string, line: number, column: number) =>
      `Línea ${line}, columna ${column}: ${message}`,
    errors: {
      end: 'el JSON se acaba antes de tiempo. Falta cerrar algo.',
      unexpected: 'aquí no va esto. Se esperaba un valor o un cierre.',
      quotes: 'las claves y los textos van entre comillas dobles.',
      comment: 'JSON no admite comentarios.',
      trailingComma: 'sobra la coma antes del cierre.',
      comma: 'falta una coma antes de este elemento.',
      colon: 'faltan los dos puntos después de la clave.',
      string: 'el texto no se cierra o tiene un salto de línea sin escapar.',
      escape: 'la barra invertida no forma un escape válido.',
      number: 'el número no está bien escrito.',
      extra: 'sobra texto después del JSON.',
      deep: 'hay demasiados niveles, uno dentro de otro.'
    } satisfies Record<JsonErrorCode_t, string>,
    query: 'Buscar por ruta',
    queryHelp:
      'Por ejemplo: $.libros[0].autor, $.libros[*].titulo o ..titulo, que busca en todos los niveles.',
    queryError: 'La ruta no está bien escrita.',
    found: (n: number) => (n === 1 ? '1 resultado' : `${n} resultados`),
    tree: 'Árbol',
    expand: 'Desplegar todo',
    collapse: 'Plegar todo',
    toggle: 'Desplegar o plegar',
    usePath: 'Buscar esta ruta',
    items: (n: number) => (n === 1 ? '1 elemento' : `${n} elementos`),
    keys: (n: number) => (n === 1 ? '1 clave' : `${n} claves`),
    more: 'Enseñar más',
    other: 'JSON con el que comparar',
    changes: 'Diferencias',
    same: 'Tienen el mismo contenido.',
    summary: (added: number, removed: number, changed: number) =>
      `${added} ${added === 1 ? 'añadido' : 'añadidos'}, ${removed} ${removed === 1 ? 'quitado' : 'quitados'} y ${changed} ${changed === 1 ? 'cambiado' : 'cambiados'}.`,
    compareHelp:
      'Compara el contenido: ni los espacios ni el orden de las claves cuentan. Las listas se comparan posición a posición.',
    kinds: { added: 'Añadido', removed: 'Quitado', changed: 'Cambiado' },
    path: 'Ruta',
    before: 'Antes',
    after: 'Después',
    change: 'Cambio',
    target: 'Convertir a',
    targets: { yaml: 'YAML', csv: 'CSV', typescript: 'TypeScript' },
    csvHelp:
      'Una fila por elemento de la lista. Los objetos de dentro se reparten en columnas y las listas quedan como JSON.',
    convertError:
      'No se ha podido convertir. Comprueba la conexión y vuelve a intentarlo.',
    sample:
      '{"tienda":"Librería Central","abierta":true,"libros":[{"id":1,"titulo":"Cien años de soledad","autor":{"nombre":"Gabriel García Márquez","pais":"Colombia"},"precio":19.95,"etiquetas":["novela","clásico"]},{"id":2,"titulo":"La casa de los espíritus","autor":{"nombre":"Isabel Allende","pais":"Chile"},"precio":17.5,"etiquetas":["novela"],"oferta":true}],"direccion":null}',
    sampleOther:
      '{"tienda":"Librería Central","abierta":false,"libros":[{"id":1,"titulo":"Cien años de soledad","autor":{"nombre":"Gabriel García Márquez","pais":"Colombia"},"precio":21.9,"etiquetas":["novela","clásico"]},{"id":2,"titulo":"La casa de los espíritus","autor":{"nombre":"Isabel Allende","pais":"Chile"},"precio":17.5,"etiquetas":["novela"]}],"direccion":"Calle Mayor, 1"}'
  },
  csv: {
    input: 'Datos en CSV o TSV',
    delimiter: 'Separador',
    auto: (name: string) => `Automático (${name})`,
    delimiters: {
      ',': 'coma',
      ';': 'punto y coma',
      '\t': 'tabulador',
      '|': 'barra'
    } satisfies Record<Delimiter_t, string>,
    header: 'La primera fila son los nombres de las columnas',
    column: (n: number) => `Columna ${n}`,
    empty: 'Pega unos datos o abre un archivo para empezar.',
    view: 'Qué ver',
    views: { table: 'Tabla', columns: 'Columnas', chart: 'Gráfico' },
    clean: 'Limpiar',
    cleaners: {
      trim: 'Quitar espacios de más',
      duplicates: 'Quitar filas repetidas',
      empty: 'Quitar filas y columnas vacías'
    } satisfies Record<Cleaner_t, string>,
    cleaned: (rows: number, columns: number, cells: number) => {
      const parts = [
        rows ? `${rows} ${rows === 1 ? 'fila quitada' : 'filas quitadas'}` : '',
        columns
          ? `${columns} ${columns === 1 ? 'columna quitada' : 'columnas quitadas'}`
          : '',
        cells
          ? `${cells} ${cells === 1 ? 'celda cambiada' : 'celdas cambiadas'}`
          : ''
      ].filter(Boolean);
      return parts.length
        ? `${parts.join(' y ')}.`
        : 'No había nada que limpiar.';
    },
    undo: 'Deshacer',
    undone: 'Deshecho.',
    search: 'Buscar en la tabla',
    rows: (shown: number, total: number) =>
      shown === total
        ? `${total} ${total === 1 ? 'fila' : 'filas'}`
        : `${shown} de ${total} filas`,
    sortBy: 'Ordenar por',
    previous: 'Anterior',
    next: 'Siguiente',
    page: (page: number, pages: number) => `Página ${page} de ${pages}`,
    name: 'Columna',
    type: 'Tipo',
    types: {
      number: 'Número',
      date: 'Fecha',
      boolean: 'Sí o no',
      text: 'Texto',
      empty: 'Vacía'
    } satisfies Record<ColumnType_t, string>,
    filled: 'Con datos',
    unique: 'Distintos',
    min: 'Mínimo',
    max: 'Máximo',
    mean: 'Media',
    sum: 'Suma',
    kind: 'Tipo de gráfico',
    kinds: {
      bar: 'Barras',
      line: 'Líneas',
      pie: 'Sectores',
      scatter: 'Dispersión',
      histogram: 'Histograma'
    } satisfies Record<ChartKind_t, string>,
    axisX: {
      group: 'Agrupar por',
      value: 'Columna',
      scatter: 'Eje horizontal'
    },
    axisY: { value: 'Valor', scatter: 'Eje vertical' },
    aggregate: 'Cálculo',
    aggregates: {
      count: 'Contar filas',
      sum: 'Suma',
      mean: 'Media',
      min: 'Mínimo',
      max: 'Máximo'
    } satisfies Record<Aggregate_t, string>,
    count: 'Filas',
    other: 'Otros',
    blank: '(vacío)',
    noNumbers:
      'Este gráfico necesita una columna de números, y no hay ninguna.',
    hidden: (n: number) =>
      `No caben todos: faltan ${n}. Filtra los datos en la tabla para verlos.`,
    filtered:
      'El gráfico usa solo las filas que coinciden con la búsqueda de la tabla.',
    chartError:
      'No se ha podido cargar el gráfico. Comprueba la conexión y vuelve a intentarlo.',
    chartLabel: 'Gráfico de los datos',
    export: 'Descargar los datos',
    exportHelp: 'Con la limpieza, el orden y la búsqueda que hayas aplicado.',
    fileName: 'datos',
    sample: `fecha;ciudad;producto;unidades;precio
2026-01-12;Jaén;Aceite;14;8,95
2026-01-19;Granada;Miel;6;7,50
2026-02-03;Jaén;Queso;9;12,40
2026-02-11;Córdoba;Aceite;21;8,95
2026-02-25;Sevilla;Miel;11;7,50
2026-03-04;Granada;Aceite;17;9,20
2026-03-18;Jaén;Aceite;25;9,20
2026-03-30;Sevilla;Queso;8;12,40
2026-04-09;Córdoba;Queso;13;12,90
2026-04-21;Málaga;Aceite;30;9,20
2026-05-06;Málaga;Miel;15;7,80
2026-05-19;Jaén;Miel;10;7,80
2026-06-02;Sevilla;Aceite;28;9,45
2026-06-16;Granada;Queso;12;12,90`
  },
  regex: {
    pattern: 'Expresión regular',
    flags: 'Opciones',
    flagNames: {
      g: 'todas las coincidencias',
      i: 'sin distinguir mayúsculas',
      m: '^ y $ en cada línea',
      s: 'el punto incluye saltos de línea',
      u: 'Unicode',
      y: 'solo desde el principio'
    },
    text: 'Texto de prueba',
    replace: 'Sustituir por',
    replaceHelp:
      'Usa $1 o $<nombre> para los grupos y $& para toda la coincidencia.',
    replaced: 'Texto sustituido',
    matches: 'Coincidencias',
    preview: 'Texto con las coincidencias marcadas',
    none: 'No hay ninguna coincidencia.',
    empty: 'Escribe una expresión para empezar.',
    count: (n: number) => (n === 1 ? '1 coincidencia' : `${n} coincidencias`),
    first: (n: number) => `Se enseñan las ${n} primeras.`,
    invalid: (message: string) => `La expresión no es válida: ${message}`,
    timeout:
      'La expresión tarda demasiado con este texto y se ha parado. Suele pasar con repeticiones dentro de otras, como (a+)+.',
    failed:
      'No se ha podido probar la expresión. Comprueba la conexión y recarga la página.',
    position: 'Posición',
    match: 'Coincidencia',
    groups: 'Grupos',
    unmatched: 'sin usar',
    blank: '(vacía)',
    cheatsheet: 'Chuleta',
    cheats: [
      [
        '\\d \\w \\s',
        'Una cifra; una letra sin tilde, cifra o guion bajo; un espacio'
      ],
      ['[abc] [^abc]', 'Uno de esos caracteres; cualquiera menos esos'],
      ['a* a+ a?', 'Cero o más; uno o más; cero o uno'],
      ['a{2,4}', 'Entre dos y cuatro veces'],
      ['.*?', 'Lo menos posible, en lugar de lo más posible'],
      ['^ $ \\b', 'Principio; final; límite de palabra'],
      ['(…) (?:…)', 'Grupo que se guarda; grupo que no'],
      ['(?<año>…)', 'Grupo con nombre'],
      ['a|b', 'Una cosa o la otra'],
      ['(?=…) (?!…)', 'Va seguido de; no va seguido de'],
      ['\\p{L}', 'Cualquier letra, también ñ y á. Necesita la opción u']
    ],
    samplePattern: '(?<dia>\\d{1,2})/(?<mes>\\d{1,2})/(?<año>\\d{4})',
    sampleReplacement: '$<año>-$<mes>-$<dia>',
    sampleText:
      'La charla es el 14/11/2026 y el taller, el 5/12/2026.\nLas entradas salen a la venta el 01/10/2026.'
  },
  jwt: {
    input: 'Token JWT',
    header: 'Cabecera',
    payload: 'Contenido',
    claims: 'Campos conocidos',
    names: {
      iss: 'Emisor',
      sub: 'Sujeto',
      aud: 'Destinatario',
      exp: 'Caduca',
      nbf: 'Válido desde',
      iat: 'Emitido',
      auth_time: 'Inicio de sesión',
      jti: 'Identificador',
      scope: 'Permisos'
    },
    status: {
      expired: 'Caducado',
      early: 'Todavía no vale',
      active: 'En vigor',
      endless: 'Sin fecha de caducidad'
    } satisfies Record<JwtStatus_t, string>,
    statusHelp:
      'Según las fechas del token y el reloj de tu dispositivo. No dice nada de la firma.',
    errors: {
      parts: 'Un JWT tiene tres partes separadas por puntos.',
      encrypted: 'Es un token cifrado (JWE): sin la clave no se puede leer.',
      base64: 'Esta parte no es Base64URL válido:',
      json: 'Esta parte no contiene un objeto JSON:'
    } satisfies Record<JwtErrorCode_t, string>,
    parts: { header: 'cabecera', payload: 'contenido', signature: 'firma' },
    signature: 'Comprobar la firma',
    secret: 'Clave secreta',
    base64: 'La clave está en Base64',
    publicKey: 'Clave pública (PEM o JWK)',
    algorithm: 'Algoritmo:',
    valid: 'La firma es correcta.',
    invalid: 'La firma no corresponde a esta clave.',
    badKey: 'La clave no se puede leer o no es de este algoritmo.',
    noKey: 'Escribe la clave para comprobarla. Tampoco sale del navegador.',
    none: 'El token no va firmado (alg: none): cualquiera puede haberlo escrito.',
    unknown: 'Este algoritmo no se puede comprobar en el navegador.',
    sampleKey: 'clave-de-ejemplo',
    sample:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc2NzIyNTYwMCwiZXhwIjoyMDgyNzU4NDAwfQ.h0KwlMsj-P27TsFTK7HQ-sqCTL5WpmdN7X_viEBOs_M'
  },
  image: {
    code: 'Código',
    language: 'Lenguaje',
    plain: 'Sin colores',
    theme: 'Tema',
    themes: {
      dark: 'Oscuro',
      light: 'Claro',
      dracula: 'Dracula',
      nord: 'Nord',
      monokai: 'Monokai'
    } satisfies Record<ThemeKey_t, string>,
    backdrop: 'Fondo',
    backdrops: {
      sand: 'Arena',
      ocean: 'Océano',
      sunset: 'Atardecer',
      forest: 'Bosque',
      ink: 'Tinta',
      custom: 'Otro color',
      none: 'Transparente'
    } satisfies Record<Backdrop_t, string>,
    padding: 'Margen',
    paddings: {
      none: 'Ninguno',
      small: 'Pequeño',
      medium: 'Medio',
      large: 'Grande'
    },
    title: 'Título',
    titleHelp: 'Opcional, como el nombre del archivo.',
    window: 'Barra de ventana',
    rounded: 'Esquinas redondas',
    shadow: 'Sombra',
    color: 'Color del fondo',
    numbers: 'Números de línea',
    numberings: {
      none: 'Sin números',
      one: 'Desde el 1',
      real: 'Los del código'
    },
    width: 'Ancho',
    auto: 'Automático',
    columns: (n: number) => `${n} caracteres`,
    selectHelp: 'Selecciona unas líneas para capturar solo esas.',
    capturing: (from: number, to: number) =>
      from === to
        ? `Se captura solo la línea ${from}.`
        : `Se capturan solo las líneas ${from} a ${to}.`,
    scale: 'Resolución',
    preview: 'Vista previa',
    size: (w: number, h: number) => `${w} × ${h} px`,
    alt: (name: string) => `Captura de código: ${name}`,
    download: 'Descargar PNG',
    copy: 'Copiar imagen',
    copied: 'Copiada',
    copyError: 'No se pudo copiar',
    empty: 'Escribe o pega código para crear la imagen.',
    tooBig:
      'La imagen sería demasiado grande. Baja la resolución o quita código.',
    fileName: 'codigo',
    sampleTitle: 'saludo.ts',
    sample: `interface Persona {
  nombre: string;
  idioma: 'es' | 'en';
}

// Saluda a cada persona en su idioma
export function saludar({ nombre, idioma }: Persona): string {
  const saludo = idioma === 'es' ? 'Hola' : 'Hello';
  return \`\${saludo}, \${nombre}!\`;
}`
  },
  history: {
    input: 'Dirección del archivo en GitHub',
    help: 'Cópiala de la barra del navegador con el archivo abierto en GitHub. Hay una de ejemplo para probar.',
    open: 'Ver historial',
    opening: 'Cargando…',
    tokenTitle: 'Repositorios privados o más peticiones',
    tokenHelp:
      'Sin identificarte, GitHub admite 60 peticiones por hora, y cada historial gasta una por cada 100 commits. Ver los archivos de un commit gasta otra, pero solo la primera vez. Con un token son 5000, y puedes abrir tus repositorios privados.',
    commits: 'Commits, del más antiguo al más nuevo',
    count: (n: number, more: boolean) =>
      more
        ? `Los ${n} commits más recientes.`
        : `${n} ${n === 1 ? 'commit' : 'commits'}.`,
    keys: 'Elige uno, o pasa de uno a otro con las flechas del teclado.',
    more: 'Más antiguos',
    older: 'Anterior',
    newer: 'Siguiente',
    changesOnly: 'Solo los cambios',
    fullscreen: 'Pantalla completa',
    exitFullscreen: 'Salir de pantalla completa',
    by: (author: string, date: string) => `${author}, ${date}.`,
    onGithub: (sha: string) => `Ver el commit ${sha} en GitHub`,
    loading: 'Cargando esta versión…',
    first: 'Primera versión del archivo.',
    gone: 'Este commit borró el archivo.',
    same: 'El texto no cambia en este commit.',
    summary: (added: number, removed: number) =>
      `${added} ${added === 1 ? 'línea añadida' : 'líneas añadidas'} y ${removed} ${removed === 1 ? 'quitada' : 'quitadas'}`,
    code: 'Código de esta versión',
    files: 'Archivos de este commit',
    filter: 'Filtrar por nombre',
    noFiles: 'Ningún archivo.',
    filesCut: 'El commit tiene más: solo se enseñan los primeros.',
    changes: {
      added: 'Añadido',
      modified: 'Cambiado',
      removed: 'Borrado',
      renamed: 'Renombrado',
      previous: 'Nombre anterior'
    } satisfies Record<FileChange_t, string>,
    hidden: (n: number) =>
      n === 1 ? '1 línea sin cambios' : `${n} líneas sin cambios`,
    link: 'Copiar enlace',
    linkCopied: 'Copiado',
    quota: (left: number, total: number) =>
      `Te quedan ${left} de ${total} peticiones a GitHub esta hora.`,
    limitUntil: (time: string) => `Podrás seguir a las ${time}.`,
    errors: {
      url: 'No es la dirección de un archivo de GitHub. Tiene que ser como https://github.com/usuario/repositorio/blob/main/README.md',
      notFound:
        'GitHub no encuentra el repositorio o la rama. Si es privado, hace falta un token con permiso para leerlo.',
      empty: 'No hay ningún commit de ese archivo en esa rama.',
      limit:
        'Has llegado al límite de peticiones de GitHub. Con un token es mucho mayor.',
      ...GITHUB_TOKEN_UI.es.errors,
      tooLarge: 'Esta versión es demasiado grande para compararla aquí.',
      binary: 'No se puede enseñar: no es un archivo de texto.',
      network:
        'GitHub no responde. Comprueba la conexión y vuelve a intentarlo.'
    } satisfies Record<GithubErrorCode_t, string>
  }
};

export type CodeUi_t = typeof es;

const en: CodeUi_t = {
  allTasks: 'All of Code Studio',
  tasks: {
    json: {
      title: 'JSON Studio',
      seoTitle: 'JSON Studio: format, validate and compare JSON',
      lead: 'Format, validate, explore and compare JSON, and convert it to YAML, CSV or TypeScript.',
      description:
        'Format and validate JSON, explore it as a tree, search by path, compare two documents and convert it to YAML, CSV or TypeScript in your browser.'
    },
    csv: {
      title: 'CSV Studio',
      seoTitle: 'CSV Studio: view, clean and chart CSV files',
      lead: 'Open a CSV, sort it, search it and clean it, see what is in each column and draw charts.',
      description:
        'Open CSV and TSV files in your browser: sort, search, remove duplicates, summarize each column, draw charts and export to CSV, TSV or JSON.'
    },
    regex: {
      title: 'Regex tester',
      lead: 'Test JavaScript regular expressions: highlighted matches, groups and replacements.',
      description:
        'Test JavaScript regular expressions online: highlight the matches, inspect the capture groups and replace text as you type. Nothing is uploaded.'
    },
    jwt: {
      title: 'JWT decoder',
      lead: 'Read a JWT token, see whether it has expired and check its signature. It never leaves the browser.',
      description:
        'Decode JWT tokens in your browser: header, payload and expiry dates, and verify HS, RS, PS or ES signatures without sending the token anywhere.'
    },
    image: {
      title: 'Code to image',
      lead: 'Turn a piece of code into a colored image for an article, a talk or social media.',
      description:
        'Create good-looking code screenshots: syntax colors, light and dark themes, background, padding and line numbers. Download as PNG, no watermark.'
    },
    history: {
      title: 'Git history',
      seoTitle: 'Git history: see how a GitHub file changed',
      lead: 'Step through the versions of a file on GitHub and see what changed in each commit.',
      description:
        'See the history of a file on GitHub commit by commit, with added and removed lines in color. Free, no sign-up and no server in between.'
    },
    repository: {
      title: 'Git visualizer',
      seoTitle: 'Git visualizer: activity and authors',
      lead: 'Open a Git repository and see how it grew: animation, activity, authors and most changed files.',
      description:
        'See the history of a Git repository in your browser: animation, activity calendar, authors and most changed files, without uploading anything.'
    },
    audit: {
      title: 'Package auditor',
      seoTitle: 'Package auditor: npm, PyPI, Maven and more',
      lead: 'Find vulnerabilities, abandoned packages, new versions and licenses in the dependencies of your project, in ten languages.',
      description:
        'Audit npm, Python, Rust, Go, Java, .NET, Ruby or PHP dependencies: known vulnerabilities, licenses and new versions. Free, with no sign-up.'
    }
  },
  shared: {
    open: 'Open file',
    clear: 'Clear',
    download: 'Download',
    big: (millions) =>
      `The text has ${millions} million characters, so it is not shown here, but all of it is being used.`,
    cut: 'Only the beginning is shown. Copying or downloading it includes everything.',
    fileErrors: {
      tooLarge: 'The file is over 100 MB. Try a smaller one.',
      binary: 'It cannot be read: it does not look like a text file.'
    }
  },
  json: {
    view: 'What to do',
    views: {
      format: 'Format',
      tree: 'Explore',
      compare: 'Compare',
      convert: 'Convert'
    },
    input: 'JSON',
    output: 'Result',
    indent: 'Indentation',
    indents: { two: '2 spaces', four: '4 spaces', tab: 'Tab', none: 'Minify' },
    sort: 'Sort the keys alphabetically',
    valid: (keys, values, depth) =>
      `Valid JSON: ${keys} ${keys === 1 ? 'key' : 'keys'}, ${values} ${values === 1 ? 'value' : 'values'} and ${depth} ${depth === 1 ? 'level' : 'levels'}.`,
    duplicates: (paths) =>
      `Some keys are repeated, and most programs keep only the last one: ${paths}`,
    errorAt: (message, line, column) =>
      `Line ${line}, column ${column}: ${message}`,
    errors: {
      end: 'the JSON ends too early. Something is not closed.',
      unexpected:
        'this does not belong here. A value or a closing bracket was expected.',
      quotes: 'keys and strings need double quotes.',
      comment: 'JSON does not allow comments.',
      trailingComma: 'there is an extra comma before the closing bracket.',
      comma: 'a comma is missing before this item.',
      colon: 'the colon after the key is missing.',
      string: 'the string is not closed or has an unescaped line break.',
      escape: 'the backslash does not start a valid escape.',
      number: 'the number is not written correctly.',
      extra: 'there is extra text after the JSON.',
      deep: 'there are too many nested levels.'
    },
    query: 'Search by path',
    queryHelp:
      'For example: $.books[0].author, $.books[*].title or ..title, which looks at every level.',
    queryError: 'The path is not written correctly.',
    found: (n) => (n === 1 ? '1 result' : `${n} results`),
    tree: 'Tree',
    expand: 'Expand all',
    collapse: 'Collapse all',
    toggle: 'Expand or collapse',
    usePath: 'Search this path',
    items: (n) => (n === 1 ? '1 item' : `${n} items`),
    keys: (n) => (n === 1 ? '1 key' : `${n} keys`),
    more: 'Show more',
    other: 'JSON to compare with',
    changes: 'Differences',
    same: 'Both have the same content.',
    summary: (added, removed, changed) =>
      `${added} added, ${removed} removed and ${changed} changed.`,
    compareHelp:
      'It compares the content: spaces and key order do not count. Lists are compared position by position.',
    kinds: { added: 'Added', removed: 'Removed', changed: 'Changed' },
    path: 'Path',
    before: 'Before',
    after: 'After',
    change: 'Change',
    target: 'Convert to',
    targets: { yaml: 'YAML', csv: 'CSV', typescript: 'TypeScript' },
    csvHelp:
      'One row per item in the list. Nested objects become columns and nested lists stay as JSON.',
    convertError:
      'It could not be converted. Check your connection and try again.',
    sample:
      '{"store":"Central Bookshop","open":true,"books":[{"id":1,"title":"One Hundred Years of Solitude","author":{"name":"Gabriel García Márquez","country":"Colombia"},"price":19.95,"tags":["novel","classic"]},{"id":2,"title":"The House of the Spirits","author":{"name":"Isabel Allende","country":"Chile"},"price":17.5,"tags":["novel"],"onSale":true}],"address":null}',
    sampleOther:
      '{"store":"Central Bookshop","open":false,"books":[{"id":1,"title":"One Hundred Years of Solitude","author":{"name":"Gabriel García Márquez","country":"Colombia"},"price":21.9,"tags":["novel","classic"]},{"id":2,"title":"The House of the Spirits","author":{"name":"Isabel Allende","country":"Chile"},"price":17.5,"tags":["novel"]}],"address":"1 Main Street"}'
  },
  csv: {
    input: 'CSV or TSV data',
    delimiter: 'Separator',
    auto: (name) => `Automatic (${name})`,
    delimiters: { ',': 'comma', ';': 'semicolon', '\t': 'tab', '|': 'pipe' },
    header: 'The first row has the column names',
    column: (n) => `Column ${n}`,
    empty: 'Paste some data or open a file to start.',
    view: 'What to see',
    views: { table: 'Table', columns: 'Columns', chart: 'Chart' },
    clean: 'Clean',
    cleaners: {
      trim: 'Remove extra spaces',
      duplicates: 'Remove repeated rows',
      empty: 'Remove empty rows and columns'
    },
    cleaned: (rows, columns, cells) => {
      const parts = [
        rows ? `${rows} ${rows === 1 ? 'row' : 'rows'} removed` : '',
        columns
          ? `${columns} ${columns === 1 ? 'column' : 'columns'} removed`
          : '',
        cells ? `${cells} ${cells === 1 ? 'cell' : 'cells'} changed` : ''
      ].filter(Boolean);
      return parts.length
        ? `${parts.join(' and ')}.`
        : 'There was nothing to clean.';
    },
    undo: 'Undo',
    undone: 'Undone.',
    search: 'Search the table',
    rows: (shown, total) =>
      shown === total
        ? `${total} ${total === 1 ? 'row' : 'rows'}`
        : `${shown} of ${total} rows`,
    sortBy: 'Sort by',
    previous: 'Previous',
    next: 'Next',
    page: (page, pages) => `Page ${page} of ${pages}`,
    name: 'Column',
    type: 'Type',
    types: {
      number: 'Number',
      date: 'Date',
      boolean: 'Yes or no',
      text: 'Text',
      empty: 'Empty'
    },
    filled: 'With data',
    unique: 'Unique',
    min: 'Minimum',
    max: 'Maximum',
    mean: 'Average',
    sum: 'Sum',
    kind: 'Chart type',
    kinds: {
      bar: 'Bars',
      line: 'Lines',
      pie: 'Pie',
      scatter: 'Scatter',
      histogram: 'Histogram'
    },
    axisX: { group: 'Group by', value: 'Column', scatter: 'Horizontal axis' },
    axisY: { value: 'Value', scatter: 'Vertical axis' },
    aggregate: 'Calculation',
    aggregates: {
      count: 'Count rows',
      sum: 'Sum',
      mean: 'Average',
      min: 'Minimum',
      max: 'Maximum'
    },
    count: 'Rows',
    other: 'Other',
    blank: '(empty)',
    noNumbers: 'This chart needs a column of numbers, and there is none.',
    hidden: (n) =>
      `Not everything fits: ${n} left out. Filter the data in the table to see them.`,
    filtered: 'The chart only uses the rows that match the table search.',
    chartError:
      'The chart could not be loaded. Check your connection and try again.',
    chartLabel: 'Chart of the data',
    export: 'Download the data',
    exportHelp: 'With the cleaning, sorting and search you have applied.',
    fileName: 'data',
    sample: `date,city,product,units,price
2026-01-12,Leeds,Olive oil,14,8.95
2026-01-19,Bristol,Honey,6,7.50
2026-02-03,Leeds,Cheese,9,12.40
2026-02-11,York,Olive oil,21,8.95
2026-02-25,London,Honey,11,7.50
2026-03-04,Bristol,Olive oil,17,9.20
2026-03-18,Leeds,Olive oil,25,9.20
2026-03-30,London,Cheese,8,12.40
2026-04-09,York,Cheese,13,12.90
2026-04-21,Bath,Olive oil,30,9.20
2026-05-06,Bath,Honey,15,7.80
2026-05-19,Leeds,Honey,10,7.80
2026-06-02,London,Olive oil,28,9.45
2026-06-16,Bristol,Cheese,12,12.90`
  },
  regex: {
    pattern: 'Regular expression',
    flags: 'Flags',
    flagNames: {
      g: 'all matches',
      i: 'ignore case',
      m: '^ and $ on every line',
      s: 'dot matches line breaks',
      u: 'Unicode',
      y: 'only from the start'
    },
    text: 'Test text',
    replace: 'Replace with',
    replaceHelp: 'Use $1 or $<name> for the groups and $& for the whole match.',
    replaced: 'Replaced text',
    matches: 'Matches',
    preview: 'Text with the matches highlighted',
    none: 'There are no matches.',
    empty: 'Type an expression to start.',
    count: (n) => (n === 1 ? '1 match' : `${n} matches`),
    first: (n) => `The first ${n} are shown.`,
    invalid: (message) => `The expression is not valid: ${message}`,
    timeout:
      'The expression takes too long on this text and was stopped. It usually happens with nested repetitions, such as (a+)+.',
    failed:
      'The expression could not be tested. Check your connection and reload the page.',
    position: 'Position',
    match: 'Match',
    groups: 'Groups',
    unmatched: 'not used',
    blank: '(empty)',
    cheatsheet: 'Cheat sheet',
    cheats: [
      [
        '\\d \\w \\s',
        'A digit; an unaccented letter, digit or underscore; a space'
      ],
      ['[abc] [^abc]', 'One of those characters; any other character'],
      ['a* a+ a?', 'Zero or more; one or more; zero or one'],
      ['a{2,4}', 'Between two and four times'],
      ['.*?', 'As little as possible, instead of as much as possible'],
      ['^ $ \\b', 'Start; end; word boundary'],
      ['(…) (?:…)', 'Capturing group; non-capturing group'],
      ['(?<year>…)', 'Named group'],
      ['a|b', 'One thing or the other'],
      ['(?=…) (?!…)', 'Followed by; not followed by'],
      ['\\p{L}', 'Any letter, including ñ and á. Needs the u flag']
    ],
    samplePattern: '(?<day>\\d{1,2})/(?<month>\\d{1,2})/(?<year>\\d{4})',
    sampleReplacement: '$<year>-$<month>-$<day>',
    sampleText:
      'The talk is on 14/11/2026 and the workshop on 5/12/2026.\nTickets go on sale on 01/10/2026.'
  },
  jwt: {
    input: 'JWT token',
    header: 'Header',
    payload: 'Payload',
    claims: 'Known fields',
    names: {
      iss: 'Issuer',
      sub: 'Subject',
      aud: 'Audience',
      exp: 'Expires',
      nbf: 'Valid from',
      iat: 'Issued',
      auth_time: 'Signed in',
      jti: 'Identifier',
      scope: 'Permissions'
    },
    status: {
      expired: 'Expired',
      early: 'Not valid yet',
      active: 'In force',
      endless: 'No expiry date'
    },
    statusHelp:
      'Based on the token dates and your device clock. It says nothing about the signature.',
    errors: {
      parts: 'A JWT has three parts separated by dots.',
      encrypted:
        'This is an encrypted token (JWE): it cannot be read without the key.',
      base64: 'This part is not valid Base64URL:',
      json: 'This part does not contain a JSON object:'
    },
    parts: { header: 'header', payload: 'payload', signature: 'signature' },
    signature: 'Check the signature',
    secret: 'Secret key',
    base64: 'The key is in Base64',
    publicKey: 'Public key (PEM or JWK)',
    algorithm: 'Algorithm:',
    valid: 'The signature is correct.',
    invalid: 'The signature does not match this key.',
    badKey: 'The key cannot be read or does not belong to this algorithm.',
    noKey: 'Enter the key to check it. It never leaves the browser either.',
    none: 'The token is not signed (alg: none): anyone could have written it.',
    unknown: 'This algorithm cannot be checked in the browser.',
    sampleKey: 'example-secret',
    sample:
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkFkYSBMb3ZlbGFjZSIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTc2NzIyNTYwMCwiZXhwIjoyMDgyNzU4NDAwfQ.KIVtKW7RMDc7R0mUzXOjWNtqEdTCAsuKHd4RX9bRlNY'
  },
  image: {
    code: 'Code',
    language: 'Language',
    plain: 'No colors',
    theme: 'Theme',
    themes: {
      dark: 'Dark',
      light: 'Light',
      dracula: 'Dracula',
      nord: 'Nord',
      monokai: 'Monokai'
    },
    backdrop: 'Background',
    backdrops: {
      sand: 'Sand',
      ocean: 'Ocean',
      sunset: 'Sunset',
      forest: 'Forest',
      ink: 'Ink',
      custom: 'Another color',
      none: 'Transparent'
    },
    padding: 'Padding',
    paddings: {
      none: 'None',
      small: 'Small',
      medium: 'Medium',
      large: 'Large'
    },
    title: 'Title',
    titleHelp: 'Optional, such as the file name.',
    window: 'Window bar',
    rounded: 'Rounded corners',
    shadow: 'Shadow',
    color: 'Background color',
    numbers: 'Line numbers',
    numberings: { none: 'No numbers', one: 'From 1', real: 'Same as the code' },
    width: 'Width',
    auto: 'Automatic',
    columns: (n) => `${n} characters`,
    selectHelp: 'Select some lines to capture only those.',
    capturing: (from, to) =>
      from === to
        ? `Capturing only line ${from}.`
        : `Capturing only lines ${from} to ${to}.`,
    scale: 'Resolution',
    preview: 'Preview',
    size: (w, h) => `${w} × ${h} px`,
    alt: (name) => `Code screenshot: ${name}`,
    download: 'Download PNG',
    copy: 'Copy image',
    copied: 'Copied',
    copyError: 'Could not copy',
    empty: 'Type or paste code to create the image.',
    tooBig:
      'The image would be too large. Lower the resolution or remove some code.',
    fileName: 'code',
    sampleTitle: 'greeting.ts',
    sample: `interface Person {
  name: string;
  language: 'es' | 'en';
}

// Greets each person in their language
export function greet({ name, language }: Person): string {
  const greeting = language === 'es' ? 'Hola' : 'Hello';
  return \`\${greeting}, \${name}!\`;
}`
  },
  history: {
    input: 'Address of the file on GitHub',
    help: 'Copy it from the address bar with the file open on GitHub. There is an example to try.',
    open: 'View history',
    opening: 'Loading…',
    tokenTitle: 'Private repositories or more requests',
    tokenHelp:
      'Without signing in, GitHub allows 60 requests per hour, and each history uses one for every 100 commits. Listing the files of a commit uses another, but only the first time. With a token you get 5000, and you can open your private repositories.',
    commits: 'Commits, from oldest to newest',
    count: (n, more) =>
      more
        ? `The ${n} most recent commits.`
        : `${n} ${n === 1 ? 'commit' : 'commits'}.`,
    keys: 'Pick one, or move between them with the arrow keys.',
    more: 'Older ones',
    older: 'Previous',
    newer: 'Next',
    changesOnly: 'Changes only',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    by: (author, date) => `${author}, ${date}.`,
    onGithub: (sha) => `View commit ${sha} on GitHub`,
    loading: 'Loading this version…',
    first: 'First version of the file.',
    gone: 'This commit deleted the file.',
    same: 'The text does not change in this commit.',
    summary: (added, removed) =>
      `${added} ${added === 1 ? 'line' : 'lines'} added and ${removed} removed`,
    code: 'Code of this version',
    files: 'Files in this commit',
    filter: 'Filter by name',
    noFiles: 'No files.',
    filesCut: 'The commit has more: only the first ones are shown.',
    changes: {
      added: 'Added',
      modified: 'Changed',
      removed: 'Deleted',
      renamed: 'Renamed',
      previous: 'Previous name'
    },
    hidden: (n) => (n === 1 ? '1 unchanged line' : `${n} unchanged lines`),
    link: 'Copy link',
    linkCopied: 'Copied',
    quota: (left, total) =>
      `You have ${left} of ${total} GitHub requests left this hour.`,
    limitUntil: (time) => `You can continue at ${time}.`,
    errors: {
      url: 'This is not the address of a file on GitHub. It should look like https://github.com/user/repository/blob/main/README.md',
      notFound:
        'GitHub cannot find the repository or the branch. If it is private, you need a token that can read it.',
      empty: 'There are no commits of that file in that branch.',
      limit:
        'You have reached the GitHub request limit. It is much higher with a token.',
      ...GITHUB_TOKEN_UI.en.errors,
      tooLarge: 'This version is too large to compare here.',
      binary: 'It cannot be shown: it is not a text file.',
      network: 'GitHub is not responding. Check your connection and try again.'
    }
  }
};

export const CODE_UI: Record<Lang_t, CodeUi_t> = { es, en };
