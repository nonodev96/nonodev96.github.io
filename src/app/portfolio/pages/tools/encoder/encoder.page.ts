import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { pageTool } from '@app/services/webmcp/page-tool';
import { CopyButtonComponent } from '../shared/copy-button.component';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { TOOLS_UI } from '../tools.i18n';
import {
  ALGORITHMS,
  type AlgorithmKey_t,
  EncoderError,
  GROUPS
} from './encoder';

type Error_t = keyof (typeof TOOLS_UI)['es']['encoder']['error'];

interface Result_t {
  output: string;
  error?: Error_t;
}

function errorCode(error: unknown, decoding: boolean): Error_t {
  if (error instanceof EncoderError) return error.code;
  return decoding ? 'decode' : 'encode';
}

@Component({
  selector: 'nn-tool-encoder',
  imports: [ToolShellComponent, CopyButtonComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="encoder">
      <div class="controls">
        <div class="field">
          <label class="label" for="encoder-algorithm">{{ t.algorithm }}</label>
          <select id="encoder-algorithm" class="input" aria-describedby="encoder-note" (change)="key.set($any($event.target).value)">
            @for (group of groups; track group.key) {
              <optgroup [label]="t.groups[group.key]">
                @for (item of group.items; track item) {
                  <option [value]="item" [selected]="key() === item">{{ t.algorithms[item] }}</option>
                }
              </optgroup>
            }
          </select>
        </div>
        @if (algorithm().encode && algorithm().decode) {
          <div>
            <span class="label" id="encoder-direction">{{ t.direction }}</span>
            <div class="options" role="group" aria-labelledby="encoder-direction">
              @for (d of directions; track d) {
                <button type="button" class="option" [class.is-active]="direction() === d" [attr.aria-pressed]="direction() === d" (click)="direction.set(d)">{{ t[d] }}</button>
              }
            </div>
          </div>
        }
        @switch (algorithm().option) {
          @case ('key') {
            <div class="field">
              <label class="label" for="encoder-key">{{ t.key }}</label>
              <input id="encoder-key" class="input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false"
                     [value]="secret()" (input)="secret.set($any($event.target).value)">
            </div>
          }
          @case ('shift') {
            <div>
              <label class="label" for="encoder-shift">{{ t.shift }}</label>
              <input id="encoder-shift" class="input" type="number" step="1" min="-25" max="25"
                     [value]="shift()" (input)="setShift($any($event.target).valueAsNumber)">
            </div>
          }
        }
      </div>
      <p class="note hint" id="encoder-note" role="status">{{ note() }}</p>
      <div class="s-grid">
        <div class="s-col-6">
          <label class="label" for="encoder-input">{{ t.input }}</label>
          <textarea id="encoder-input" class="input" spellcheck="false" autocapitalize="off" [value]="text()"
                    [attr.aria-invalid]="result().error ? true : null" aria-describedby="encoder-error"
                    (input)="text.set($any($event.target).value)"></textarea>
          <p class="note note--error" id="encoder-error" role="status">{{ result().error }}</p>
        </div>
        <div class="s-col-6">
          <label class="label" for="encoder-output">{{ t.output }}</label>
          <textarea id="encoder-output" class="input" readonly [value]="result().output"></textarea>
          <div class="s-actions">
            <nn-copy-button [text]="result().output"></nn-copy-button>
            <button type="button" class="s-btn s-btn--outline" [disabled]="!result().output" (click)="swap()">{{ t.swap }}</button>
          </div>
        </div>
      </div>
      <p class="more">
        {{ t.more }}
        <a class="s-link" href="https://gchq.github.io/CyberChef/" target="_blank" rel="noopener">{{ t.moreLink }}<span class="s-sr-only">{{ i18n.t().layout.newTab }}</span></a>
      </p>
    </nn-tool-shell>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    .controls { display: flex; flex-wrap: wrap; gap: 2rem 4rem; }
    .field { flex: 0 1 20rem; min-width: 0; }
    .hint { min-height: 1.5em; margin-bottom: 1.5rem; }
    .more { margin-top: 4rem; }
    textarea.input { min-height: 14rem; font-family: var(--swiss-mono); font-size: 0.9375rem; }
    .s-actions { margin-top: 1.5rem; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EncoderPage {
  readonly i18n = inject(I18nService);
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()].encoder);

  readonly directions = ['encode', 'decode'] as const;
  readonly groups = GROUPS;

  readonly direction = signal<'encode' | 'decode'>('encode');
  readonly key = signal<AlgorithmKey_t>('base64');
  readonly text = signal(this.ui().sample);
  readonly secret = signal(this.ui().sampleKey);
  readonly shift = signal(3);

  readonly algorithm = computed(() => ALGORITHMS[this.key()]);
  readonly note = computed(() => {
    if (this.key() === 'jwt') return this.ui().jwtNote;
    return this.algorithm().weak ? this.ui().weak : '';
  });

  private readonly options = computed(() => ({
    key: this.secret(),
    shift: this.shift()
  }));
  private readonly digest = signal<Result_t>({ output: '' });
  private readonly outcome = computed<Result_t>(() => {
    const { encode, decode, digest } = this.algorithm();
    if (digest) return this.digest();
    const decoding = !encode || (!!decode && this.direction() === 'decode');
    const run = decoding ? decode : encode;
    // Sin entrada no hay nada que decodificar, y tampoco es un error.
    if (!run || (decoding && !this.text().trim())) return { output: '' };
    try {
      return { output: run(this.text(), this.options()) };
    } catch (error) {
      return { output: '', error: errorCode(error, decoding) };
    }
  });
  readonly result = computed(() => {
    const { output, error } = this.outcome();
    return { output, error: error ? this.ui().error[error] : '' };
  });

  constructor() {
    pageTool({
      name: 'encode_text',
      description:
        'Encode, decode, encrypt with a classic cipher or hash a text, and show it on this page. Hashes and HMAC only work with direction "encode", and JWT only with "decode".',
      inputSchema: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          algorithm: {
            type: 'string',
            enum: GROUPS.flatMap((group): AlgorithmKey_t[] => [...group.items])
          },
          direction: { type: 'string', enum: this.directions },
          key: { type: 'string', description: 'Key for vigenere, xor and hmac.' },
          shift: { type: 'integer', description: 'Shift for caesar, 3 by default.' }
        },
        required: ['text', 'algorithm']
      },
      execute: (input) => this.runForAgent(input)
    });
    // SHA y HMAC usan crypto.subtle, que es asíncrono: se descarta el resultado
    // si entretanto ha cambiado la entrada.
    effect((onCleanup) => {
      const { digest } = this.algorithm();
      if (!digest) return;
      let current = true;
      onCleanup(() => {
        current = false;
      });
      digest(this.text(), this.options())
        .then((output) => ({ output }))
        .catch((error) => ({ output: '', error: errorCode(error, false) }))
        .then((result) => current && this.digest.set(result));
    });
  }

  private async runForAgent(input: {
    text?: string;
    algorithm?: string;
    direction?: string;
    key?: string;
    shift?: number;
  }): Promise<object> {
    if (!Object.hasOwn(ALGORITHMS, String(input.algorithm))) {
      return { error: 'Unknown algorithm.' };
    }
    const key = input.algorithm as AlgorithmKey_t;
    const decoding = input.direction === 'decode';
    const { encode, decode, digest } = ALGORITHMS[key];
    const run = decoding ? decode : (digest ?? encode);
    if (!run) {
      return { error: `${key} does not support ${decoding ? 'decode' : 'encode'}.` };
    }
    const text = String(input.text ?? '');
    this.key.set(key);
    this.direction.set(decoding ? 'decode' : 'encode');
    this.text.set(text);
    if (input.key !== undefined) this.secret.set(String(input.key));
    if (input.shift !== undefined) this.setShift(Number(input.shift));
    try {
      return { output: await run(text, this.options()) };
    } catch (error) {
      return { error: TOOLS_UI.en.encoder.error[errorCode(error, decoding)] };
    }
  }

  setShift(value: number): void {
    // Con el campo a medio escribir (vacío o «-») se mantiene el último valor.
    if (Number.isFinite(value)) this.shift.set(Math.trunc(value));
  }

  swap(): void {
    this.text.set(this.result().output);
    const { encode, decode } = this.algorithm();
    if (encode && decode) {
      this.direction.update((d) => (d === 'encode' ? 'decode' : 'encode'));
    }
  }
}
