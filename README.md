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
- Entradas del blog en inglés: crea `NNN_nombre.en.md` junto a la española y añade `"filename_en": "NNN_nombre.en.md"` a su entrada en `src/assets/blog/list-articles.json`. Sin ella, la web en inglés muestra la versión en español.
- RSS y sitemap: los genera `scripts/postbuild.mjs` al compilar. Hay un RSS del blog (`/rss.xml`, `/en/rss.xml`) y otro de las charlas (`/charlas/rss.xml`, `/en/talks/rss.xml`, desde `WORKSHOPS`). El [perfil de GitHub](https://github.com/nonodev96/nonodev96) lee los que están en inglés, así que al publicar aquí se actualiza solo.
- Artículos en lectores de RSS: el RSS del blog lleva el artículo completo, que `scripts/lectores.mjs` saca de la página ya pre-renderizada (gráficos y diagramas como imagen, fórmulas en MathML y código coloreado). Las imágenes las dibuja Chrome al compilar; si no está en una ruta habitual, indícala en `CHROME_PATH`. Sin Chrome, el RSS se genera sin esas imágenes.
- Gráficos del blog: un bloque ```` ```echarts ```` con la opción de ECharts en JSON se convierte en un gráfico. Admite además `height`, el alto en píxeles o `[alto, alto en móvil]`. El código está en `src/app/portfolio/charts`: al compilar, cada gráfico se dibuja como SVG dentro del HTML (`static-charts.ts`), y en el navegador se cambia por el interactivo cuando se acerca a la pantalla (`render-charts.ts`). Solo se incluyen los tipos de gráfico y componentes registrados en `echarts-core.ts`; si una entrada necesita otro, hay que añadirlo ahí. No importes `echarts` entero desde otra parte de la web: el bundle volvería a llevarlo completo.
- Animaciones del blog: un bloque ```` ```quantum ```` o ```` ```adversarial ```` con un JSON (`type`, `title`, `caption`…) se convierte en una animación de Three.js. El código está en `src/app/portfolio/quantum` y `src/app/portfolio/adversarial`, que comparten el lienzo (`three-kit.ts`), el bucle de pintado con un único contexto WebGL (`render-loop.ts`) y el montaje (`widgets.ts`). Three.js solo se descarga si la entrada las usa.
- Presentaciones de las charlas (`/charlas/<slug>`, `/en/talks/<slug>`): ver [Charlas con Reveal.js](#charlas-con-revealjs).

## Charlas con Reveal.js

Para añadir una presentación, crea `src/assets/talks/NNN_nombre.md` con `title` y `summary` en la cabecera y añade su `slug` y su `filename` a `src/assets/talks/list-talks.json` (`filename_en` es opcional: sin ella, la web en inglés enseña la española). La ruta, el HTML pre-renderizado, el sitemap y la imagen de vista previa salen de esa lista. Para que aparezca en la página de Charlas, pon `slides: '/charlas/<slug>'` en su entrada de `portfolio.data.ts`.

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
- El tema es `src/scss/reveal-theme.scss` (bundle `reveal.css`). Los colores son tokens `--deck-*` en dos mixins, `light` y `dark`. Sigue la clase `app-dark` de la web, y en cada presentación se puede cambiar con la tecla `T`.
- `?print-pdf` prepara la presentación para guardarla como PDF desde el diálogo de imprimir.
