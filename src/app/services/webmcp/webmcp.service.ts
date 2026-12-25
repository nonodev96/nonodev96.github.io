import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

import type { ModelContext_t } from './site-tools';

/**
 * Herramientas de la web para agentes de IA que navegan por ella (WebMCP). El
 * código solo se descarga en los navegadores que tienen la API.
 */
@Injectable({ providedIn: 'root' })
export class WebMcpService {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);

  /** Lo llama AppComponent una vez, en el navegador. */
  start(): void {
    const { modelContext } = this.document as Document & {
      modelContext?: ModelContext_t;
    };
    if (!modelContext) return;
    import('./site-tools')
      .then(({ registerSiteTools }) =>
        registerSiteTools(modelContext, this.router)
      )
      .catch((error) => console.error('[webmcp]', error));
  }
}
