import { DOCUMENT, Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';

import { hasWebMcp } from './page-tool';

/**
 * Token de la prueba de WebMCP en Chrome para https://nonodev96.github.io. Es
 * público y caduca el 25 de mayo de 2027.
 */
const ORIGIN_TRIAL_TOKEN =
  'A7YMDyLxn/ri1RDho4gSCaGa//eEa68rDo93wgI1QWg2aZO2zFf2TYGBGdGM45Jx8s8WCnD0GkHjxoeXaHW9ogYAAABneyJvcmlnaW4iOiJodHRwczovL25vbm9kZXY5Ni5naXRodWIuaW86NDQzIiwiZmVhdHVyZSI6IldlYk1DUCIsImV4cGlyeSI6MTgxMTIwMzIwMCwiaXNUaGlyZFBhcnR5Ijp0cnVlfQ==';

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
    if (!hasWebMcp(this.document)) this.joinOriginTrial();
    if (!hasWebMcp(this.document)) return;
    import('./site-tools')
      .then(({ registerSiteTools }) =>
        registerSiteTools(this.document, this.router)
      )
      .catch((error) => console.error('[webmcp]', error));
  }

  /**
   * Activa WebMCP en los Chrome que lo tienen en pruebas. El token es «de
   * terceros»: Chrome solo lo acepta si lo añade un script con URL, no si está
   * escrito en el HTML.
   */
  private joinOriginTrial(): void {
    // Chrome no registra los formularios que ya estaban en el HTML, así que se
    // les quita el nombre antes de activar WebMCP y se les pone después.
    const forms = [...this.document.querySelectorAll('form[toolname]')].map(
      (form) => ({ form, name: form.getAttribute('toolname') ?? '' })
    );
    for (const { form } of forms) form.removeAttribute('toolname');

    const meta = this.document.createElement('meta');
    meta.httpEquiv = 'origin-trial';
    meta.content = ORIGIN_TRIAL_TOKEN;
    this.document.head.append(meta);

    for (const { form, name } of forms) form.setAttribute('toolname', name);
  }
}
