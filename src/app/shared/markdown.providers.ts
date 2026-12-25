import { HttpClient } from '@angular/common/http';
import { type Provider, SecurityContext } from '@angular/core';
import { gfmHeadingId } from 'marked-gfm-heading-id';
import {
  CLIPBOARD_OPTIONS,
  MARKED_EXTENSIONS,
  MARKED_OPTIONS,
  SANITIZE,
  provideMarkdown
} from 'ngx-markdown';

import { AnchorService } from '@shared/anchor/anchor.service';
import { ClipboardButtonComponent } from '@shared/clipboard-button/clipboard-button.component';
import { markedOptionsFactory } from './markdown-options';

/**
 * ngx-markdown con las opciones de la web. Lo pone cada página que pinta
 * Markdown y no app.config.ts: así marked no va en el bundle inicial.
 */
export const MARKDOWN_PROVIDERS: Provider[] = provideMarkdown({
  loader: HttpClient,
  markedOptions: {
    provide: MARKED_OPTIONS,
    useFactory: markedOptionsFactory,
    deps: [AnchorService]
  },
  markedExtensions: [
    { provide: MARKED_EXTENSIONS, useFactory: gfmHeadingId, multi: true }
  ],
  clipboardOptions: {
    provide: CLIPBOARD_OPTIONS,
    useValue: { buttonComponent: ClipboardButtonComponent }
  },
  sanitize: { provide: SANITIZE, useValue: SecurityContext.NONE }
});
