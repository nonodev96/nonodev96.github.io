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
- Gráficos del blog: un bloque ```` ```echarts ```` con la opción de ECharts en JSON se convierte en un gráfico. Admite además `height`, el alto en píxeles o `[alto, alto en móvil]`. El código está en `src/app/portfolio/charts`: al compilar, cada gráfico se dibuja como SVG dentro del HTML (`static-charts.ts`), y en el navegador se cambia por el interactivo cuando se acerca a la pantalla (`render-charts.ts`). Solo se incluyen los tipos de gráfico y componentes registrados en `echarts-core.ts`; si una entrada necesita otro, hay que añadirlo ahí. No importes `echarts` entero desde otra parte de la web: el bundle volvería a llevarlo completo.
- Animaciones del blog: un bloque ```` ```quantum ```` o ```` ```adversarial ```` con un JSON (`type`, `title`, `caption`…) se convierte en una animación de Three.js. El código está en `src/app/portfolio/quantum` y `src/app/portfolio/adversarial`, que comparten el lienzo (`three-kit.ts`), el bucle de pintado con un único contexto WebGL (`render-loop.ts`) y el montaje (`widgets.ts`). Three.js solo se descarga si la entrada las usa.
