import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { GAME_TASKS } from '@app/portfolio/i18n/lang';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { GAMES_UI } from './games.i18n';

/** Portada de los juegos. */
@Component({
  selector: 'nn-tool-games-home',
  imports: [RouterLink, ToolShellComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="games">
      <ul class="cards">
        @for (task of tasks; track task) {
          <li>
            <a class="card" [routerLink]="i18n.gameTaskPath(task)" [attr.data-analytics-item]="t.tasks[task].title">
              <h2>{{ t.tasks[task].title }}</h2>
              <p class="s-muted">{{ t.tasks[task].lead }}</p>
            </a>
          </li>
        }
        <li>
          <a class="card" [href]="trastea" target="_blank" rel="noopener" [attr.data-analytics-item]="t.trastea.title">
            <h2>{{ t.trastea.title }}<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></h2>
            <p class="s-muted">{{ t.trastea.lead }}</p>
          </a>
        </li>
      </ul>
    </nn-tool-shell>
  `,
  styleUrls: ['../shared/tools.scss', '../shared/tasks.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GamesHomePage {
  readonly i18n = inject(I18nService);
  readonly ui = computed(() => GAMES_UI[this.i18n.lang()]);
  readonly tasks = GAME_TASKS;
  /** Está en su propio repositorio: nonodev96/clone-hero-godot. */
  readonly trastea = 'https://nonodev96.github.io/clone-hero-godot/';
}
