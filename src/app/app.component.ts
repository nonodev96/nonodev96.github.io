import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  inject
} from '@angular/core';

import { RouterOutlet } from '@angular/router';
import { CLIPBOARD_OPTIONS } from 'ngx-markdown';
import { ButtonModule } from '@openng/optimus-ui/button';
import { TranslateModule, TranslateService } from '@ngx-translate/core';
import { TimelineModule } from '@openng/optimus-ui/timeline';
import { CardModule } from '@openng/optimus-ui/card';
import { MessageService } from '@openng/optimus-ui/api';
import { ToastModule } from '@openng/optimus-ui/toast';
import { ConfigComponent } from '@app/components/config/config.component';
import { CookieConsentComponent } from '@app/components/cookie-consent/cookie-consent.component';
import { AnalyticsService } from '@app/services/analytics/analytics.service';

@Component({
  selector: 'nn-root',
  imports: [
    TranslateModule,
    RouterOutlet,
    ButtonModule,
    TimelineModule,
    CardModule,
    ToastModule,
    ConfigComponent,
    CookieConsentComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  providers: [
    MessageService,
    {
      provide: CLIPBOARD_OPTIONS,
      useValue: {}
    }
  ]
})
export class AppComponent {
  private translate = inject(TranslateService);
  title = 'nonodev96.github.io';

  constructor() {
    this.translate.setDefaultLang('en-GB');
    this.translate.use('en-GB');
    // Solo en el navegador: el pre-renderizado no mide nada.
    const analytics = inject(AnalyticsService);
    afterNextRender(() => analytics.start());
  }
}
