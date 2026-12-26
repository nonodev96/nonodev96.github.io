import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

import { hasWebMcp } from './register-tool';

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
    if (!hasWebMcp(this.document)) return;
    import('./site-tools')
      .then(({ registerSiteTools }) =>
        registerSiteTools(this.document, this.router)
      )
      .catch((error) => console.error('[webmcp]', error));
  }
}
