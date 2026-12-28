import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild
} from '@angular/core';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import type { Lang_t } from '@app/portfolio/i18n/lang';
import { ThemeService } from '@app/services/theme/theme.service';
import type { editor } from 'monaco-editor/editor';

export interface Mark_t {
  line: number;
  column: number;
  message: string;
}

type Monaco_t = typeof import('./monaco');

let loading: Promise<Monaco_t> | undefined;

/** Los textos del editor (buscar, menú) solo se pueden elegir antes de cargarlo. */
function loadMonaco(lang: Lang_t): Promise<Monaco_t> {
  loading ??= Promise.all([
    lang === 'es' ? import('monaco-editor/nls/lang/es') : null,
    loadStyles(),
    document.fonts.load('14px DMMono-Regular')
  ])
    .then(() => import('./monaco'))
    .catch((error) => {
      loading = undefined;
      throw error;
    });
  return loading;
}

/** Los estilos son un bundle aparte (`monaco.css`, ver angular.json). */
function loadStyles(): Promise<void> {
  return new Promise((resolve, reject) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'monaco.css';
    link.onload = () => resolve();
    link.onerror = () => {
      link.remove();
      reject(new Error('monaco.css'));
    };
    document.head.appendChild(link);
  });
}

/**
 * Monaco no funciona en móviles ni tabletas, y pesa demasiado para quien ahorra
 * datos: ahí se queda el campo de texto normal.
 */
const canUseMonaco = (): boolean => {
  const { connection } = navigator as { connection?: { saveData?: boolean } };
  return matchMedia('(pointer: fine)').matches && !connection?.saveData;
};

/**
 * Campo de texto que en ordenadores se cambia por Monaco cuando se descarga. Si
 * falla la descarga, se queda como está. Sin `language` es siempre un campo normal.
 */
@Component({
  selector: 'nn-code-editor',
  template: `
    <textarea #field class="input" spellcheck="false" autocapitalize="off" autocomplete="off" [id]="fieldId()" [value]="value()"
              [hidden]="ready()" [readOnly]="readOnly()" [attr.aria-invalid]="invalid() ? true : null" [attr.aria-describedby]="describedBy() || null"
              (input)="value.set(field.value)" (select)="selected.emit([field.selectionStart, field.selectionEnd])"
              (click)="selected.emit([field.selectionStart, field.selectionEnd])"></textarea>
    <div #host class="monaco" [class.is-invalid]="invalid()" [hidden]="!ready()"></div>
  `,
  styleUrls: ['../../shared/tools.scss', './code.scss'],
  styles: `
    :host { display: block; }
    [hidden] { display: none !important; }
    .monaco { height: 24rem; min-height: 6rem; border: 1px solid var(--swiss-ink); overflow: hidden; resize: vertical; }
    .monaco:focus-within { outline: 2px solid var(--swiss-ink); outline-offset: 3px; }
    .monaco.is-invalid { border-color: var(--swiss-error); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CodeEditorComponent {
  private readonly i18n = inject(I18nService);
  private readonly theme = inject(ThemeService);
  private readonly field =
    viewChild.required<ElementRef<HTMLTextAreaElement>>('field');
  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');

  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  /** El identificador de Monaco. */
  readonly language = input('');
  readonly readOnly = input(false);
  readonly invalid = input(false);
  readonly describedBy = input('');
  /** Dónde subrayar un error. */
  readonly mark = input<Mark_t | null>(null);
  readonly value = model.required<string>();
  /** Principio y final de lo seleccionado, en caracteres. */
  readonly selected = output<[start: number, end: number]>();

  private readonly live = signal<{
    monaco: Monaco_t;
    editor: editor.IStandaloneCodeEditor;
    model: editor.ITextModel;
  } | null>(null);
  readonly ready = signal(false);

  constructor() {
    let destroyed = false;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      const live = this.live();
      live?.editor.dispose();
      live?.model.dispose();
    });
    afterNextRender(() => {
      if (!this.language() || !canUseMonaco()) return;
      const start = () =>
        void loadMonaco(this.i18n.lang()).then(
          (monaco) => destroyed || this.mount(monaco),
          (error) => console.warn('[monaco]', error)
        );
      // La primera vez, después de lo que haga falta para usar la página.
      if (loading || !('requestIdleCallback' in window)) start();
      else requestIdleCallback(start, { timeout: 2000 });
    });

    effect(() => {
      const value = this.value();
      const live = this.live();
      if (!live || live.model.getValue() === value) return;
      if (this.readOnly()) live.model.setValue(value);
      else {
        // Así «Vaciar» o abrir un archivo se pueden deshacer.
        live.editor.pushUndoStop();
        live.editor.executeEdits('value', [
          { range: live.model.getFullModelRange(), text: value }
        ]);
        live.editor.pushUndoStop();
        live.editor.setPosition({ lineNumber: 1, column: 1 });
      }
      live.editor.setScrollTop(0);
    });
    effect(() => {
      const live = this.live();
      if (live)
        live.monaco.editor.setModelLanguage(
          live.model,
          this.language() || 'plaintext'
        );
    });
    effect(() => {
      this.live()?.monaco.editor.setTheme(
        this.theme.dark() ? 'nn-dark' : 'nn-light'
      );
    });
    effect(() => {
      const live = this.live();
      const mark = this.mark();
      if (!live) return;
      const markers = mark && {
        severity: 8,
        message: mark.message,
        startLineNumber: mark.line,
        startColumn: mark.column,
        endLineNumber: mark.line,
        endColumn: mark.column + 1
      };
      live.monaco.editor.setModelMarkers(
        live.model,
        'code-studio',
        markers ? [markers] : []
      );
    });
    effect(() =>
      this.live()?.editor.updateOptions({ ariaLabel: this.label() })
    );
  }

  private mount(monaco: Monaco_t): void {
    const field = this.field().nativeElement;
    const focused = document.activeElement === field;
    const model = monaco.editor.createModel(
      untracked(this.value),
      untracked(this.language) || 'plaintext'
    );
    this.ready.set(true);
    const editor = monaco.editor.create(this.host().nativeElement, {
      model,
      readOnly: this.readOnly(),
      domReadOnly: this.readOnly(),
      automaticLayout: true,
      fontFamily: 'DMMono-Regular, ui-monospace, monospace',
      fontSize: 14,
      lineHeight: 21,
      lineNumbersMinChars: 3,
      minimap: { enabled: false },
      scrollBeyondLastLine: false,
      // Con el final a la vista, la rueda sigue desplazando la página.
      scrollbar: { alwaysConsumeMouseWheel: false },
      wordWrap: 'on',
      tabSize: 2,
      padding: { top: 8, bottom: 8 },
      renderLineHighlight: 'none',
      overviewRulerLanes: 0,
      fixedOverflowWidgets: true,
      quickSuggestions: false,
      links: false,
      occurrencesHighlight: 'off',
      // El tabulador pasa al siguiente control, como en el resto de la página. Se
      // cambia con Ctrl+M.
      tabFocusMode: true
    });
    if (!this.readOnly()) {
      editor.onDidChangeModelContent(() => this.value.set(model.getValue()));
    }
    editor.onDidChangeCursorSelection(({ selection }) =>
      this.selected.emit([
        model.getOffsetAt(selection.getStartPosition()),
        model.getOffsetAt(selection.getEndPosition())
      ])
    );
    if (focused) {
      editor.setSelection({
        ...asStart(model.getPositionAt(field.selectionStart)),
        ...asEnd(model.getPositionAt(field.selectionEnd))
      });
      editor.focus();
    }
    this.live.set({ monaco, editor, model });
  }
}

type Position_t = { lineNumber: number; column: number };
const asStart = ({ lineNumber, column }: Position_t) => ({
  startLineNumber: lineNumber,
  startColumn: column
});
const asEnd = ({ lineNumber, column }: Position_t) => ({
  endLineNumber: lineNumber,
  endColumn: column
});
