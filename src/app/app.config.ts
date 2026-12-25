import {
  type ApplicationConfig,
  provideZoneChangeDetection,
  SecurityContext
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
import { HttpClient, provideHttpClient, withFetch } from '@angular/common/http';

import {
  CLIPBOARD_OPTIONS,
  MARKED_EXTENSIONS,
  MARKED_OPTIONS,
  provideMarkdown,
  SANITIZE
} from 'ngx-markdown';
import { gfmHeadingId } from 'marked-gfm-heading-id';

import { markedOptionsFactory } from '@app/marked-options-factory';
import { AnchorService } from '@shared/anchor/anchor.service';
import { ClipboardButtonComponent } from '@shared/clipboard-button/clipboard-button.component';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection(),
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
    provideHttpClient(withFetch()),
    provideMarkdown({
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
    })
  ]
};
