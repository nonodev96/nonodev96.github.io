import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { CODE_TASKS } from '@app/portfolio/i18n/lang';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { CODE_UI } from './code.i18n';

/** Portada de Code Studio: sus herramientas. */
@Component({
  selector: 'nn-tool-code-home',
  imports: [RouterLink, ToolShellComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="code">
      <ul class="cards">
        @for (task of tasks; track task) {
          <li>
            <a class="card" [routerLink]="i18n.codeTaskPath(task)" [attr.data-analytics-item]="t.tasks[task].title">
              <h2>{{ t.tasks[task].title }}</h2>
              <p class="s-muted">{{ t.tasks[task].lead }}</p>
            </a>
          </li>
        }
      </ul>
    </nn-tool-shell>
  `,
  styleUrls: ['../shared/tools.scss', '../shared/tasks.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CodeHomePage {
  readonly i18n = inject(I18nService);
  readonly ui = computed(() => CODE_UI[this.i18n.lang()]);
  readonly tasks = CODE_TASKS;
}
