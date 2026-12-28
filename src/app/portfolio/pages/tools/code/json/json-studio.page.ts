import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { ToolShellComponent } from '../../shared/tool-shell.component';
import { CODE_UI } from '../code.i18n';
import { writeCsv } from '../csv/csv';
import type { Mark_t } from '../shared/code-editor.component';
import { codeSection } from '../shared/code-section';
import { TextResultComponent } from '../shared/text-result.component';
import { TextSourceComponent } from '../shared/text-source.component';
import { toRows, toTypeScript, toYaml } from './convert';
import {
  diffJson,
  formatJson,
  type JsonChange_t,
  JsonError,
  type JsonNode_t,
  jsonStats,
  parseJson,
  queryJson
} from './json';
import { JsonTreeComponent } from './json-tree.component';

type View_t = 'format' | 'tree' | 'compare' | 'convert';
type Indent_t = 'two' | 'four' | 'tab' | 'none';
type Target_t = 'yaml' | 'csv' | 'typescript';

const INDENTS: Record<Indent_t, string> = {
  two: '  ',
  four: '    ',
  tab: '\t',
  none: ''
};

interface Parsed_t {
  root: JsonNode_t | null;
  error: JsonError | null;
}

function parse(text: string): Parsed_t {
  // Vacío no es un error: aún no se ha escrito nada.
  if (!text.trim()) return { root: null, error: null };
  try {
    return { root: parseJson(text), error: null };
  } catch (error) {
    if (error instanceof JsonError) return { root: null, error };
    throw error;
  }
}

@Component({
  selector: 'nn-tool-json',
  imports: [
    ToolShellComponent,
    TextSourceComponent,
    TextResultComponent,
    JsonTreeComponent
  ],
  templateUrl: './json-studio.page.html',
  styleUrls: ['../../shared/tools.scss', '../shared/code.scss'],
  styles: `
    .settings { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 2rem; }
    .settings .label { margin: 0; }
    .found { margin: 1rem 0 2rem; }
    .tree { margin-top: 1.5rem; }
    .changes { max-height: 36rem; margin: 1rem 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class JsonStudioPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].json);
  readonly section = codeSection('json');

  readonly views: View_t[] = ['format', 'tree', 'compare', 'convert'];
  readonly indents: Indent_t[] = ['two', 'four', 'tab', 'none'];
  readonly targets: Target_t[] = ['yaml', 'csv', 'typescript'];
  readonly extensions: Record<Target_t, string> = {
    yaml: 'yaml',
    csv: 'csv',
    typescript: 'ts'
  };

  readonly view = signal<View_t>('format');
  readonly text = signal(this.ui().sample);
  readonly otherText = signal(this.ui().sampleOther);
  readonly indent = signal<Indent_t>('two');
  readonly sort = signal(false);
  readonly query = signal('');
  readonly target = signal<Target_t>('yaml');

  readonly parsed = computed(() => parse(this.text()));
  readonly other = computed(() => parse(this.otherText()));

  private readonly stats = computed(() => {
    const { root } = this.parsed();
    return root && jsonStats(root);
  });
  readonly summary = computed(() => {
    const stats = this.stats();
    return stats ? this.ui().valid(stats.keys, stats.values, stats.depth) : '';
  });
  readonly duplicates = computed(() => {
    const paths = this.stats()?.duplicates ?? [];
    return paths.slice(0, 5).join(', ') + (paths.length > 5 ? '…' : '');
  });

  readonly formatted = computed(() => {
    const { root } = this.parsed();
    return root ? formatJson(root, INDENTS[this.indent()], this.sort()) : '';
  });

  /** null si la ruta está mal escrita; undefined si no se busca nada. */
  readonly matches = computed(() => {
    const { root } = this.parsed();
    return root && this.query().trim()
      ? queryJson(root, this.query())
      : undefined;
  });
  readonly found = computed(() => {
    const matches = this.matches();
    if (matches === null) return this.ui().queryError;
    return matches ? this.ui().found(matches.length) : '';
  });
  readonly foundText = computed(() => {
    const items = (this.matches() ?? []).map(({ node }) => node);
    if (!items.length) return '';
    return formatJson(
      items.length === 1 ? items[0] : { type: 'array', items },
      '  '
    );
  });

  readonly changes = computed<JsonChange_t[] | null>(() => {
    const before = this.parsed().root;
    const after = this.other().root;
    return before && after && diffJson(before, after);
  });
  readonly limit = linkedSignal({
    source: this.changes,
    computation: () => 200
  });

  readonly converted = signal({ text: '', failed: false });

  constructor() {
    // La conversión a YAML espera a que se descargue su librería: se descarta si
    // entretanto ha cambiado algo.
    effect((onCleanup) => {
      if (this.view() !== 'convert') return;
      const { root } = this.parsed();
      const target = this.target();
      let current = true;
      onCleanup(() => {
        current = false;
      });
      this.convert(root, target).then(
        (text) => current && this.converted.set({ text, failed: false }),
        () => current && this.converted.set({ text: '', failed: true })
      );
    });
  }

  private async convert(
    root: JsonNode_t | null,
    target: Target_t
  ): Promise<string> {
    if (!root) return '';
    if (target === 'csv') return writeCsv(toRows(root), ',');
    return target === 'yaml' ? toYaml(root) : toTypeScript(root);
  }

  error({ error }: Parsed_t): string {
    const t = this.ui();
    return error
      ? t.errorAt(t.errors[error.code], error.line, error.column)
      : '';
  }

  mark({ error }: Parsed_t): Mark_t | null {
    if (!error) return null;
    const { code, line, column } = error;
    return { line, column, message: this.ui().errors[code] };
  }

  count(kind: JsonChange_t['kind']): number {
    return (this.changes() ?? []).filter((change) => change.kind === kind)
      .length;
  }

  short(node: JsonNode_t | undefined): string {
    const text = node ? formatJson(node, '') : '';
    return text.length > 200 ? `${text.slice(0, 200)}…` : text;
  }
}
