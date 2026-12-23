import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { PDF_TASKS } from '@app/portfolio/i18n/lang';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { PdfEditorStore } from './pdf-editor.store';
import { PDF_UI } from './pdf.i18n';
import { PDF_GROUPS, PDF_TASK_SETUP, type PdfGroup_t } from './tasks';

/** Portada del editor de PDF: qué quieres hacer, filtrable por grupos. */
@Component({
  selector: 'nn-tool-pdf-home',
  imports: [RouterLink, ToolShellComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="pdf">
      @if (store.pages().length) {
        <div class="open">
          <div>
            <p><strong>{{ t.openDocument }}:</strong> {{ store.name() || t.document }} ({{ t.pages.toLowerCase() }}: {{ store.pages().length }})</p>
            <p class="note">{{ t.openHelp }}</p>
          </div>
          <button type="button" class="option" (click)="store.clear()">{{ t.clear }}</button>
        </div>
      }
      <div class="options" role="group" [attr.aria-label]="t.filter">
        @for (group of groups; track group) {
          <button type="button" class="option" [class.is-active]="filter() === group" [attr.aria-pressed]="filter() === group" (click)="filter.set(group)">{{ t.groups[group] }}</button>
        }
      </div>
      <ul class="cards">
        @for (task of tasks(); track task) {
          <li>
            <a class="card" [routerLink]="i18n.pdfTaskPath(task)" [attr.data-analytics-item]="t.tasks[task].title">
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
export class PdfHomePage {
  readonly i18n = inject(I18nService);
  readonly store = inject(PdfEditorStore);
  readonly ui = computed(() => PDF_UI[this.i18n.lang()]);
  readonly groups = ['all', ...PDF_GROUPS] as const;
  readonly filter = signal<'all' | PdfGroup_t>('all');
  readonly tasks = computed(() =>
    PDF_TASKS.filter(
      (task) =>
        this.filter() === 'all' || PDF_TASK_SETUP[task].group === this.filter()
    )
  );
}
