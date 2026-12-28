import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  type ElementRef,
  afterRenderEffect,
  computed,
  inject,
  linkedSignal,
  signal,
  viewChild
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { downloadBlob } from '../../shared/download';
import { ToolShellComponent } from '../../shared/tool-shell.component';
import { CODE_UI } from '../code.i18n';
import { codeSection } from '../shared/code-section';
import { TextSourceComponent } from '../shared/text-source.component';
import { BACKDROP_KEYS, type Backdrop_t, drawShot, loadFont } from './draw';
import { THEME_KEYS, type ThemeKey_t } from './themes';
import { LANGUAGES, LANGUAGE_KEYS, type Language_t, type Piece_t, colorize, languageOf } from './tokens';

const PADDINGS = { none: 0, small: 24, medium: 48, large: 88 };
type Padding_t = keyof typeof PADDINGS;

/** Más código no se lee en una imagen, y dibujarlo bloquearía la página. */
const MAX_CHARS = 50_000;

@Component({
  selector: 'nn-tool-code-image',
  imports: [ToolShellComponent, TextSourceComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="code" [section]="section()">
      <div class="s-grid">
        <div class="s-col-5">
          <nn-text-source class="code" fieldId="image-code" [label]="t.code" [(value)]="code" (opened)="useFile($event)"></nn-text-source>
          <div class="settings">
            <div class="pair">
              <div>
                <label class="label" for="image-language">{{ t.language }}</label>
                <select id="image-language" class="input" (change)="language.set($any($event.target).value || null)">
                  <option value="" [selected]="!language()">{{ t.plain }}</option>
                  @for (key of languages; track key) {
                    <option [value]="key" [selected]="language() === key">{{ names[key][0] }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="label" for="image-title">{{ t.title }}</label>
                <input id="image-title" class="input" type="text" autocomplete="off" maxlength="80" aria-describedby="image-title-help"
                       [value]="title()" (input)="title.set($any($event.target).value)">
              </div>
            </div>
            <p class="note" id="image-title-help">{{ t.titleHelp }}</p>
            <div>
              <span class="label" id="image-theme">{{ t.theme }}</span>
              <div class="options" role="group" aria-labelledby="image-theme">
                @for (key of themes; track key) {
                  <button type="button" class="option" [class.is-active]="theme() === key" [attr.aria-pressed]="theme() === key" (click)="theme.set(key)">{{ t.themes[key] }}</button>
                }
              </div>
            </div>
            <div class="pair">
              <div>
                <label class="label" for="image-backdrop">{{ t.backdrop }}</label>
                <select id="image-backdrop" class="input" (change)="backdrop.set($any($event.target).value)">
                  @for (key of backdrops; track key) {
                    <option [value]="key" [selected]="backdrop() === key">{{ t.backdrops[key] }}</option>
                  }
                </select>
              </div>
              <div>
                <label class="label" for="image-padding">{{ t.padding }}</label>
                <select id="image-padding" class="input" (change)="padding.set($any($event.target).value)">
                  @for (key of paddings; track key) {
                    <option [value]="key" [selected]="padding() === key">{{ t.paddings[key] }}</option>
                  }
                </select>
              </div>
            </div>
            <div>
              <label class="check"><input type="checkbox" [checked]="window()" (change)="window.set($any($event.target).checked)"> {{ t.window }}</label>
              <label class="check"><input type="checkbox" [checked]="numbers()" (change)="numbers.set($any($event.target).checked)"> {{ t.numbers }}</label>
            </div>
          </div>
        </div>

        <div class="s-col-7">
          <div class="result">
            <div class="head"><h2 class="label">{{ t.preview }}</h2></div>
            <canvas #canvas class="canvas" role="img" [attr.aria-label]="alt()" [hidden]="!size()"></canvas>
            <p class="note" role="status" [class.note--error]="state() === 'tooBig'">{{ message() }}</p>
            <span class="label" id="image-scale">{{ t.scale }}</span>
            <div class="options" role="group" aria-labelledby="image-scale">
              @for (n of scales; track n) {
                <button type="button" class="option" [class.is-active]="scale() === n" [attr.aria-pressed]="scale() === n" (click)="scale.set(n)">{{ n }}×</button>
              }
            </div>
            <div class="s-actions">
              <button type="button" class="s-btn" [disabled]="!size()" (click)="download()">{{ t.download }}</button>
              <button type="button" class="s-btn s-btn--outline" [disabled]="!size()" (click)="copy()">{{ copyLabel() }}</button>
              <span class="s-sr-only" role="status">{{ copied() === 'idle' ? '' : copyLabel() }}</span>
            </div>
          </div>
        </div>
      </div>
    </nn-tool-shell>
  `,
  styleUrls: ['../../shared/tools.scss', '../shared/code.scss'],
  styles: `
    .settings { display: flex; flex-direction: column; gap: 1.5rem; margin-top: 1rem; }
    .settings .note { margin: -1rem 0 0; }
    .pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
    .result { position: sticky; top: 6rem; }
    /* Los cuadros enseñan lo que es transparente. */
    .canvas { display: block; max-width: 100%; height: auto; max-height: 70vh; border: 1px solid var(--swiss-line); background: repeating-conic-gradient(#d1d5db 0% 25%, #fff 0% 50%) 0 0 / 1rem 1rem; }
    .canvas[hidden] { display: none; }
    .result .note { margin-bottom: 1.5rem; }
    .s-actions { margin-top: 1.5rem; }
    @media (max-width: 767.98px) { .result { position: static; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class CodeImagePage {
  private readonly i18n = inject(I18nService);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].image);
  readonly section = codeSection('image');

  readonly names = LANGUAGES;
  readonly languages = LANGUAGE_KEYS;
  readonly themes = THEME_KEYS;
  readonly backdrops = BACKDROP_KEYS;
  readonly paddings = Object.keys(PADDINGS) as Padding_t[];
  readonly scales = [1, 2, 3];

  readonly code = signal(this.ui().sample);
  readonly language = signal<Language_t | null>('typescript');
  /** El título de ejemplo se quita al escribir otro código. */
  readonly title = linkedSignal<string, string>({
    source: this.code,
    computation: (code, previous) => {
      const { sample, sampleTitle } = this.ui();
      if (code === sample) return sampleTitle;
      return previous && previous.value !== sampleTitle ? previous.value : '';
    }
  });
  readonly theme = signal<ThemeKey_t>('dark');
  readonly backdrop = signal<Backdrop_t>('sand');
  readonly padding = signal<Padding_t>('medium');
  readonly window = signal(true);
  readonly numbers = signal(false);
  readonly scale = signal(2);

  /** null hasta que se conocen los colores y se ha descargado la letra. */
  private readonly lines = signal<Piece_t[][] | null>(null);
  readonly size = signal<{ width: number; height: number } | null>(null);
  readonly state = signal<'loading' | 'empty' | 'ready' | 'tooBig'>('loading');
  readonly message = computed(() => {
    const size = this.size();
    if (size) return this.ui().size(size.width, size.height);
    const state = this.state();
    return state === 'empty' || state === 'tooBig' ? this.ui()[state] : '';
  });
  readonly alt = computed(() => {
    const language = this.language();
    return this.ui().alt(this.title() || (language ? LANGUAGES[language][0] : this.ui().code));
  });

  readonly copied = signal<'idle' | 'copied' | 'copyError'>('idle');
  readonly copyLabel = computed(() => {
    const state = this.copied();
    return this.ui()[state === 'idle' ? 'copy' : state];
  });
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    // Solo en el navegador: al compilar la página no hay lienzo.
    afterRenderEffect((onCleanup) => {
      const code = this.code();
      const language = this.language();
      let current = true;
      onCleanup(() => {
        current = false;
      });
      if (!code.trim() || code.length > MAX_CHARS) {
        this.lines.set(null);
        this.size.set(null);
        this.state.set(code.trim() ? 'tooBig' : 'empty');
        return;
      }
      Promise.all([colorize(code, language), loadFont()]).then(
        ([lines]) => current && this.lines.set(lines)
      );
    });
    afterRenderEffect(() => {
      const lines = this.lines();
      if (!lines) return;
      const size = drawShot(this.canvas().nativeElement, {
        lines,
        theme: this.theme(),
        backdrop: this.backdrop(),
        padding: PADDINGS[this.padding()],
        title: this.title().trim(),
        window: this.window(),
        numbers: this.numbers(),
        scale: this.scale()
      });
      this.size.set(size);
      this.state.set(size ? 'ready' : 'tooBig');
    });
  }

  useFile(name: string): void {
    this.language.set(languageOf(name));
    this.title.set(name.slice(0, 80));
  }

  private toBlob(): Promise<Blob> {
    return new Promise((resolve, reject) =>
      this.canvas().nativeElement.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('toBlob'))),
        'image/png'
      )
    );
  }

  async download(): Promise<void> {
    try {
      const name = this.title().trim().replace(/[^\p{L}\p{N}._-]+/gu, '-');
      downloadBlob(await this.toBlob(), `${name || this.ui().fileName}.png`);
    } catch {
      this.size.set(null);
      this.state.set('tooBig');
    }
  }

  async copy(): Promise<void> {
    try {
      // Safari exige pasarle la promesa: esperar antes le hace perder el permiso.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': this.toBlob() })]);
      this.copied.set('copied');
    } catch {
      this.copied.set('copyError');
    }
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.copied.set('idle'), 2000);
  }
}
