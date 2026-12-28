import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  output
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { CODE_UI } from '../code.i18n';
import {
  childrenOf,
  formatJson,
  type JsonMatch_t,
  type JsonNode_t
} from './json';

/** Filas que se pintan de una vez. */
const PAGE = 500;
/** Niveles que se ven abiertos al principio. */
const OPEN_LEVELS = 2;

interface Row_t extends JsonMatch_t {
  id: string;
  key: string;
  depth: number;
  open: boolean;
  size: number;
}

/** Árbol del JSON. Solo recorre lo que está desplegado y cabe en pantalla. */
@Component({
  selector: 'nn-json-tree',
  template: `
    @let t = ui();
    <div class="head">
      <h2 class="label">{{ t.tree }}</h2>
      <div class="options">
        <button type="button" class="mini" (click)="setAll(true)">{{ t.expand }}</button>
        <button type="button" class="mini" (click)="setAll(false)">{{ t.collapse }}</button>
      </div>
    </div>
    <ul class="tree">
      @for (row of rows().list; track row.id) {
        <li [style.padding-left.rem]="0.75 + indent(row.depth)">
          @if (row.size) {
            <button type="button" class="toggle" [attr.aria-expanded]="row.open" [attr.aria-label]="t.toggle + ' ' + row.key"
                    (click)="toggle(row)">{{ row.open ? '−' : '+' }}</button>
          } @else {
            <span class="toggle"></span>
          }
          <button type="button" class="key" [title]="t.usePath" (click)="picked.emit(row.path)">{{ row.key }}</button>
          <span class="value" [class]="'value--' + row.node.type">{{ describe(row.node) }}</span>
        </li>
      }
    </ul>
    @if (rows().more) {
      <button type="button" class="mini" (click)="limit.set(limit() + page)">{{ t.more }}</button>
    }
  `,
  styleUrls: ['../../shared/tools.scss', '../shared/code.scss'],
  styles: `
    :host { display: block; }
    .tree { max-height: 36rem; margin: 0 0 1rem; padding: 0.75rem 0; overflow: auto; border: 1px solid var(--swiss-line); list-style: none; font-family: var(--swiss-mono); font-size: 0.875rem; }
    li { display: flex; align-items: flex-start; gap: 0.5rem; padding-right: 0.75rem; line-height: 1.5rem; }
    .toggle { flex: none; width: 1.5rem; height: 1.5rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; }
    button.toggle { cursor: pointer; }
    button.toggle:hover { background: var(--swiss-soft); }
    .key { flex: none; max-width: 60%; min-height: 1.5rem; padding: 0; border: 0; background: none; color: inherit; font: inherit; font-weight: 700; text-align: left; overflow-wrap: anywhere; cursor: pointer; }
    .key:hover { text-decoration: underline; }
    .value { min-width: 0; color: var(--swiss-text); overflow-wrap: anywhere; }
    .value--string { color: var(--swiss-ink); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class JsonTreeComponent {
  private readonly i18n = inject(I18nService);
  readonly root = input.required<JsonNode_t>();
  /** Ruta de la clave pulsada. */
  readonly picked = output<string>();
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].json);
  readonly page = PAGE;

  /** Al cambiar el JSON se vuelve a empezar. `except` son los que están al revés. */
  private readonly folds = linkedSignal<
    JsonNode_t,
    { levels: number; except: Set<string> }
  >({
    source: this.root,
    computation: () => ({ levels: OPEN_LEVELS, except: new Set() })
  });
  readonly limit = linkedSignal({ source: this.root, computation: () => PAGE });

  readonly rows = computed(() => {
    const { levels, except } = this.folds();
    const limit = this.limit();
    const list: Row_t[] = [];
    /** Devuelve false cuando no cabe más. */
    const visit = (
      match: JsonMatch_t & { key: string },
      depth: number,
      id: string
    ): boolean => {
      if (list.length === limit) return false;
      const { node } = match;
      const size =
        node.type === 'object'
          ? node.entries.length
          : node.type === 'array'
            ? node.items.length
            : 0;
      const open = size > 0 && depth < levels !== except.has(id);
      list.push({ ...match, id, depth, open, size });
      // Las claves repetidas tienen la misma ruta: la posición las distingue.
      return (
        !open ||
        childrenOf(match).every((child, i) =>
          visit(child, depth + 1, `${id}/${i}`)
        )
      );
    };
    const more = !visit({ key: '$', path: '$', node: this.root() }, 0, '');
    return { list, more };
  });

  /** Con muchos niveles se deja de sangrar, para que quepa el texto. */
  indent(depth: number): number {
    return Math.min(depth, 12) * 1.25;
  }

  setAll(open: boolean): void {
    this.folds.set({ levels: open ? Infinity : 0, except: new Set() });
  }

  toggle({ id }: Row_t): void {
    this.folds.update(({ levels, except }) => {
      const next = new Set(except);
      if (!next.delete(id)) next.add(id);
      return { levels, except: next };
    });
  }

  describe(node: JsonNode_t): string {
    if (node.type === 'object')
      return `{ ${this.ui().keys(node.entries.length)} }`;
    if (node.type === 'array')
      return `[ ${this.ui().items(node.items.length)} ]`;
    const text = formatJson(node, '');
    return text.length > 300 ? `${text.slice(0, 300)}…` : text;
  }
}
