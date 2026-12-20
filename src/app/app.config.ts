import {
  type ApplicationConfig,
  importProvidersFrom,
  provideZoneChangeDetection,
  SecurityContext
} from '@angular/core';
import {
  provideClientHydration,
  withEventReplay
} from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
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
import { provideOptimus } from '@openng/optimus-ui/config';
import { DARK_MODE_CLASS, DEFAULT_PRESET } from '@app/services/config/theme';
import { TranslateLoader, TranslateModule } from '@ngx-translate/core';
import { TranslateHttpLoader } from '@ngx-translate/http-loader';

export function createTranslateLoader(http: HttpClient): TranslateHttpLoader {
  return new TranslateHttpLoader(http, './assets/i18n/', '.json');
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection(),
    provideClientHydration(withEventReplay()),
    importProvidersFrom(
      TranslateModule.forRoot({
        defaultLanguage: 'en-GB',
        loader: {
          provide: TranslateLoader,
          useFactory: createTranslateLoader,
          deps: [HttpClient]
        }
      })
    ),
    provideAnimations(),
    provideOptimus({
      theme: {
        preset: DEFAULT_PRESET,
        options: { darkModeSelector: `.${DARK_MODE_CLASS}` }
      }
    }),
    provideRouter(
      routes,
      withInMemoryScrolling({
        anchorScrolling: 'enabled',
        scrollPositionRestoration: 'enabled'
      })
    ),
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
