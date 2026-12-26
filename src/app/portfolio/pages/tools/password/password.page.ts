import {
  ChangeDetectionStrategy,
  Component,
  afterNextRender,
  computed,
  inject,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { pageTool } from '@app/services/webmcp/page-tool';
import { CopyButtonComponent } from '../shared/copy-button.component';
import { ToolShellComponent } from '../shared/tool-shell.component';
import { TOOLS_UI } from '../tools.i18n';
import {
  CHAR_SETS,
  type CharSet_t,
  charPools,
  entropyBits,
  generatePassword
} from './password';

@Component({
  selector: 'nn-tool-password',
  imports: [ToolShellComponent, CopyButtonComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="password">
      <div class="s-grid">
        <div class="s-col-7">
          <span class="label" id="password-label">{{ t.result }}</span>
          <output class="password" aria-labelledby="password-label" for="password-length">{{ password() }}</output>
          <p class="strength"><strong>{{ t.strength[strength()] }}</strong>, {{ entropy() }} {{ t.entropy }}</p>
          <div class="s-actions">
            <button type="button" class="s-btn" (click)="generate()">{{ t.generate }}</button>
            <nn-copy-button [text]="password()"></nn-copy-button>
          </div>
        </div>

        <div class="s-col-5 stack options-col">
          <div>
            <label class="label" for="password-length">{{ t.length }}: {{ length() }}</label>
            <input id="password-length" class="range" type="range" min="8" max="64" [value]="length()" (input)="setLength($any($event.target).valueAsNumber)">
          </div>
          <fieldset class="fieldset">
            <legend class="label">{{ t.sets }}</legend>
            @for (set of allSets; track set) {
              <label class="check"><input type="checkbox" [checked]="sets().includes(set)" [disabled]="sets().length === 1 && sets()[0] === set" (change)="toggle(set)">{{ t[set] }}</label>
            }
            <label class="check extra"><input type="checkbox" [checked]="avoidAmbiguous()" (change)="setAvoid($any($event.target).checked)">{{ t.ambiguous }}</label>
          </fieldset>
        </div>
      </div>
    </nn-tool-shell>
  `,
  styleUrl: '../shared/tools.scss',
  styles: `
    .password { display: block; min-height: 5.5rem; padding: 1.25rem 0; border-top: 2px solid var(--swiss-ink); border-bottom: 1px solid var(--swiss-rule); font-family: var(--swiss-mono); font-size: clamp(1.25rem, 3vw, 1.75rem); line-height: 1.6; overflow-wrap: anywhere; }
    .strength { margin: 1rem 0 2rem; }
    .range { width: 100%; accent-color: var(--swiss-ink); }
    .extra { margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--swiss-rule); }
    @media (max-width: 767.98px) { .options-col { margin-top: 2rem; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PasswordPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => TOOLS_UI[this.i18n.lang()].password);
  readonly allSets = Object.keys(CHAR_SETS) as CharSet_t[];

  readonly length = signal(20);
  readonly sets = signal<CharSet_t[]>(this.allSets);
  readonly avoidAmbiguous = signal(false);
  readonly password = signal('');

  private readonly pools = computed(() =>
    charPools(this.sets(), this.avoidAmbiguous())
  );
  readonly entropy = computed(() => entropyBits(this.length(), this.pools()));
  readonly strength = computed(() =>
    this.entropy() < 60 ? 'weak' : this.entropy() < 90 ? 'good' : 'strong'
  );

  constructor() {
    // Nunca al pre-renderizar: quedaría la misma contraseña escrita en el HTML.
    afterNextRender(() => this.generate());
    pageTool({
      name: 'generate_password',
      description:
        'Generate a random password on this page with the given options. The password is only shown on the page, for the person to copy: it is not returned.',
      inputSchema: {
        type: 'object',
        properties: {
          length: { type: 'integer', minimum: 8, maximum: 64 },
          characters: {
            type: 'array',
            items: { type: 'string', enum: this.allSets },
            minItems: 1,
            description: 'Kinds of characters to use. All of them by default.'
          },
          avoidAmbiguous: {
            type: 'boolean',
            description: 'Leave out characters that look alike, such as l, 1, O and 0.'
          }
        }
      },
      execute: (input: {
        length?: number;
        characters?: string[];
        avoidAmbiguous?: boolean;
      }) => {
        const length = Math.round(Number(input.length ?? this.length()));
        if (!(length >= 8 && length <= 64)) {
          return { error: 'length must be between 8 and 64.' };
        }
        const sets = this.allSets.filter(
          (set) => !input.characters || input.characters.includes(set)
        );
        if (!sets.length) {
          return { error: `characters must be some of: ${this.allSets.join(', ')}.` };
        }
        this.length.set(length);
        this.sets.set(sets);
        this.avoidAmbiguous.set(Boolean(input.avoidAmbiguous));
        this.generate();
        // La contraseña no sale de la página: el agente no la necesita.
        return {
          generated: true,
          length,
          characters: sets,
          entropyBits: this.entropy(),
          strength: this.strength()
        };
      }
    });
  }

  generate(): void {
    this.password.set(generatePassword(this.length(), this.pools()));
  }

  setLength(length: number): void {
    this.length.set(length);
    this.generate();
  }

  toggle(set: CharSet_t): void {
    this.sets.update((sets) =>
      this.allSets.filter((s) => (s === set ? !sets.includes(s) : sets.includes(s)))
    );
    this.generate();
  }

  setAvoid(avoid: boolean): void {
    this.avoidAmbiguous.set(avoid);
    this.generate();
  }
}
