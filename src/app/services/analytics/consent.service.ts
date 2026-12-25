import { isPlatformBrowser } from '@angular/common';
import {
  DOCUMENT,
  Injectable,
  PLATFORM_ID,
  inject,
  signal
} from '@angular/core';

/** Lo que el visitante ha aceptado. Las cookies técnicas no necesitan permiso. */
export interface Consent_t {
  /** Google Analytics 4: visitas, eventos y rendimiento (analytics_storage). */
  analytics: boolean;
  /** Publicidad y remarketing de Google (ad_storage, ad_user_data, ad_personalization). */
  marketing: boolean;
}

interface StoredConsent_t extends Consent_t {
  v: number;
  /** Momento de la elección, en ms. */
  ts: number;
}

/**
 * Clave, versión y caducidad: el script en línea de src/index.html usa las
 * mismas para aplicar la elección antes de que arranque Google Tag Manager.
 * Si cambian las categorías, sube la versión y se volverá a preguntar.
 */
export const CONSENT_KEY = 'nn-consent';
export const CONSENT_VERSION = 1;
/** Se vuelve a preguntar al cabo de un año, como recomienda la AEPD (máx. 24 meses). */
export const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

/** Lo que define el script en línea de src/index.html. */
interface GoogleWindow_t {
  gtag?: (...args: unknown[]) => void;
  /** Descarga GTM con el permiso ya aplicado. Es null si ya está cargado. */
  nnLoadGtm?: ((choice: Consent_t) => void) | null;
  dataLayer?: unknown[];
}

/**
 * Consentimiento de cookies con Google Consent Mode v2, en su modo básico: GTM
 * no se descarga hasta que el visitante acepta. El estado por defecto (todo
 * denegado) y la carga de GTM están en src/index.html; este servicio guarda la
 * elección, carga GTM si hace falta y avisa a Google de los cambios.
 */
@Injectable({ providedIn: 'root' })
export class ConsentService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Elección guardada, o null si aún no ha elegido (se muestra el aviso). */
  readonly consent = signal<Consent_t | null>(null);
  /** El aviso está abierto: primera visita o desde "Preferencias de cookies". */
  readonly open = signal(false);
  /** El aviso se abrió desde el enlace del pie: muestra el detalle directamente. */
  readonly openDetails = signal(false);

  constructor() {
    if (!this.isBrowser) return;
    const stored = this.read();
    this.consent.set(stored);
    this.open.set(!stored);
  }

  get analyticsAllowed(): boolean {
    return this.consent()?.analytics ?? false;
  }

  acceptAll(): void {
    this.save({ analytics: true, marketing: true }, 'accept_all');
  }

  rejectAll(): void {
    this.save({ analytics: false, marketing: false }, 'reject_all');
  }

  saveChoice(choice: Consent_t): void {
    this.save(choice, 'custom');
  }

  /** Vuelve a abrir el aviso (enlace "Preferencias de cookies" del pie). */
  reopen(): void {
    this.openDetails.set(true);
    this.open.set(true);
  }

  private save(choice: Consent_t, method: string): void {
    const previous = this.consent();
    const stored: StoredConsent_t = {
      ...choice,
      v: CONSENT_VERSION,
      ts: Date.now()
    };
    try {
      this.document.defaultView?.localStorage.setItem(
        CONSENT_KEY,
        JSON.stringify(stored)
      );
    } catch {
      // Navegación privada o almacenamiento lleno: vale para esta visita.
    }
    this.consent.set(choice);
    this.open.set(false);
    this.openDetails.set(false);
    this.applyToGoogle(choice);
    if (previous?.analytics && !choice.analytics) this.deleteAnalyticsCookies();
    // GTM no se puede quitar de una página abierta: se vuelve a cargar sin él.
    if (
      (previous?.analytics || previous?.marketing) &&
      !choice.analytics &&
      !choice.marketing
    ) {
      this.document.location.reload();
      return;
    }

    // Evento para GTM: permite medir la tasa de aceptación y que los
    // activadores esperen a la elección ("consent_update").
    this.dataLayer()?.push({
      event: 'consent_update',
      consent_method: method,
      consent_analytics: choice.analytics ? 'granted' : 'denied',
      consent_marketing: choice.marketing ? 'granted' : 'denied'
    });
  }

  private applyToGoogle(choice: Consent_t): void {
    const { analytics, marketing } = choice;
    const w = this.googleWindow;
    if (w?.nnLoadGtm) {
      if (analytics || marketing) w.nnLoadGtm(choice);
      return;
    }
    const ads = marketing ? 'granted' : 'denied';
    w?.gtag?.('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: ads,
      ad_user_data: ads,
      ad_personalization: ads
    });
  }

  private read(): Consent_t | null {
    try {
      const raw = this.document.defaultView?.localStorage.getItem(CONSENT_KEY);
      const stored = raw ? (JSON.parse(raw) as StoredConsent_t) : null;
      if (
        stored?.v === CONSENT_VERSION &&
        Date.now() - stored.ts < CONSENT_MAX_AGE_MS
      ) {
        return { analytics: !!stored.analytics, marketing: !!stored.marketing };
      }
    } catch {
      // Valor corrupto: se vuelve a preguntar.
    }
    return null;
  }

  /**
   * Al retirar el permiso, borra las cookies que ya hubiera dejado Google
   * Analytics (_ga, _ga_<ID>, _gid, _gat...). github.io es un sufijo público,
   * así que las cookies están en el propio host, sin dominio padre.
   */
  private deleteAnalyticsCookies(): void {
    const host = this.document.location.hostname;
    for (const cookie of this.document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (!/^(_ga|_gid|_gat|_gcl)/.test(name)) continue;
      const expired = `${name}=; Max-Age=0; path=/`;
      this.document.cookie = expired;
      this.document.cookie = `${expired}; domain=${host}`;
      this.document.cookie = `${expired}; domain=.${host}`;
    }
  }

  private get googleWindow(): GoogleWindow_t | null {
    return this.document.defaultView as unknown as GoogleWindow_t | null;
  }

  private dataLayer(): unknown[] | undefined {
    const w = this.googleWindow;
    if (!w) return undefined;
    w.dataLayer ??= [];
    return w.dataLayer;
  }
}
