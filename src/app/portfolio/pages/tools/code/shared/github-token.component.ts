import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  model,
  output,
  signal
} from '@angular/core';

import { I18nService } from '@app/portfolio/i18n/i18n.service';
import {
  checkToken,
  GithubError,
  type GithubErrorCode_t
} from '../history/github';
import { forgetPrivate } from './github-cache';
import { GITHUB_TOKEN_UI } from './github-token.i18n';

const TOKEN_KEY = 'nn-github-token';

/** El que se guardó antes, aquí o en otra parte de la web. */
export function savedToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Los errores que se arreglan con un token, o con otro. */
const TOKEN_ERRORS: GithubErrorCode_t[] = [
  'notFound',
  'limit',
  'token',
  'noAccess',
  'forbidden'
];

/**
 * El token de GitHub, que comparten las herramientas que leen de ahí. Se comprueba
 * al pegarlo, para decir si vale y si llega a los repositorios privados.
 */
@Component({
  selector: 'nn-github-token',
  template: `
    @let t = ui();
    <details [open]="isOpen()" (toggle)="opened.set($any($event.target).open)">
      <summary>{{ heading() }}</summary>
      <p class="note">{{ help() }}</p>
      <ol>
        @for (step of t.steps; track step) {
          <li>{{ step }}</li>
        }
      </ol>
      <a class="s-link" [href]="links.detailed" target="_blank" rel="noopener">{{ t.create }}</a>
      <label class="label" for="github-token">{{ t.label }}</label>
      <div class="field">
        <input #field id="github-token" class="input input--mono" type="password" autocomplete="off" autocapitalize="off" spellcheck="false"
               aria-describedby="github-token-status github-token-note" [attr.aria-invalid]="status()?.isBad ? true : null"
               [value]="token()" (input)="write(field.value, $any($event).inputType)" (keydown.enter)="check()">
        <button type="button" class="s-btn" [disabled]="!token() || checking()" (click)="check()">{{ checking() ? t.checking : t.use }}</button>
        @if (token()) {
          <button type="button" class="s-btn s-btn--outline" (click)="write('')">{{ t.remove }}</button>
        }
      </div>
      <p id="github-token-status" class="status" role="status" [class.is-bad]="status()?.isBad">{{ status()?.text }}</p>
      <p class="note" id="github-token-note">{{ t.note }}</p>
      <p class="note">{{ t.classic }} <a [href]="links.classic" target="_blank" rel="noopener">{{ t.createClassic }}</a></p>
    </details>
  `,
  styleUrls: ['../../shared/tools.scss', './code.scss'],
  styles: `
    :host { display: block; max-width: 44rem; margin-top: 1rem; }
    summary { width: fit-content; padding: 0.5rem 0; font-weight: 700; cursor: pointer; }
    ol { margin: 1rem 0; padding-left: 1.5rem; }
    li { margin-bottom: 0.5rem; }
    .label { margin-top: 1.5rem; }
    .field { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .field .input { flex: 1 1 16rem; width: auto; }
    .status { min-height: 1.5rem; margin-top: 0.75rem; font-weight: 700; }
    .status.is-bad { color: var(--swiss-error); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class GithubTokenComponent {
  private readonly i18n = inject(I18nService);
  readonly heading = input.required<string>();
  /** Para qué sirve en esta herramienta. */
  readonly help = input.required<string>();
  /** El último error de la herramienta: si es cosa del token, esto se despliega. */
  readonly error = input<GithubErrorCode_t | null>(null);
  readonly token = model.required<string>();
  /** GitHub acepta el token. */
  readonly accepted = output<void>();

  readonly ui = computed(() => GITHUB_TOKEN_UI[this.i18n.lang()]);
  readonly opened = signal(false);
  readonly isOpen = computed(() => {
    const error = this.error();
    return this.opened() || (!!error && TOKEN_ERRORS.includes(error));
  });
  readonly checking = signal(false);
  readonly status = signal<{ text: string; isBad: boolean } | null>(null);

  readonly links = {
    detailed:
      'https://github.com/settings/personal-access-tokens/new?name=nonodev96.github.io&contents=read&expires_in=90',
    classic:
      'https://github.com/settings/tokens/new?description=nonodev96.github.io&scopes=repo'
  };

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Si se quita o se cambia en otra pestaña, aquí también.
      const follow = ({ key }: StorageEvent) => {
        if (key !== TOKEN_KEY && key !== null) return;
        this.token.set(savedToken());
        this.status.set(null);
      };
      window.addEventListener('storage', follow);
      destroyRef.onDestroy(() => window.removeEventListener('storage', follow));
    });
  }

  write(value: string, how = ''): void {
    // Al copiarlo se cuelan espacios y saltos de línea.
    const token = value.replace(/\s/g, '');
    this.token.set(token);
    this.status.set(null);
    this.checking.set(false);
    // Lo que se leyó con el anterior quizá no lo pueda ver el nuevo.
    void forgetPrivate();
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      // Dura lo que la página.
    }
    if (how === 'insertFromPaste') void this.check();
  }

  async check(): Promise<void> {
    const token = this.token();
    if (!token || this.checking()) return;
    const t = this.ui();
    this.checking.set(true);
    this.status.set(null);
    let text = t.accepted;
    let isBad = false;
    try {
      const repos = await checkToken(token);
      const kind = token.startsWith('github_pat_') ? 'detailed' : 'classic';
      if (repos) text = repos.count ? t.ready(repos.label) : t.publicOnly[kind];
    } catch (error) {
      if (!(error instanceof GithubError)) throw error;
      isBad = true;
      text = error.code === 'token' ? t.errors.token : t.network;
    }
    // Mientras tanto se ha cambiado por otro.
    if (token !== this.token()) return;
    this.checking.set(false);
    this.status.set({ text, isBad });
    if (!isBad) this.accepted.emit();
  }
}
