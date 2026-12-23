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
  styleUrl: '../shared/tools.scss',
  styles: `
    .open { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: 2rem; padding: 1rem; border: 1px solid #000; background: #f5f1e8; overflow-wrap: anywhere; }
    .note { margin: 0; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); gap: 2rem; margin: 2rem 0 0; padding: 0; list-style: none; }
    .card { display: block; height: 100%; padding: 1.25rem 0 1rem; border-top: 2px solid #000; text-decoration: none; transition: border-color 200ms ease; }
    .card:hover { border-top-color: #b38b6d; }
    .card:hover h2 { text-decoration: underline; text-underline-offset: 4px; }
    .card h2 { margin-bottom: 0.5rem; font-size: 1.25rem; font-weight: 700; line-height: 1.3; hyphens: manual; letter-spacing: 0; }
  `,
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
