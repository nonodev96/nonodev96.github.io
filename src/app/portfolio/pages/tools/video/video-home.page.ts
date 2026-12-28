import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { VIDEO_TASKS } from '@app/portfolio/i18n/lang';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { VIDEO_UI } from './video.i18n';
import { VideoEditorStore } from './video-editor.store';

/** Portada del editor de vídeo: qué quieres hacer. */
@Component({
  selector: 'nn-tool-video-home',
  imports: [RouterLink, ToolShellComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="video">
      @if (store.item(); as item) {
        <div class="open">
          <div>
            <p><strong>{{ t.openVideo }}:</strong> {{ item.name }}</p>
            <p class="note">{{ t.openHelp }}</p>
          </div>
          <div class="options">
            @if (store.edited()) {
              <button type="button" class="option" (click)="store.restore()">{{ t.restore }}</button>
            }
            <button type="button" class="option" (click)="store.clear()">{{ t.close }}</button>
          </div>
        </div>
      }
      <ul class="cards">
        @for (task of tasks; track task) {
          <li>
            <a class="card" [routerLink]="i18n.videoTaskPath(task)" [attr.data-analytics-item]="t.tasks[task].title">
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
export class VideoHomePage {
  readonly i18n = inject(I18nService);
  readonly store = inject(VideoEditorStore);
  readonly ui = computed(() => VIDEO_UI[this.i18n.lang()]);
  readonly tasks = VIDEO_TASKS;
}
