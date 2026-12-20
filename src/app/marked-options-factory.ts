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

  // Las casillas de las listas de tareas no tienen etiqueta: les damos nombre
  // accesible para que el lector de pantalla no anuncie una casilla vacía.
  renderer.checkbox = ({ checked }) => {
    const label = checked ? 'Tarea completada' : 'Tarea pendiente';
    return `<input type="checkbox" disabled${
      checked ? ' checked' : ''
    } aria-label="${label}"> `;
  };

  // renderer.table = (header, body)=>{
  //
  // }

  return {
    renderer
  };
}
