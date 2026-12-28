import {
  LocationStrategy,
  TrailingSlashPathLocationStrategy
} from '@angular/common';
import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  type ApplicationConfig,
  provideZonelessChangeDetection
} from '@angular/core';
import {
  provideClientHydration,
  withEventReplay
} from '@angular/platform-browser';
import {
  provideRouter,
  withInMemoryScrolling,
  withPreloading
} from '@angular/router';
import { routes } from './app.routes';
import { LinkPreloading } from './services/preload/link-preloading';

export const appConfig: ApplicationConfig = {
  providers: [
    // Todos los componentes son OnPush con signals: no hace falta zone.js.
    provideZonelessChangeDetection(),
    provideClientHydration(withEventReplay()),
    provideRouter(
      routes,
      withInMemoryScrolling({
        anchorScrolling: 'enabled',
        scrollPositionRestoration: 'enabled'
      }),
      withPreloading(LinkPreloading)
    ),
    // GitHub Pages sirve cada página como carpeta: sin la barra final, cada
    // enlace interno pasaría por una redirección 301.
    { provide: LocationStrategy, useClass: TrailingSlashPathLocationStrategy },
    provideHttpClient(withFetch())
  ]
};
