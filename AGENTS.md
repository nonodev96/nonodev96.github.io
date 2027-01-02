# AGENTS.md

Guía para los agentes de IA que trabajan en este repositorio. El [README](README.md) es la presentación para personas; los detalles técnicos van aquí.

Es la web de Antonio Mudarra Machuca (nonodev96): portfolio, blog, charlas y herramientas que funcionan en el navegador. Angular con componentes standalone, pre-renderizada como HTML estático y publicada en GitHub Pages, en <https://nonodev96.github.io>. No hay servidor propio.

**Índice**: [Comandos](#comandos) · [Reglas](#reglas) · [Mapa del código](#mapa-del-código) · [Idiomas y rutas](#idiomas-y-rutas) · [Blog](#blog) · [Charlas](#charlas-con-revealjs) · [Herramientas](#herramientas) · [Tema, buscador y más](#tema-buscador-sin-conexión-y-comentarios) · [SEO](#seo) · [Seguridad](#seguridad) · [WebMCP y llms.txt](#la-web-para-agentes-de-ia) · [Publicación](#publicación)

## Comandos

Node.js 22 y pnpm (no uses npm ni yarn).

```bash
pnpm install
pnpm start       # desarrollo, en http://localhost:4200, sin CSP
pnpm format      # Biome: da formato, ordena los import y corrige lo que puede
pnpm lint        # angular-eslint; pnpm lint-fix corrige lo que puede
pnpm build       # compila, pre-renderiza y ejecuta scripts/postbuild.mjs
pnpm seo         # metadatos, sitemap, enlaces internos y datos estructurados
pnpm e2e         # usa las herramientas, el buscador y la web sin conexión en Chromium
pnpm lighthouse  # velocidad, accesibilidad y SEO de una página de cada tipo
```

- `seo`, `e2e` y `lighthouse` miran lo compilado en `dist/nonodev96/browser`: ejecuta antes `pnpm build`.
- La primera vez, `pnpm e2e` necesita `pnpm exec playwright install chromium`.
- Un solo archivo de pruebas: `pnpm e2e e2e/pdf.spec.ts`.

**Antes de dar un cambio por terminado**: `pnpm format`, `pnpm lint`, `pnpm build`, `pnpm seo` y `pnpm e2e`. Si solo cambia documentación, no hace falta.

## Reglas

- **Todo en dos idiomas.** Cada texto, página o entrada va en español y en inglés.
- **Colores**: usa las variables `--swiss-*`, nunca colores escritos a mano, para que funcione el tema oscuro.
- **Librerías pesadas**: se descargan solo cuando hacen falta, con `import()`. No importes `echarts` ni `monaco-editor` enteros.
- **Privacidad**: las herramientas trabajan en el navegador. No envíes a ningún servidor lo que escribe o abre el usuario. Al compartir archivos, van directos de un dispositivo al otro. «Historial de Git» solo habla con GitHub, igual que «Visualizador de Git». «Auditor de paquetes» envía el nombre y la versión de cada paquete a los servicios que consulta, y lo avisa junto al botón; nunca el archivo.
- **Scripts**: nada de `onclick="…"` en el HTML. Un servicio externo nuevo necesita permiso en la [política de seguridad](#seguridad).
- **Direcciones**: con barra final en los `href` escritos a mano. Si cambias una, [deja una redirección](#seo).
- **Pruebas**: una herramienta nueva o cambiada lleva su prueba en `e2e`. Comprueban el resultado: abren el PDF, leen el QR o miden la imagen descargada. También fallan si la página deja errores en la consola.
- **Estilo**: el formato lo pone Biome (`biome.jsonc`) en todo menos en el HTML, porque no entiende las plantillas de Angular. ESLint revisa el TypeScript de `src` y las plantillas; Biome, los estilos, los scripts, las pruebas y el JSON. No añadas reglas de formato a ESLint. Selectores con prefijo `nn` y clases terminadas en `Component` o `Page`. Los componentes nuevos, con `ChangeDetectionStrategy.OnPush`. Importa con `@app/…` y `@shared/…`.
- **Comentarios, commits y pull requests**: en español. Sin atribuciones a una IA: ni `Co-Authored-By` ni «Generated with…».
- **Documentación**: si cambias algo que se explica aquí, actualiza este archivo en el mismo cambio. No lo añadas al README.

## Mapa del código

| Ruta | Qué hay |
| --- | --- |
| `src/app/app.routes.ts`, `src/app/app.routes.server.ts` | Rutas y páginas que se pre-renderizan |
| `src/app/portfolio/portfolio.data.ts`, `portfolio.data.en.ts` | Contenido: perfil, proyectos, charlas, CV |
| `src/app/portfolio/i18n` | Idiomas, rutas traducidas y textos de la interfaz |
| `src/app/portfolio/pages` | Una carpeta por página; las herramientas, en `pages/tools` |
| `src/app/portfolio/charts`, `quantum`, `adversarial` | Gráficos y animaciones del blog |
| `src/app/portfolio/slides` | Presentaciones con Reveal.js |
| `src/app/services` | SEO, tema, analítica, sin conexión, WebMCP, Pomodoro |
| `src/app/shared` | Markdown, Prism y piezas comunes |
| `src/assets/blog`, `src/assets/talks` | Entradas y presentaciones en Markdown |
| `src/scss` | Estilos globales; el diseño, en `swiss.scss` |
| `src/index.html` | Tema, consentimiento, Trusted Types y Tag Manager, antes de Angular |
| `scripts` | Lo que se genera y se comprueba al compilar |
| `e2e` | Pruebas con Playwright |
| `docs/analitica.md` | Analítica, eventos, cookies y favicon |
| `ejemplos` | Código de ejemplo de las charlas |

## Idiomas y rutas

La web está en español en la raíz (`/proyectos`) y en inglés bajo `/en` (`/en/projects`).

- **Contenido**: `src/app/portfolio/portfolio.data.ts` (español) y `portfolio.data.en.ts` (inglés). Si añades algo a uno, añádelo al otro: la compilación falla si falta. El CV sale del repositorio [nonodev96/cv](https://github.com/nonodev96/cv): mantenlos iguales.
- **Textos de la interfaz**: `src/app/portfolio/i18n/ui.ts`.
- **Rutas de cada idioma**: `src/app/portfolio/i18n/lang.ts`.

## Blog

### Añadir una entrada

1. Crea `src/assets/blog/NNN_nombre.md` y su versión en inglés, `NNN_nombre.en.md`.
2. Añádela a `src/assets/blog/list-articles.json`, con `"filename_en": "NNN_nombre.en.md"`. Sin `filename_en`, la web en inglés muestra la versión en español, con la canónica en la española y fuera del sitemap.
3. En la cabecera, `summary` es el resumen del listado y `description` el de los buscadores, de 120 a 160 caracteres.
4. Las imágenes van como `<img>` con `alt`, `width` y `height`, para que la página no salte al cargarlas.

Si rehaces una entrada ya publicada, pon la fecha en `updated: "AAAA-MM-DD"`. Sale junto a la de publicación, en los datos estructurados y en el sitemap, y es lo que avisa a los buscadores del cambio.

### Gráficos

Un bloque ```` ```echarts ```` con la opción de ECharts en JSON se convierte en un gráfico. Admite además `height`, el alto en píxeles o `[alto, alto en móvil]`.

El código está en `src/app/portfolio/charts`. Al compilar, cada gráfico se dibuja como SVG dentro del HTML (`static-charts.ts`), y en el navegador se cambia por el interactivo cuando se acerca a la pantalla (`render-charts.ts`). Solo se incluyen los tipos de gráfico y componentes registrados en `echarts-core.ts`: si una entrada necesita otro, añádelo ahí. Importar `echarts` entero desde otra parte lo metería completo en el bundle.

### Animaciones

Un bloque ```` ```quantum ```` o ```` ```adversarial ```` con un JSON (`type`, `title`, `caption`…) se convierte en una animación de Three.js, que solo se descarga si la entrada la usa.

El código está en `src/app/portfolio/quantum` y `src/app/portfolio/adversarial`. Comparten, en `quantum`, el lienzo (`three-kit.ts`), el bucle de pintado con un único contexto WebGL (`render-loop.ts`) y el montaje (`widgets.ts`).

### RSS

`scripts/postbuild.mjs` genera al compilar el RSS del blog (`/rss.xml`, `/en/rss.xml`) y el de las charlas (`/charlas/rss.xml`, `/en/talks/rss.xml`, desde `WORKSHOPS`). El [perfil de GitHub](https://github.com/nonodev96/nonodev96) lee los que están en inglés, así que al publicar aquí se actualiza solo.

El del blog lleva el artículo completo, que `scripts/lectores.mjs` saca de la página ya pre-renderizada: gráficos y diagramas como imagen, fórmulas en MathML y código coloreado. Las imágenes las dibuja Chrome al compilar; si no está en una ruta habitual, indícala en `CHROME_PATH`. Sin Chrome, el RSS se genera sin esas imágenes.

## Charlas con Reveal.js

### Añadir una presentación

1. Crea `src/assets/talks/NNN_nombre.md` con `title` y `summary` en la cabecera, y su versión en inglés.
2. Añade su `slug` y su `filename` a `src/assets/talks/list-talks.json`, con `filename_en` para la inglesa. Sin ella, la web en inglés enseña la española. De esa lista salen la ruta (`/charlas/<slug>`, `/en/talks/<slug>`), el HTML pre-renderizado, el sitemap y la imagen de vista previa.
3. Para que aparezca en la página de Charlas, pon `slides: '/charlas/<slug>/'` en su entrada de `portfolio.data.ts` y `slides: '/en/talks/<slug>/'` en la de `portfolio.data.en.ts`.

### Escribir las diapositivas

`---` separa diapositivas y `--` las apila en vertical. Además:

| Se escribe | Resultado |
| --- | --- |
| `Nota: …` al final de la diapositiva | Notas del orador (tecla `S`) |
| ```` ```yaml [1-3\|5] ```` | Código que destaca líneas por pasos |
| `<!-- .element: class="fragment" -->` | El elemento anterior aparece al avanzar |
| `<!-- .slide: class="cover" -->` | Portada |
| `<!-- .slide: class="divider" -->` | Cambio de bloque |
| `<p class="eyebrow">`, `<p class="lead">` | Antetítulo y entradilla |
| `<div class="cols"><div>…</div><div>…</div></div>` | Dos columnas |
| `<ol class="flow"><li>…</li></ol>` | Recorrido con flechas |

### Código

- En `src/app/portfolio/slides`: `deck.ts` monta Reveal.js, `code-steps.ts` colorea el código con Prism y `slides.component.ts` es el componente. Para usarlo en otra página: `<nn-slides [markdown]="md" embedded />`. Reveal.js solo se descarga al abrir una presentación.
- El tema es `src/scss/reveal-theme.scss` (bundle `reveal.css`). Los colores son tokens `--deck-*` en dos mixins, `light` y `dark`. En cada presentación se cambia de uno a otro con la tecla `T`.
- `?print-pdf` prepara la presentación para guardarla como PDF desde el diálogo de imprimir.

## Herramientas

Están en `/herramientas` y `/en/tools`, con una carpeta por herramienta en `src/app/portfolio/pages/tools`. En esta sección, las rutas parten de esa carpeta.

### Añadir una herramienta

1. Su clave y sus rutas, en `src/app/portfolio/i18n/lang.ts`.
2. La ruta, en `src/app/app.routes.ts`.
3. Sus textos, en `tools.i18n.ts`.
4. Sus pasos y preguntas frecuentes, en `shared/guides.es.ts` y `shared/guides.en.ts`.
5. Su imagen de vista previa, en `PAGES` de `scripts/postbuild.mjs`, en los dos idiomas.
6. Su prueba, en `e2e`.

Los editores, Code Studio y los juegos se dividen en tareas, cada una con su página. Todos siguen el mismo esquema:

| Grupo | Tareas y rutas (`lang.ts`) | Textos | Trabajo |
| --- | --- | --- | --- |
| `pdf` | `PDF_TASKS` | `pdf/pdf.i18n.ts` | `pdf/tasks.ts`, `pdf/pdf-export.ts` |
| `image` | `IMAGE_TASKS` | `image/image.i18n.ts` | `image/effects.ts` |
| `video` | `VIDEO_TASKS` | `video/video.i18n.ts` | `video/media.ts` |
| `code` | `CODE_TASKS` | `code/code.i18n.ts` | Una carpeta por herramienta |
| `games` | `GAME_TASKS` | `games/games.i18n.ts` | Una carpeta por juego |

### Codificador (`encoder`)

Toma sus algoritmos de `ALGORITHMS` y `GROUPS`, en `encoder/encoder.ts`. Para añadir otro: su función ahí, su grupo y su nombre en `tools.i18n.ts`.

### Editor de PDF (`pdf`)

- Usa `pdf-lib` para modificar y `pdfjs-dist` para pintar. `angular.json` copia a `/assets/pdfjs` el worker, las fuentes y los decodificadores de `pdfjs-dist`; solo se descargan al abrir un archivo.
- Lo que enseña cada tarea está en `tasks.ts`. Todas comparten el documento abierto (`pdf-editor.store.ts`).

### Editor de imágenes (`image`)

- Los ajustes van en fracciones de la imagen, para que valgan igual en la vista previa y en el original.
- Quitar el fondo usa TensorFlow.js en un trabajador web (`background.worker.ts`) con el modelo de `src/assets/models`, convertido con `scripts/onnx-a-tfjs.py`. Se descarga al pulsar el botón.
- Lo que el navegador no abre o no guarda (HEIC, AVIF, PNG con menos colores y WebP en Safari) va en `codecs.worker.ts`, y cada librería se descarga solo al usarla.

### Editor de vídeo (`video`)

- `media.ts` usa [Mediabunny](https://mediabunny.dev) sobre los códecs del propio navegador (WebCodecs). Se descarga al abrir un vídeo.
- Lo que se puede copiar no se recodifica: el corte rápido, quitar el audio y sacarlo en su formato original. Al convertir, la imagen y el sonido se copian si son de los códecs habituales del formato nuevo (`COMMON_CODECS`).
- Si el navegador no codifica AAC, como Firefox, se descarga un codificador. El de MP3 (LAME) solo se descarga si se elige ese formato.
- El GIF se monta en `gif.worker.ts`. `compress.ts` calcula las medidas y los bits por segundo para comprimir.
- Lo que el navegador no sabe leer, como HEVC o AVI, se hace en `ffmpeg.ts` con [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm): son 12 MB, que se descargan solo si se pide con el botón. **Es GPL**, así que va aparte en `/assets/ffmpeg`, con su licencia, y no se guarda para usarlo sin conexión hasta que se usa.

### Code Studio (`code`)

- La lógica de cada herramienta va aparte de su página.
- **JSON**: `json/json.ts` es un lector propio, porque `JSON.parse` redondea los números largos y reordena claves. `yaml` solo se descarga al convertir.
- **CSV**: los gráficos usan el ECharts del blog (`src/app/portfolio/charts/echarts-core.ts`).
- **Regex**: se prueban en un trabajador (`regex/regex.worker.ts`) que se para a los dos segundos.
- **Editor**: `shared/code-editor.component.ts`, dentro de `code`, es un campo de texto que en ordenadores se cambia por [Monaco](https://github.com/microsoft/monaco-editor), que no funciona en móviles. `shared/monaco.ts` importa solo las funciones y los lenguajes que se usan.
- **Historial de Git** (`history`): `github.ts` pide los commits a la API de GitHub, que sin token admite 60 peticiones por hora, y cada versión a `raw.githubusercontent.com`, que no gasta de ese límite pero no acepta el token desde el navegador. Por eso los repositorios privados leen las versiones de la API. Los archivos de un commit gastan otra petición, así que solo se piden al desplegar la lista. Los commits llegan de cien en cien, que gasta lo mismo que pedir diez, pero salen de diez en diez al desplazarse. `diff.ts` compara las líneas y conserva el identificador de las que siguen en pantalla, para que al cambiar de commit solo se animen las que entran y las que se van. `code/shared/fullscreen.ts` pone la pantalla completa, también en el visualizador. El token lo pide `shared/github-token.component.ts`, que también usa el visualizador: lo comprueba al pegarlo y lo guarda en `localStorage`, para que sirva en toda la web y dure. En el mismo dominio hay otros proyectos que lo pueden leer, así que la página recomienda un token de solo lectura y tiene un botón para quitarlo. `savedToken()` lo da a quien lo necesite.
- **Caché de GitHub** (`code/shared/github-cache.ts`): las dos herramientas guardan con la Cache API lo que va con el sha de un commit, que no cambia, y así no vuelve a gastar peticiones. Lo que va con el nombre de una rama se pide siempre. Lo de los repositorios privados va aparte y se borra al quitar o cambiar el token.
- **Visualizador de Git** (`repository`): lee la carpeta `.git` en un trabajador. `git-objects.ts` es un lector propio de los objetos de Git, porque isomorphic-git tarda más de diez veces más en un repositorio grande, y `git-repo.ts` saca de ahí lo mismo que `git log --no-renames --name-status`. De GitHub (`github-repo.ts`) los commits llegan de cien en cien, pero saber qué archivos cambia cada uno gasta una petición, así que eso se mira primero en los 10 últimos y en los que ya estén guardados (`filesFrom`). Después, si quedan peticiones para todos los demás, los lee `rest()`. Si no, `outline()` pide la lista de archivos de unos pocos commits repartidos por la historia, para que la animación crezca desde el principio aunque sea aproximada, y el resto llega por tandas, con `older()`. Los de este repositorio no gastan ninguna: `scripts/git-history.mjs` los apunta al compilar en `/git-history.json`, y por eso el workflow descarga toda la historia (`fetch-depth: 0`). `history.ts` los prepara, vengan de donde vengan: los ordena con los padres antes que los hijos, junta los nombres de una misma persona y apunta en `fixes` los archivos que aparecen o desaparecen al juntar ramas, para que la animación acabe con los que hay de verdad.
  - La animación (`animation`) es propia, inspirada en Gource, y no depende de Angular salvo su componente. `scene.ts` sabe qué archivos hay en cada commit; `layout.ts` coloca las carpetas con fuerzas (`d3-force`), y al saltar de golpe a otro momento parte de círculos dentro de círculos (`d3-hierarchy`); `renderer.ts` dibuja con WebGL2 y `labels.ts` escribe los nombres en otro lienzo; `player.ts` lo une todo. Nada debe saltar de sitio: las carpetas y la cámara van con muelles, y el hueco de un archivo borrado se queda para el siguiente. Si los fotogramas tardan, se dibuja con menos píxeles. Los archivos no se mueven dentro de su carpeta: se quedan en la tarjeta gráfica y en cada fotograma solo se calculan las carpetas, así que rinde casi igual con muchos más archivos. Usa los colores del tema. A pantalla completa el dibujo la llena, con los controles encima (`below` es lo que tapan); donde no se puede pedir, como en Safari de iPhone, llena la ventana. Dentro de la página, con un dedo se desplaza la página y con dos el dibujo.
- **Código a imagen**: se dibuja en un lienzo con los tokens de Prism. Para añadir un lenguaje, ponlo en `LANGUAGES`, en `image/tokens.ts`; en `EXTRA`, si no está en el bundle `prism.js`; y en `shared/monaco.ts`, para el editor.

- **Auditor de paquetes** (`audit`): `formats.ts` lee los archivos de dependencias; para añadir uno, ponlo en `FORMATS`, que los reconoce por el nombre o, si se pegan, por lo que tienen dentro. `audit.ts` junta lo que dice cada proveedor, y si uno falla se enseña lo de los demás con un aviso:
  - `github-files.ts`: con el enlace de un repositorio, pide la lista de archivos y lee los que elige `chooseFiles()`: los de bloqueo y, donde no hay, los que dicen qué se pide (`family` e `isLock` en `FORMATS`). Los de una familia se leen juntos, porque `build.gradle` puede tomar las versiones de `variables.gradle`, y los que no tienen dependencias no se enseñan.
  - `osv.ts`: vulnerabilidades, de OSV.dev. La consulta por lotes solo da identificadores, así que cada aviso se pide aparte. Los que hablan de lo mismo se juntan por sus alias, y de sus tramos sale la versión que lo corrige todo.
  - `deps-dev.ts`: licencias, fechas, repositorio y OpenSSF Scorecard, de deps.dev. Usa los lotes de su API `v3alpha`, que puede cambiar. Rechaza la petición previa (`OPTIONS`) del navegador, así que el cuerpo va como texto y no como JSON (`http.ts`).
  - `registries.ts`: la última versión. Gasta una petición por paquete, así que con más de 100 solo se mira la de los directos y los vulnerables, y el resto con un botón. deps.dev no tiene PHP, Dart ni Elixir, y ahí la licencia y el repositorio también salen del registro.
  - `versions.ts` compara versiones de cualquier gestor con unas reglas comunes, que no son las exactas de cada uno.

### Compartir archivos (`share`)

- Conecta dos navegadores por WebRTC. Hay dos formas, con lo común en `link.ts`:
  - `qr-link.ts`, la de por defecto, no usa ningún servidor: cada dispositivo escanea el código del otro. `signal.ts` resume la conexión para que quepa en un QR fácil de leer.
  - `peer-link.ts` usa el servidor público de [PeerJS](https://peerjs.com) y uno de Google (STUN) para que los dispositivos se encuentren. PeerJS solo se descarga y se contacta al elegirlo.
- Una vez conectados, los archivos van por `transfer.ts`.
- Los enlaces llevan los datos tras la `#`, igual que los de «Historial de Git», y `src/index.html` los aparta antes de cargar Google Tag Manager.

### Juegos (`games`)

- **Trastea** no está aquí: es un enlace desde `games-home.page.ts` a la web de su repositorio, [clone-hero-godot](https://github.com/nonodev96/clone-hero-godot).
- **Karaoke** (`karaoke`): la canción, sea de prueba, un audio o un vídeo, suena siempre en el mismo `<video>`, y su tiempo es el reloj de la letra y de los puntos.
  - `lyrics.ts` lee LRC y UltraStar. Sin tiempos, la página deja marcarlos mientras suena y guardarlos en LRC. Solo UltraStar y las de prueba llevan notas.
  - `demos.ts` tiene las canciones de prueba, **todas de dominio público**, y las toca con osciladores. No añadas música ni letras con derechos.
  - `audio.ts` conecta la música y el micrófono con Web Audio. El micrófono se pide sin cancelación de eco ni reducción de ruido, que estropean el canto. La voz no sale por los altavoces hasta que se activa, para que no se acople.
  - `pitch.ts` saca el tono de la voz y `score.ts` lo compara con las notas, sin mirar la octava. El micrófono no se graba ni se envía.

## Tema, buscador, sin conexión y comentarios

- **Tema oscuro**: sigue el del sistema hasta que se elige otro con el botón del menú (`src/app/services/theme`). La elección se guarda en el navegador y la aplica `src/index.html` antes de pintar. Las variables `--swiss-*` están en `src/scss/swiss.scss`, con un valor para cada tema. Los gráficos, los diagramas y las animaciones se quedan sobre fondo claro.
- **Iconos** de los editores: en `src/scss/icons.scss`, solo los que se usan.
- **Buscador** (`/buscar`, `/en/search`): busca en el texto completo de la web. `scripts/search-index.mjs` saca el índice de cada idioma de las páginas ya compiladas, y solo se descarga al abrir el buscador.
- **Sin conexión**: `/sw.js` se registra al abrir una herramienta y guarda lo que se va usando. Si se instala la web como aplicación, descarga todas las herramientas (unos 11 MB). La plantilla es `scripts/sw.js`, y `scripts/offline.mjs` pone la lista de archivos al compilar. Solo atiende las direcciones de esta web, porque en el mismo dominio hay otros proyectos.
- **Comentarios**: usan [giscus](https://giscus.app), que los guarda en las Discussions del repositorio. El repositorio y la categoría están en `COMMENTS`, en `src/app/portfolio/pages/blog-post/comments.component.ts`. Los dos idiomas de un artículo comparten los comentarios. No se carga nada de giscus hasta que el lector pulsa el botón.
- **Analítica**: los eventos y el consentimiento están en [docs/analitica.md](docs/analitica.md).

## SEO

- `SeoService` (`src/app/services/seo`) pone en cada página el título, la descripción, la canónica, `hreflang`, Open Graph y los datos estructurados. Cada página lo llama con sus textos; `parents` son las páginas de las que cuelga, para las migas de pan.
- Las direcciones llevan barra final (`TrailingSlashPathLocationStrategy`), como las sirve GitHub Pages. Los enlaces con `routerLink` la ponen solos; en un `href` escrito a mano hay que ponerla.
- Si cambias la dirección de una página, deja la antigua como `redirectTo` en `app.routes.ts` y añádela a las redirecciones de `app.routes.server.ts`: se publica una página que lleva a la nueva.
- El sitemap lo genera `scripts/postbuild.mjs` al compilar.

## Seguridad

GitHub Pages no deja configurar cabeceras HTTP, así que la política de seguridad de contenido (CSP) va en un `<meta>` de cada página. La pone `scripts/csp.mjs` al final de `pnpm build`; con `pnpm start` no hay CSP, así que prueba con la web compilada lo que pueda bloquear.

- **Scripts**: solo se ejecutan los que están en el HTML, por su hash, y los que cargan ellos. Un `onclick="…"` escrito en el HTML no funciona, y la compilación falla si encuentra uno.
- **Trusted Types**: un texto que se inserta como HTML pasa antes por las reglas de `src/index.html`, que quitan lo que ejecuta código. Un script externo solo se carga si es de esta web o de Google. Para usar otro servicio, añade ahí su dominio.
- **`/.well-known/security.txt`**: dice cómo avisar de un fallo. Caduca a los once meses de la última publicación.
- **Lo que falta**: HSTS con `includeSubDomains`, COOP y la protección contra clickjacking (`frame-ancestors`) solo funcionan como cabeceras HTTP, y con GitHub Pages no se pueden poner.

## La web para agentes de IA

Esto es para los agentes que visitan la web publicada, no para los que cambian el código.

- `scripts/agents.mjs` genera `/llms.txt`, el índice de la web, a partir del título y la descripción de cada página, y en `/.well-known/` una guía para agentes, la lista de guías y el manifiesto que las anuncia (`ai-catalog.json`, repetido como `ard.json` para Lighthouse).
- Cada artículo tiene una copia en Markdown junto a su página (`/blog/<slug>/index.md`), enlazada desde su cabecera y desde `llms.txt`.
- `robots.txt` deja que buscadores y asistentes de IA usen la web para responder, pero no para entrenar modelos (`Content-Signal`, en `scripts/postbuild.mjs`).
- `src/app/services/webmcp` da herramientas de [WebMCP](https://webmachinelearning.github.io/webmcp/) a los agentes que navegan por la web: `search_site`, `open_page` y las de `tool-list.ts` (contraste, contraseñas, QR, codificador y Pomodoro). Están todas disponibles desde cualquier página: al usar una de `tool-list.ts` se abre su página, que hace el trabajo con `pageTool()`. Funciona con las dos versiones de la API, `window.toolManager` y la anterior, `document.modelContext`.
- Un `<form>` nuevo lleva `toolname` y `tooldescription`, y al enviarse llama a `answerAgent()` para responder al agente.
- Chrome aún tiene WebMCP en pruebas: lo activa el token de `<meta http-equiv="origin-trial">` en `src/index.html`, que caduca el 25 de mayo de 2027 y solo vale para `https://nonodev96.github.io`. Se renueva en la [página de la prueba](https://developer.chrome.com/origintrials/#/register_trial/4163014905550602241). En local hay que activar `chrome://flags/#enable-webmcp-testing`.

## Publicación

`.github/workflows/deploy.yaml` compila y comprueba cada pull request, y publica al llegar a `main`.

- Si falla `pnpm format-check` (Biome, sin cambiar nada), `pnpm lint`, `pnpm build`, `pnpm seo` o `pnpm e2e`, no se publica. Lighthouse avisa, pero no frena la publicación, porque su nota de velocidad cambia de una prueba a otra.
- Al publicar, `scripts/indexnow.mjs` avisa a Bing y a los demás buscadores de [IndexNow](https://www.indexnow.org) de las páginas nuevas, cambiadas o quitadas. Las saca de comparar el sitemap nuevo con el publicado, así que una entrada rehecha necesita su `updated`.
- Dependabot abre los lunes las PR de actualización, agrupadas y con versiones de al menos tres días (`.github/dependabot.yml`). TypeScript no pasa de la versión que admite Angular: al subir Angular, revisa ese límite.
- `.github/workflows/dependabot-merge.yaml` fusiona solas las PR de Dependabot con versiones menores o parches cuando pasan todas las comprobaciones, y luego publica. Las versiones mayores y las acciones de GitHub esperan a una persona.
- `pnpm.overrides`, en `package.json`, cambia versiones que fijan otras librerías: `monaco-editor` pide una de `dompurify` con vulnerabilidades. Quita la línea cuando Monaco pida la 3.5.0 o una posterior.
