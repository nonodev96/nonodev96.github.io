import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { IMAGE_TASKS } from '@app/portfolio/i18n/lang';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { ImageEditorStore } from './image-editor.store';
import { IMAGE_UI } from './image.i18n';

/** Portada del editor de imágenes: qué quieres hacer. */
@Component({
  selector: 'nn-tool-image-home',
  imports: [RouterLink, ToolShellComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="image">
      @if (store.items().length; as count) {
        <div class="open">
          <div>
            <p><strong>{{ t.openImages }}:</strong> {{ count === 1 ? store.items()[0].name : count }}</p>
            <p class="note">{{ t.openHelp }}</p>
          </div>
          <div class="options">
            @if (store.edited()) {
              <button type="button" class="option" (click)="store.restore()">{{ t.restore }}</button>
            }
            <button type="button" class="option" (click)="store.clear()">{{ t.clear }}</button>
          </div>
        </div>
      }
      <ul class="cards">
        @for (task of tasks; track task) {
          <li>
            <a class="card" [routerLink]="i18n.imageTaskPath(task)" [attr.data-analytics-item]="t.tasks[task].title">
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
export class ImageHomePage {
  readonly i18n = inject(I18nService);
  readonly store = inject(ImageEditorStore);
  readonly ui = computed(() => IMAGE_UI[this.i18n.lang()]);
  readonly tasks = IMAGE_TASKS;
}
