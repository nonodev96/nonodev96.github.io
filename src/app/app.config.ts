import {
  type ApplicationConfig,
  provideZonelessChangeDetection
} from '@angular/core';
import {
  provideClientHydration,
  withEventReplay
} from '@angular/platform-browser';
import {
  LocationStrategy,
  TrailingSlashPathLocationStrategy
} from '@angular/common';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideHttpClient, withFetch } from '@angular/common/http';

import { routes } from './app.routes';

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
      })
    ),
    // GitHub Pages sirve cada página como carpeta: sin la barra final, cada
    // enlace interno pasaría por una redirección 301.
    { provide: LocationStrategy, useClass: TrailingSlashPathLocationStrategy },
    provideHttpClient(withFetch())
  ]
};
