import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  inject
} from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { CookieConsentComponent } from '@app/components/cookie-consent/cookie-consent.component';
import { AnalyticsService } from '@app/services/analytics/analytics.service';

@Component({
  selector: 'nn-root',
  imports: [RouterOutlet, CookieConsentComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './app.component.html'
})
export class AppComponent {
  constructor() {
    // Solo en el navegador: el pre-renderizado no mide nada.
    const analytics = inject(AnalyticsService);
    afterNextRender(() => analytics.start());
  }
}
