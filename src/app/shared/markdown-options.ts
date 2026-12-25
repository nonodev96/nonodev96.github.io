import type { AnchorService } from '@shared/anchor';
import { type MarkedOptions, MarkedRenderer } from 'ngx-markdown';

export function markedOptionsFactory(
  anchorService: AnchorService
): MarkedOptions {
  const renderer = new MarkedRenderer();

  // fix `href` for absolute link with fragments so that _copy-paste_ urls are correct
  renderer.link = function (token) {
    return MarkedRenderer.prototype.link.call(this, {
      ...token,
      href: anchorService.normalizeExternalUrl(token.href)
    });
  };

  renderer.blockquote = function ({ tokens }) {
    const text = this.parser.parse(tokens);
    return `<blockquote class="blockquote">${text}</blockquote>`;
  };

  // Una esquina vacía no es una cabecera: como <th>, el lector de pantalla
  // anunciaría una columna sin nombre.
  renderer.tablecell = function (token) {
    return MarkedRenderer.prototype.tablecell.call(this, {
      ...token,
      header: token.header && token.text.trim() !== ''
    });
  };

  // Las casillas de las listas de tareas no tienen etiqueta: les damos nombre
  // accesible para que el lector de pantalla no anuncie una casilla vacía.
  renderer.checkbox = ({ checked }) => {
    const label = checked ? 'Tarea completada' : 'Tarea pendiente';
    return `<input type="checkbox" disabled${
      checked ? ' checked' : ''
    } aria-label="${label}"> `;
  };

  // ```yaml docker-compose.yml: lo que va tras el lenguaje es el nombre del
  // fichero, y se muestra como cabecera del bloque de código.
  renderer.code = (token) => {
    const [lang = '', ...rest] = (token.lang ?? '').trim().split(/\s+/);
    const html = MarkedRenderer.prototype.code.call(renderer, {
      ...token,
      lang
    });
    const title = rest.join(' ');
    if (!title) return html;
    return `<figure class="code-block"><figcaption class="code-block__title"><span>${escapeHtml(
      title
    )}</span><span class="code-block__lang">${escapeHtml(lang)}</span></figcaption>${html}</figure>`;
  };

  return {
    renderer
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
