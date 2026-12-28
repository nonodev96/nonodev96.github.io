import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  linkedSignal,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { downloadBlob } from '../../shared/download';
import { ToolShellComponent } from '../../shared/tool-shell.component';
import { CODE_UI } from '../code.i18n';
import { codeSection } from '../shared/code-section';
import { TextSourceComponent } from '../shared/text-source.component';
import {
  CLEANERS,
  type Cleaner_t,
  DELIMITERS,
  type Delimiter_t,
  detectDelimiter,
  parseCsv,
  readColumn,
  searchRows,
  sortRows,
  type Table_t,
  toTable,
  writeCsv,
  writeJson
} from './csv';
import { CsvChartComponent } from './csv-chart.component';

type View_t = 'table' | 'columns' | 'chart';
type Format_t = 'csv' | 'tsv' | 'json';

const PAGE = 100;
/** Pasos que se pueden deshacer. */
const MAX_HISTORY = 10;

@Component({
  selector: 'nn-tool-csv',
  imports: [ToolShellComponent, TextSourceComponent, CsvChartComponent],
  templateUrl: './csv-studio.page.html',
  styleUrls: ['../../shared/tools.scss', '../shared/code.scss'],
  styles: `
    .reading { margin: 1.5rem 0 2.5rem; }
    .cleaned { min-height: 1.5em; margin-bottom: 2rem; }
    .search { flex: 0 1 22rem; min-width: 0; }
    .grid { max-height: 36rem; }
    .grid td { max-width: 24rem; white-space: pre-wrap; overflow-wrap: break-word; }
    .sort { padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 700; cursor: pointer; }
    .sort:hover { text-decoration: underline; }
    .pager { display: flex; align-items: center; gap: 1rem; margin-top: 1rem; }
    .block .s-actions { margin-top: 1rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CsvStudioPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].csv);
  readonly section = codeSection('csv');

  readonly delimiters = DELIMITERS;
  readonly cleaners = Object.keys(CLEANERS) as Cleaner_t[];
  readonly views: View_t[] = ['table', 'columns', 'chart'];
  readonly formats: Format_t[] = ['csv', 'tsv', 'json'];

  readonly text = signal(this.ui().sample);
  /** Vacío: el que se detecte. */
  readonly chosen = signal<Delimiter_t | ''>('');
  readonly hasHeader = signal(true);
  readonly view = signal<View_t>('table');
  private readonly fileName = signal('');

  readonly detected = computed(() => detectDelimiter(this.text()));
  private readonly delimiter = computed(() => this.chosen() || this.detected());
  private readonly parsed = computed(() =>
    toTable(
      parseCsv(this.text(), this.delimiter()),
      this.hasHeader(),
      this.ui().column
    )
  );
  /** La tabla con la limpieza hecha. Vuelve a empezar si cambian los datos. */
  readonly table = linkedSignal(() => this.parsed());
  readonly history = linkedSignal<Table_t, Table_t[]>({
    source: this.parsed,
    computation: () => []
  });
  readonly notice = linkedSignal<Table_t, string>({
    source: this.parsed,
    computation: () => ''
  });
  readonly columns = computed(() => {
    const table = this.table();
    return table.header.map((_, i) =>
      readColumn(table, i, this.delimiter() === ';')
    );
  });

  readonly query = linkedSignal<Table_t, string>({
    source: this.parsed,
    computation: () => ''
  });
  readonly sort = linkedSignal<
    Table_t,
    { name: string; descending: boolean } | null
  >({
    source: this.parsed,
    computation: () => null
  });
  readonly rows = computed(() => {
    const found = searchRows(this.table().rows, this.query());
    const sort = this.sort();
    const column =
      sort && this.columns().find(({ name }) => name === sort.name);
    return column ? sortRows(found, column, sort.descending) : found;
  });
  readonly visible = computed(() => ({
    header: this.table().header,
    rows: this.rows()
  }));

  readonly pages = computed(() =>
    Math.max(1, Math.ceil(this.rows().length / PAGE))
  );
  readonly page = linkedSignal({ source: this.rows, computation: () => 0 });
  readonly pageRows = computed(() =>
    this.rows().slice(this.page() * PAGE, (this.page() + 1) * PAGE)
  );

  useFile(name: string): void {
    this.fileName.set(name.replace(/\.[^.]*$/, ''));
    this.chosen.set('');
  }

  clean(cleaner: Cleaner_t): void {
    const before = this.table();
    const after = CLEANERS[cleaner](before);
    const rows = before.rows.length - after.rows.length;
    const columns = before.header.length - after.header.length;
    let cells = 0;
    if (cleaner === 'trim') {
      after.rows.forEach((row, i) => {
        row.forEach((value, j) => {
          if (value !== before.rows[i][j]) cells++;
        });
      });
    }
    this.notice.set(this.ui().cleaned(rows, columns, cells));
    if (!rows && !columns && !cells) return;
    this.history.update((list) => [...list, before].slice(-MAX_HISTORY));
    this.table.set(after);
  }

  undo(): void {
    const previous = this.history().at(-1);
    if (!previous) return;
    this.history.update((list) => list.slice(0, -1));
    this.table.set(previous);
    this.notice.set(this.ui().undone);
  }

  sortBy(name: string): void {
    // Ascendente, descendente y como estaba.
    this.sort.update((sort) => {
      if (sort?.name !== name) return { name, descending: false };
      return sort.descending ? null : { name, descending: true };
    });
  }

  short(cell: string): string {
    return cell.length > 300 ? `${cell.slice(0, 300)}…` : cell;
  }

  number(value: number | undefined): string {
    if (value === undefined) return '';
    return value.toLocaleString(this.i18n.lang(), { maximumFractionDigits: 4 });
  }

  download(format: Format_t): void {
    const table = this.visible();
    const name = `${this.fileName() || this.ui().fileName}.${format}`;
    if (format === 'json') {
      const text = writeJson(table, this.columns());
      return downloadBlob(new Blob([text], { type: 'application/json' }), name);
    }
    // Con el mismo separador que traía, para que los decimales con coma sigan bien
    // en Excel. La marca del principio le dice que es UTF-8.
    const delimiter =
      format === 'tsv'
        ? '\t'
        : this.delimiter() === '\t'
          ? ','
          : this.delimiter();
    const text = `\uFEFF${writeCsv(table, delimiter)}`;
    downloadBlob(new Blob([text], { type: 'text/csv;charset=utf-8' }), name);
  }
}
