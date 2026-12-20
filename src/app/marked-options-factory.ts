import { type MarkedOptions, MarkedRenderer } from 'ngx-markdown';
import type { AnchorService } from '@shared/anchor';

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

  // renderer.table = (header, body)=>{
  //
  // }

  return {
    renderer
  };
}
