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
import { CopyButtonComponent } from '../../shared/copy-button.component';
import { ToolShellComponent } from '../../shared/tool-shell.component';
import { CODE_UI } from '../code.i18n';
import { codeSection } from '../shared/code-section';
import { TextSourceComponent } from '../shared/text-source.component';
import {
  claimDate,
  type Jwt_t,
  JwtError,
  jwtStatus,
  keyKind,
  parseJwt,
  verifyJwt
} from './jwt';

const DATES = ['exp', 'nbf', 'iat', 'auth_time'];

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 31_557_600],
  ['month', 2_629_800],
  ['day', 86_400],
  ['hour', 3600],
  ['minute', 60],
  ['second', 1]
];

@Component({
  selector: 'nn-tool-jwt',
  imports: [ToolShellComponent, TextSourceComponent, CopyButtonComponent],
  template: `
    @let t = ui();
    <nn-tool-shell tool="code" [section]="section()">
      <div class="s-grid">
        <div class="s-col-5">
          <nn-text-source fieldId="jwt-input" [label]="t.input" [error]="error()" [(value)]="text"></nn-text-source>

          @if (token()) {
            <div class="signature">
              <h2 class="label">{{ t.signature }}</h2>
              <p class="note">{{ t.algorithm }} <code>{{ algorithm() }}</code></p>
              @switch (kind()) {
                @case ('none') { <p class="note note--error">{{ t.none }}</p> }
                @case ('unknown') { <p class="note">{{ t.unknown }}</p> }
                @default {
                  <label class="label" for="jwt-key">{{ kind() === 'secret' ? t.secret : t.publicKey }}</label>
                  <textarea id="jwt-key" class="input key" spellcheck="false" autocapitalize="off" autocomplete="off" aria-describedby="jwt-check"
                            [value]="key()" (input)="key.set($any($event.target).value)"></textarea>
                  @if (kind() === 'secret') {
                    <label class="check">
                      <input type="checkbox" [checked]="base64()" (change)="base64.set($any($event.target).checked)">
                      {{ t.base64 }}
                    </label>
                  }
                  <p id="jwt-check" class="verdict" role="status" [class.verdict--bad]="check() === 'invalid' || check() === 'badKey'">{{ t[check()] }}</p>
                }
              }
            </div>
          }
        </div>

        <div class="s-col-7">
          @if (token(); as jwt) {
            <p class="status" role="status" [class.status--bad]="status() === 'expired' || status() === 'early'">{{ t.status[status()] }}</p>
            <p class="note">{{ t.statusHelp }}</p>
            @if (claims().length) {
              <h2 class="label part">{{ t.claims }}</h2>
              <dl class="claims">
                @for (claim of claims(); track claim.name) {
                  <div>
                    <dt>{{ claim.label }}&ngsp;<code>{{ claim.name }}</code></dt>
                    <dd>{{ claim.value }}@if (claim.ago) { &ngsp;<span class="s-muted">({{ claim.ago }})</span> }</dd>
                  </div>
                }
              </dl>
            }
            @for (part of [{ name: t.header, json: jwt.headerJson }, { name: t.payload, json: jwt.payloadJson }]; track part.name) {
              <h2 class="label part">{{ part.name }}</h2>
              <pre class="json" tabindex="0" role="region" [attr.aria-label]="part.name">{{ part.json }}</pre>
              <nn-copy-button [text]="part.json"></nn-copy-button>
            }
          }
        </div>
      </div>
    </nn-tool-shell>
  `,
  styleUrls: ['../../shared/tools.scss', '../shared/code.scss'],
  styles: `
    nn-text-source { overflow-wrap: anywhere; }
    .signature { margin-top: 2rem; }
    .signature .note { margin: 0 0 1rem; }
    .key.input { min-height: 6rem; }
    .verdict { margin-top: 0.75rem; font-weight: 700; }
    .verdict--bad { color: var(--swiss-error); }
    .status { font-size: 1.5rem; font-weight: 700; }
    .status--bad { color: var(--swiss-error); }
    .part { margin-top: 2rem; }
    .claims { margin: 0; border-top: 2px solid var(--swiss-ink); }
    .claims div { display: grid; grid-template-columns: 13rem minmax(0, 1fr); gap: 0 1rem; padding: 0.5rem 0; border-bottom: 1px solid var(--swiss-rule); }
    .claims dt { font-weight: 700; }
    .claims dt code { color: var(--swiss-text); font-weight: 400; }
    .claims dd { margin: 0; overflow-wrap: anywhere; }
    .json { max-height: 24rem; margin: 0 0 1rem; padding: 0.75rem; overflow: auto; border: 1px solid var(--swiss-line); background: var(--swiss-paper); color: var(--swiss-ink); font-family: var(--swiss-mono); font-size: 0.875rem; white-space: pre-wrap; overflow-wrap: anywhere; }
    @media (max-width: 767.98px) { .claims div { grid-template-columns: minmax(0, 1fr); } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class JwtPage {
  private readonly i18n = inject(I18nService);
  readonly ui = computed(() => CODE_UI[this.i18n.lang()].jwt);
  readonly section = codeSection('jwt');

  readonly text = signal(this.ui().sample);
  /** La clave de ejemplo solo vale para el token de ejemplo. */
  readonly key = linkedSignal<string, string>({
    source: this.text,
    computation: (text, previous) => {
      const { sample, sampleKey } = this.ui();
      if (text === sample) return sampleKey;
      return previous && previous.value !== sampleKey ? previous.value : '';
    }
  });
  readonly base64 = signal(false);
  readonly check = signal<'valid' | 'invalid' | 'badKey' | 'noKey'>('noKey');

  private readonly parsed = computed<{
    token: Jwt_t | null;
    error: JwtError | null;
  }>(() => {
    if (!this.text().trim()) return { token: null, error: null };
    try {
      return { token: parseJwt(this.text()), error: null };
    } catch (error) {
      if (error instanceof JwtError) return { token: null, error };
      throw error;
    }
  });
  readonly token = computed(() => this.parsed().token);
  readonly error = computed(() => {
    const { error } = this.parsed();
    const t = this.ui();
    if (!error) return '';
    return error.part
      ? `${t.errors[error.code]} ${t.parts[error.part]}.`
      : t.errors[error.code];
  });
  readonly algorithm = computed(() =>
    String(this.token()?.header['alg'] ?? '—')
  );
  readonly kind = computed(() => {
    const token = this.token();
    return token ? keyKind(token) : 'unknown';
  });
  readonly status = computed(() => {
    const token = this.token();
    return token ? jwtStatus(token, Date.now()) : 'endless';
  });

  readonly claims = computed(() => {
    const payload = this.token()?.payload ?? {};
    return Object.entries(this.ui().names)
      .filter(([name]) => Object.hasOwn(payload, name))
      .map(([name, label]) => {
        const value = payload[name];
        const date = DATES.includes(name) ? claimDate(value) : null;
        const text = typeof value === 'string' ? value : JSON.stringify(value);
        return {
          name,
          label,
          value: date
            ? date.toLocaleString(this.i18n.lang(), {
                dateStyle: 'long',
                timeStyle: 'medium'
              })
            : text,
          ago: date ? this.relative(date) : ''
        };
      });
  });

  constructor() {
    effect((onCleanup) => {
      const token = this.token();
      const key = this.key();
      const base64 = this.base64();
      let current = true;
      onCleanup(() => {
        current = false;
      });
      if (
        !token ||
        !key.trim() ||
        !['secret', 'public'].includes(this.kind())
      ) {
        this.check.set('noKey');
        return;
      }
      verifyJwt(token, key, base64).then(
        (valid) => current && this.check.set(valid ? 'valid' : 'invalid'),
        () => current && this.check.set('badKey')
      );
    });
  }

  private relative(date: Date): string {
    const seconds = Math.round((date.getTime() - Date.now()) / 1000);
    const [unit, size] =
      UNITS.find(([, length]) => Math.abs(seconds) >= length) ?? UNITS[5];
    return new Intl.RelativeTimeFormat(this.i18n.lang(), {
      numeric: 'auto'
    }).format(Math.trunc(seconds / size), unit);
  }
}
