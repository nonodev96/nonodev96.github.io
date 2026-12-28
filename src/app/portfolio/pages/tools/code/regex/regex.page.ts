import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { ToolShellComponent } from '../../shared/tool-shell.component';
import { CODE_UI } from '../code.i18n';
import { codeSection } from '../shared/code-section';
import { TextResultComponent } from '../shared/text-result.component';
import { TextSourceComponent } from '../shared/text-source.component';
import type { RegexResult_t } from './regex.types';
import { RegexRunner } from './regex-runner';

type Outcome_t = RegexResult_t | 'timeout' | 'failed' | null;

/** Espera a que se deje de escribir. */
const DELAY_MS = 120;
/** Caracteres del texto que se enseñan con las coincidencias marcadas. */
const MAX_PREVIEW = 50_000;
/** Filas de la tabla. */
const MAX_ROWS = 100;

@Component({
  selector: 'nn-tool-regex',
  imports: [ToolShellComponent, TextSourceComponent, TextResultComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="code" [section]="section()">
      <label class="label" for="regex-pattern">{{ t.pattern }}</label>
      <div class="pattern">
        <span aria-hidden="true">/</span>
        <input id="regex-pattern" class="input input--mono" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"
               aria-describedby="regex-status" [attr.aria-invalid]="invalid() ? true : null"
               [value]="pattern()" (input)="pattern.set($any($event.target).value)">
        <span aria-hidden="true">/{{ flags() }}</span>
      </div>
      <p class="note" id="regex-status" role="status" [class.note--error]="invalid()">{{ status() }}</p>

      <fieldset class="fieldset flags">
        <legend class="label">{{ t.flags }}</legend>
        @for (flag of allFlags; track flag) {
          <label class="check">
            <input type="checkbox" [checked]="flags().includes(flag)" (change)="toggle(flag)">
            <span><code>{{ flag }}</code>&ngsp;{{ t.flagNames[flag] }}</span>
          </label>
        }
      </fieldset>

      <div class="s-grid">
        <div class="s-col-6">
          <nn-text-source fieldId="regex-text" [label]="t.text" [(value)]="text"></nn-text-source>
        </div>
        <div class="s-col-6">
          <div class="head"><h2 class="label">{{ t.preview }}</h2></div>
          <pre class="preview" tabindex="0" role="region" [attr.aria-label]="t.preview">@for (piece of pieces(); track $index) {@if (piece.match) {<mark [class.is-odd]="piece.odd" [class.is-blank]="!piece.text">{{ piece.text }}</mark>} @else {{{ piece.text }}}}</pre>
        </div>
      </div>

      @if (rows().length) {
        <div class="block">
          <h2>{{ t.matches }}</h2>
          <div class="scroll" tabindex="0" role="region" [attr.aria-label]="t.matches">
            <table class="table">
              <thead>
                <tr><th scope="col">{{ t.position }}</th><th scope="col">{{ t.match }}</th>@if (rows()[0].groups.length) {<th scope="col">{{ t.groups }}</th>}</tr>
              </thead>
              <tbody>
                @for (row of rows(); track $index) {
                  <tr>
                    <td>{{ row.start }}–{{ row.end }}</td>
                    <td><code>{{ row.text || t.blank }}</code></td>
                    @if (row.groups.length) {
                      <td>
                        @for (group of row.groups; track $index) {
                          <div><span class="s-muted">{{ group.name }}:</span>&ngsp;<code>{{ group.value ?? t.unmatched }}</code></div>
                        }
                      </td>
                    }
                  </tr>
                }
              </tbody>
            </table>
          </div>
          @if (total() > rows().length) {
            <p class="note">{{ t.first(rows().length) }}</p>
          }
        </div>
      }

      <div class="block s-grid">
        <div class="s-col-6">
          <label class="label" for="regex-replacement">{{ t.replace }}</label>
          <input id="regex-replacement" class="input input--mono" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"
                 aria-describedby="regex-replacement-help" [value]="replacement()" (input)="replacement.set($any($event.target).value)">
          <p class="note" id="regex-replacement-help">{{ t.replaceHelp }}</p>
          <nn-text-result class="replaced" fieldId="regex-replaced" [label]="t.replaced" [text]="replaced()" fileName="regex.txt"></nn-text-result>
        </div>
        <div class="s-col-6">
          <h2 class="label">{{ t.cheatsheet }}</h2>
          <dl class="cheats">
            @for (cheat of t.cheats; track cheat[0]) {
              <div><dt><code>{{ cheat[0] }}</code></dt><dd>{{ cheat[1] }}</dd></div>
            }
          </dl>
        </div>
      </div>
    </nn-tool-shell>
  `,
  styleUrls: ['../../shared/tools.scss', '../shared/code.scss'],
  styles: `
    .pattern { display: flex; align-items: center; gap: 0.5rem; font-family: var(--swiss-mono); }
    .pattern .input { flex: 1; }
    .note { min-height: 1.5em; }
    .flags { display: flex; flex-wrap: wrap; gap: 0 2rem; margin: 1.5rem 0 2.5rem; }
    .preview { height: 24rem; margin: 0; padding: 0.75rem; overflow: auto; border: 1px solid var(--swiss-line); color: var(--swiss-ink); font-family: var(--swiss-mono); font-size: 0.875rem; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
    mark { background: var(--swiss-tan); color: #000; }
    mark.is-odd { background: #f2d28b; }
    mark.is-blank { border-left: 2px solid var(--swiss-tan); background: none; }
    .replaced { margin-top: 1rem; }
    .cheats { margin: 0; }
    .cheats div { display: grid; grid-template-columns: 9rem minmax(0, 1fr); gap: 1rem; padding: 0.5rem 0; border-bottom: 1px solid var(--swiss-rule); font-size: 0.875rem; }
    .cheats dd { margin: 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class RegexPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].regex);
  readonly section = codeSection('regex');
  readonly allFlags = ['g', 'i', 'm', 's', 'u', 'y'] as const;

  readonly pattern = signal(this.ui().samplePattern);
  readonly flags = signal('g');
  readonly text = signal(this.ui().sampleText);
  readonly replacement = signal(this.ui().sampleReplacement);

  /** El resultado y el texto con el que se ha hecho, que ya puede ser otro. */
  private readonly outcome = signal<{ result: Outcome_t; text: string }>({
    result: null,
    text: ''
  });
  private readonly result = computed(() => {
    const { result } = this.outcome();
    return typeof result === 'string' ? null : result;
  });

  readonly invalid = computed(() => {
    const { result } = this.outcome();
    return typeof result === 'string' || !!result?.error;
  });
  readonly total = computed(() => this.result()?.total ?? 0);
  readonly replaced = computed(() => this.result()?.replaced ?? '');
  readonly status = computed(() => {
    const t = this.ui();
    if (!this.pattern()) return t.empty;
    const { result } = this.outcome();
    if (!result) return '';
    if (typeof result === 'string') return t[result];
    if (result.error) return t.invalid(result.error);
    return result.total ? t.count(result.total) : t.none;
  });
  readonly rows = computed(() => {
    const { text } = this.outcome();
    return (this.result()?.matches ?? []).slice(0, MAX_ROWS).map((match) => ({
      ...match,
      text: text.slice(match.start, match.end)
    }));
  });
  /** El texto a trozos, los que coinciden y los que no. */
  readonly pieces = computed(() => {
    const matches = this.result()?.matches ?? [];
    const text = (this.result() ? this.outcome().text : this.text()).slice(
      0,
      MAX_PREVIEW
    );
    const pieces: { text: string; match: boolean; odd: boolean }[] = [];
    let at = 0;
    matches.forEach(({ start, end }, i) => {
      if (start > text.length) return;
      if (start > at)
        pieces.push({ text: text.slice(at, start), match: false, odd: false });
      pieces.push({
        text: text.slice(start, end),
        match: true,
        odd: i % 2 === 1
      });
      at = end;
    });
    pieces.push({ text: text.slice(at), match: false, odd: false });
    return pieces;
  });

  constructor() {
    const runner = new RegexRunner();
    inject(DestroyRef).onDestroy(() => runner.stop());
    effect((onCleanup) => {
      const pattern = this.pattern();
      const flags = this.flags();
      const text = this.text();
      const replacement = this.replacement();
      // Al compilar la página no hay trabajadores.
      if (typeof Worker === 'undefined') return;
      const timer = setTimeout(async () => {
        if (!pattern) return this.outcome.set({ result: null, text });
        const result = await runner
          .run({ pattern, flags, text, replacement })
          .catch(() => 'failed' as const);
        if (result !== 'cancelled') this.outcome.set({ result, text });
      }, DELAY_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  toggle(flag: string): void {
    this.flags.update((flags) =>
      this.allFlags
        .filter((item) => (item === flag) !== flags.includes(item))
        .join('')
    );
  }
}
