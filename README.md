# nonodev96.github.io

---

Code style: **angular-eslint**

```bash
pnpm lint-fix
```

## Idiomas

La web está en español en la raíz (`/proyectos`) y en inglés bajo `/en` (`/en/projects`).

- Contenido del portfolio: `src/app/portfolio/portfolio.data.ts` (español) y `portfolio.data.en.ts` (inglés). Si añades algo a uno, añádelo al otro: la compilación falla si falta.
- Textos de la interfaz: `src/app/portfolio/i18n/ui.ts`.
- Rutas de cada idioma: `src/app/portfolio/i18n/lang.ts`.
- Herramientas (`/herramientas`, `/en/tools`): una carpeta por herramienta en `src/app/portfolio/pages/tools`, con sus textos en `tools.i18n.ts`. Para añadir otra: su clave y sus rutas en `lang.ts`, la ruta en `app.routes.ts` y su imagen de vista previa en `scripts/postbuild.mjs`.
- El codificador (`tools/encoder`) toma sus algoritmos de `ALGORITHMS` y `GROUPS`, en `encoder.ts`. Para añadir otro: su función ahí, su grupo y su nombre en `tools.i18n.ts`.
- El editor de PDF usa `pdf-lib` para modificar y `pdfjs-dist` para pintar. `angular.json` copia a `/assets/pdfjs` el worker, las fuentes y los decodificadores de `pdfjs-dist`; solo se descargan al abrir un archivo. Cada tarea (unir, firmar, censurar…) tiene su página: su clave y sus rutas están en `lang.ts`, lo que enseña en `pdf/tasks.ts` y sus textos en `pdf/pdf.i18n.ts`. Todas comparten el documento abierto (`pdf-editor.store.ts`).
- El editor de imágenes sigue el mismo esquema en `tools/image`: rutas en `lang.ts`, textos en `image.i18n.ts` y lo que hace cada tarea en `effects.ts`. Los ajustes van en fracciones de la imagen, para que valgan igual en la vista previa y en el original. Quitar el fondo usa TensorFlow.js en un trabajador web (`background.worker.ts`) con el modelo de `src/assets/models`, convertido con `scripts/onnx-a-tfjs.py`; se descarga al pulsar el botón. Lo que el navegador no abre o no guarda (HEIC, AVIF, PNG con menos colores y WebP en Safari) va en `codecs.worker.ts`, y cada librería se descarga solo al usarla.
- El editor de vídeo (`tools/video`) también va por tareas: rutas en `lang.ts`, textos en `video.i18n.ts` y el trabajo en `media.ts`, que usa [Mediabunny](https://mediabunny.dev) sobre los códecs del propio navegador (WebCodecs). Se descarga al abrir un vídeo. Lo que se puede copiar no se recodifica: el corte rápido, quitar el audio y sacarlo en su formato original. El GIF se monta en `gif.worker.ts`, y el codificador de MP3 (LAME) solo se descarga si se elige ese formato. Al convertir, la imagen y el sonido se copian si son de los códecs habituales del formato nuevo (`COMMON_CODECS`); si el navegador no codifica AAC, como Firefox, se descarga un codificador. `compress.ts` calcula las medidas y los bits por segundo para comprimir. Lo que el navegador no sabe leer, como HEVC o AVI, se hace en `ffmpeg.ts` con [ffmpeg.wasm](https://github.com/ffmpegwasm/ffmpeg.wasm), que son 12 MB y se descargan solo si se pide con el botón. Es GPL, así que va aparte en `/assets/ffmpeg`, con su licencia, y no se guarda para usarlo sin conexión hasta que se usa.
- Code Studio (`tools/code`) es un grupo de herramientas para programar: rutas en `lang.ts` (`CODE_TASKS`), textos en `code.i18n.ts` y una carpeta por herramienta, con su lógica aparte de la página. `json/json.ts` es un lector propio, porque `JSON.parse` redondea los números largos y reordena claves; `yaml` solo se descarga al convertir. Los gráficos de CSV usan el ECharts del blog (`charts/echarts-core.ts`). Las expresiones regulares se prueban en un trabajador (`regex.worker.ts`) que se para a los dos segundos. El editor (`shared/code-editor.component.ts`) es un campo de texto que en ordenadores se cambia por [Monaco](https://github.com/microsoft/monaco-editor), que no funciona en móviles. `shared/monaco.ts` importa solo las funciones y los lenguajes que se usan: no importes `monaco-editor` entero. Las capturas de código se dibujan en un lienzo con los tokens de Prism: para añadir un lenguaje, ponlo en `LANGUAGES`, en `image/tokens.ts`, en `EXTRA` si no está en el bundle `prism.js` y en `monaco.ts` para el editor.
- Compartir archivos (`tools/share`) conecta dos navegadores por WebRTC. Hay dos formas, con lo común en `link.ts`: `qr-link.ts`, la de por defecto, no usa ningún servidor, porque cada dispositivo escanea el código del otro (`signal.ts` resume la conexión para que quepa en un QR fácil de leer), y `peer-link.ts` usa el servidor público de [PeerJS](https://peerjs.com), que solo se descarga y se contacta al elegirlo. Una vez conectados, los archivos van por `transfer.ts`. Los enlaces llevan los datos tras la `#`, y `src/index.html` los aparta antes de cargar Google Tag Manager.
- Entradas del blog en inglés: crea `NNN_nombre.en.md` junto a la española y añade `"filename_en": "NNN_nombre.en.md"` a su entrada en `src/assets/blog/list-articles.json`. Sin ella, la web en inglés muestra la versión en español, con la canónica en la española y fuera del sitemap.
- Cabecera de una entrada: `summary` es el resumen que se ve en el listado y `description` el de los buscadores, de 120 a 160 caracteres. Si rehaces una entrada ya publicada, pon la fecha en `updated: "AAAA-MM-DD"`: sale junto a la de publicación, en los datos estructurados y en el sitemap. Las imágenes van como `<img>` con `width` y `height`, para que la página no salte al cargarlas.
- RSS y sitemap: los genera `scripts/postbuild.mjs` al compilar. Hay un RSS del blog (`/rss.xml`, `/en/rss.xml`) y otro de las charlas (`/charlas/rss.xml`, `/en/talks/rss.xml`, desde `WORKSHOPS`). El [perfil de GitHub](https://github.com/nonodev96/nonodev96) lee los que están en inglés, así que al publicar aquí se actualiza solo.
- Artículos en lectores de RSS: el RSS del blog lleva el artículo completo, que `scripts/lectores.mjs` saca de la página ya pre-renderizada (gráficos y diagramas como imagen, fórmulas en MathML y código coloreado). Las imágenes las dibuja Chrome al compilar; si no está en una ruta habitual, indícala en `CHROME_PATH`. Sin Chrome, el RSS se genera sin esas imágenes.
- Gráficos del blog: un bloque ```` ```echarts ```` con la opción de ECharts en JSON se convierte en un gráfico. Admite además `height`, el alto en píxeles o `[alto, alto en móvil]`. El código está en `src/app/portfolio/charts`: al compilar, cada gráfico se dibuja como SVG dentro del HTML (`static-charts.ts`), y en el navegador se cambia por el interactivo cuando se acerca a la pantalla (`render-charts.ts`). Solo se incluyen los tipos de gráfico y componentes registrados en `echarts-core.ts`; si una entrada necesita otro, hay que añadirlo ahí. No importes `echarts` entero desde otra parte de la web: el bundle volvería a llevarlo completo.
- Animaciones del blog: un bloque ```` ```quantum ```` o ```` ```adversarial ```` con un JSON (`type`, `title`, `caption`…) se convierte en una animación de Three.js. El código está en `src/app/portfolio/quantum` y `src/app/portfolio/adversarial`, que comparten el lienzo (`three-kit.ts`), el bucle de pintado con un único contexto WebGL (`render-loop.ts`) y el montaje (`widgets.ts`). Three.js solo se descarga si la entrada las usa.
- Presentaciones de las charlas (`/charlas/<slug>`, `/en/talks/<slug>`): ver [Charlas con Reveal.js](#charlas-con-revealjs).

## SEO

- `SeoService` (`src/app/services/seo`) pone en cada página el título, la descripción, la canónica, `hreflang`, Open Graph y los datos estructurados. Cada página lo llama con sus textos; `parents` son las páginas de las que cuelga, para las migas de pan.
- Las direcciones llevan barra final (`TrailingSlashPathLocationStrategy`), como las sirve GitHub Pages. Los enlaces con `routerLink` la ponen solos; en un `href` escrito a mano hay que ponerla.
- Si cambias la dirección de una página, deja la antigua como `redirectTo` en `app.routes.ts` y añádela a las redirecciones de `app.routes.server.ts`: se publica una página que lleva a la nueva.
- Los iconos de los editores están en `src/scss/icons.scss`, solo los que se usan.
- Al publicar, `scripts/indexnow.mjs` avisa a Bing y a los demás buscadores de [IndexNow](https://www.indexnow.org) de las páginas nuevas, cambiadas o quitadas. Las saca de comparar el sitemap nuevo con el publicado, así que una entrada rehecha necesita su `updated`.

Tres comprobaciones, que también pasan en cada pull request:

```bash
pnpm build
pnpm seo         # metadatos, sitemap, enlaces internos y datos estructurados
pnpm e2e         # usa las herramientas, el buscador y la web sin conexión en Chromium
pnpm lighthouse  # velocidad, accesibilidad y SEO de una página de cada tipo
```

Las pruebas de `pnpm e2e` están en `e2e` y miran lo que sale: abren el PDF, leen el QR o miden la imagen descargada. La primera vez hay que instalar el navegador con `pnpm exec playwright install chromium`.

Si falla `pnpm seo` o `pnpm e2e`, no se publica. Lighthouse avisa en la pull request, pero no frena la publicación, porque su nota de velocidad cambia de una prueba a otra.


## Tema, buscador, sin conexión y comentarios

- **Tema oscuro**: sigue el del sistema hasta que se elige otro con el botón del menú (`src/app/services/theme`). La elección se guarda en el navegador y la aplica `src/index.html` antes de pintar. Los colores son las variables `--swiss-*` de `src/scss/swiss.scss`, con un valor para cada tema: en los estilos hay que usar las variables, no colores escritos a mano. Los gráficos, los diagramas y las animaciones se quedan sobre fondo claro.
- **Buscador** (`/buscar`, `/en/search`): busca en el texto completo de la web. `scripts/search-index.mjs` saca el índice de cada idioma de las páginas ya compiladas, y solo se descarga al abrir el buscador.
- **Sin conexión**: `/sw.js` se registra al abrir una herramienta y guarda lo que se va usando. Si se instala la web como aplicación, descarga todas las herramientas (unos 11 MB). La plantilla es `scripts/sw.js`, y `scripts/offline.mjs` pone la lista de archivos al compilar. Solo atiende las direcciones de esta web, porque en el mismo dominio hay otros proyectos.
- **Comentarios**: usan [giscus](https://giscus.app), que los guarda en las Discussions del repositorio. El repositorio y la categoría están en `COMMENTS`, en `src/app/portfolio/pages/blog-post/comments.component.ts`. Los dos idiomas de un artículo comparten los comentarios. No se carga nada de giscus hasta que el lector pulsa el botón.
- **Dependencias**: Dependabot abre los lunes las PR de actualización, agrupadas (`.github/dependabot.yml`).

## Seguridad

GitHub Pages no deja configurar cabeceras HTTP, así que la política de seguridad de contenido (CSP) va en un `<meta>` de cada página. La pone `scripts/csp.mjs` al final de `pnpm build`; con `pnpm start` no hay CSP.

- **Scripts**: solo se ejecutan los que están en el HTML, por su hash, y los que cargan ellos. Un `onclick="…"` escrito en el HTML no funciona, y la compilación falla si encuentra uno.
- **Trusted Types**: un texto que se inserta como HTML pasa antes por las reglas del primer script de `src/index.html`, que quitan lo que ejecuta código. Un script externo solo se carga si es de esta web o de Google. Para usar otro servicio, añade ahí su dominio.
- **`/.well-known/security.txt`**: dice cómo avisar de un fallo. Caduca a los once meses de la última publicación.
- **Lo que falta**: HSTS con `includeSubDomains`, COOP y la protección contra clickjacking (`frame-ancestors`) solo funcionan como cabeceras HTTP, y con GitHub Pages no se pueden poner.

## Agentes de IA

- `scripts/agents.mjs` genera `/llms.txt`, el índice de la web, a partir del título y la descripción de cada página, y en `/.well-known/` una guía para agentes, la lista de guías y el manifiesto que las anuncia (`ai-catalog.json`, repetido como `ard.json` para Lighthouse).
- Cada artículo tiene una copia en Markdown junto a su página (`/blog/<slug>/index.md`), enlazada desde su cabecera y desde `llms.txt`.
- `robots.txt` deja que buscadores y asistentes de IA usen la web para responder, pero no para entrenar modelos (`Content-Signal`, en `scripts/postbuild.mjs`).
- `src/app/services/webmcp` da herramientas de [WebMCP](https://webmachinelearning.github.io/webmcp/) a los agentes que navegan por la web: `search_site`, `open_page` y las de `tool-list.ts` (contraste, contraseñas, QR, codificador y Pomodoro). Están todas disponibles desde cualquier página: al usar una de `tool-list.ts` se abre su página, que hace el trabajo con `pageTool()`. Funciona con las dos versiones de la API, `window.toolManager` y la anterior, `document.modelContext`.
- Chrome aún tiene WebMCP en pruebas: lo activa el token de `<meta http-equiv="origin-trial">` en `src/index.html`, que caduca el 25 de mayo de 2027 y solo vale para `https://nonodev96.github.io`. Se renueva en la [página de la prueba](https://developer.chrome.com/origintrials/#/register_trial/4163014905550602241). En local hay que activar `chrome://flags/#enable-webmcp-testing`.
- Un `<form>` nuevo lleva `toolname` y `tooldescription`, y al enviarse llama a `answerAgent()` para responder al agente.

## Charlas con Reveal.js

Para añadir una presentación, crea `src/assets/talks/NNN_nombre.md` con `title` y `summary` en la cabecera y añade su `slug` y su `filename` a `src/assets/talks/list-talks.json` (`filename_en` es opcional: sin ella, la web en inglés enseña la española). La ruta, el HTML pre-renderizado, el sitemap y la imagen de vista previa salen de esa lista. Para que aparezca en la página de Charlas, pon `slides: '/charlas/<slug>/'` en su entrada de `portfolio.data.ts`.

En el Markdown, `---` separa diapositivas y `--` las apila en vertical. Además:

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

- El código está en `src/app/portfolio/slides`: `deck.ts` monta Reveal.js, `code-steps.ts` colorea el código con Prism y `slides.component.ts` es el componente. Para usarlo en otra página: `<nn-slides [markdown]="md" embedded />`. Reveal.js solo se descarga al abrir una presentación.
- El tema es `src/scss/reveal-theme.scss` (bundle `reveal.css`). Los colores son tokens `--deck-*` en dos mixins, `light` y `dark`. En cada presentación se cambia de uno a otro con la tecla `T`.
- `?print-pdf` prepara la presentación para guardarla como PDF desde el diálogo de imprimir.
