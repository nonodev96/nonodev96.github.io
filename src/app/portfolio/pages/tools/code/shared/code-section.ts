import { computed, inject, type Signal } from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { CodeTask_t } from '@app/portfolio/i18n/lang';
import type { ToolSection_t } from '../../shared/tool-shell.component';
import { CODE_UI } from '../code.i18n';

/** Título, textos y ruta de una página de Code Studio, para nn-tool-shell. */
export function codeSection(task: CodeTask_t): Signal<ToolSection_t> {
  const i18n = inject(I18nService);
  return computed(() => {
    const ui = CODE_UI[i18n.lang()];
    return {
      ...ui.tasks[task],
      path: i18n.codeTaskPath(task),
      back: ui.allTasks,
      guide: `code-${task}` as const
    };
  });
}
