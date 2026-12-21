import type { Lang_t } from '@app/portfolio/i18n/lang';

export interface CookieRow_t {
  name: string;
  provider: string;
  purpose: string;
  duration: string;
}

export interface CookieCategory_t {
  key: 'necessary' | 'analytics' | 'marketing';
  title: string;
  text: string;
  cookies: CookieRow_t[];
}

const es = {
  title: 'Cookies y analítica',
  intro:
    'Uso Google Analytics, a través de Google Tag Manager, para saber qué páginas se leen, desde dónde llegan las visitas y cómo de rápido carga la web. No se guarda nada hasta que elijas. Puedes cambiar de opinión cuando quieras desde «Preferencias de cookies», al pie de cada página.',
  accept: 'Aceptar todo',
  reject: 'Rechazar',
  customize: 'Configurar',
  save: 'Guardar selección',
  close: 'Cerrar',
  alwaysOn: 'Siempre activas',
  table: {
    name: 'Nombre',
    provider: 'Proveedor',
    purpose: 'Finalidad',
    duration: 'Duración'
  },
  details: 'Detalle de cookies',
  more: 'Si rechazas, Google solo recibe avisos anónimos sin cookies ni identificadores (Consent Mode v2), que sirven para estimar visitas de forma agregada. Los datos los trata Google Ireland Ltd.',
  privacyLink: 'Política de privacidad de Google',
  categories: [
    {
      key: 'necessary',
      title: 'Necesarias',
      text: 'Recuerdan tu elección sobre las cookies. No se pueden desactivar y no identifican a nadie.',
      cookies: [
        {
          name: 'nn-consent (localStorage)',
          provider: 'nonodev96.github.io',
          purpose: 'Guarda tu elección de cookies',
          duration: '12 meses'
        }
      ]
    },
    {
      key: 'analytics',
      title: 'Analítica',
      text: 'Estadísticas de uso: páginas vistas, tiempo de lectura, scroll, clics en enlaces externos y descargas del CV, idioma, dispositivo, país aproximado y rendimiento (Core Web Vitals).',
      cookies: [
        {
          name: '_ga',
          provider: 'Google Analytics',
          purpose: 'Distingue visitantes únicos con un identificador aleatorio',
          duration: '2 años'
        },
        {
          name: '_ga_<ID>',
          provider: 'Google Analytics',
          purpose: 'Mantiene el estado de la sesión',
          duration: '2 años'
        }
      ]
    },
    {
      key: 'marketing',
      title: 'Publicidad',
      text: 'Permite a Google usar los datos para medir campañas y para publicidad personalizada (Google Signals). Esta web no muestra anuncios.',
      cookies: [
        {
          name: '_gcl_au',
          provider: 'Google Ads',
          purpose: 'Mide conversiones de campañas',
          duration: '3 meses'
        }
      ]
    }
  ] satisfies CookieCategory_t[]
};

const en: typeof es = {
  title: 'Cookies and analytics',
  intro:
    'I use Google Analytics, through Google Tag Manager, to learn which pages are read, where visits come from and how fast the site loads. Nothing is stored until you choose. You can change your mind at any time from “Cookie preferences” at the bottom of every page.',
  accept: 'Accept all',
  reject: 'Reject',
  customize: 'Customise',
  save: 'Save selection',
  close: 'Close',
  alwaysOn: 'Always on',
  table: {
    name: 'Name',
    provider: 'Provider',
    purpose: 'Purpose',
    duration: 'Duration'
  },
  details: 'Cookie details',
  more: 'If you reject, Google only receives anonymous pings without cookies or identifiers (Consent Mode v2), used to estimate visits in aggregate. Data is processed by Google Ireland Ltd.',
  privacyLink: 'Google privacy policy',
  categories: [
    {
      key: 'necessary',
      title: 'Necessary',
      text: 'Remember your cookie choice. They cannot be turned off and do not identify anyone.',
      cookies: [
        {
          name: 'nn-consent (localStorage)',
          provider: 'nonodev96.github.io',
          purpose: 'Stores your cookie choice',
          duration: '12 months'
        }
      ]
    },
    {
      key: 'analytics',
      title: 'Analytics',
      text: 'Usage statistics: page views, reading time, scroll, clicks on external links and CV downloads, language, device, approximate country and performance (Core Web Vitals).',
      cookies: [
        {
          name: '_ga',
          provider: 'Google Analytics',
          purpose: 'Tells unique visitors apart with a random identifier',
          duration: '2 years'
        },
        {
          name: '_ga_<ID>',
          provider: 'Google Analytics',
          purpose: 'Keeps the session state',
          duration: '2 years'
        }
      ]
    },
    {
      key: 'marketing',
      title: 'Advertising',
      text: 'Lets Google use the data to measure campaigns and for personalised advertising (Google Signals). This site shows no ads.',
      cookies: [
        {
          name: '_gcl_au',
          provider: 'Google Ads',
          purpose: 'Measures campaign conversions',
          duration: '3 months'
        }
      ]
    }
  ]
};

export const COOKIE_TEXT: Record<Lang_t, typeof es> = { es, en };

/** Texto del enlace del pie que vuelve a abrir el aviso. */
export const COOKIE_LINK: Record<Lang_t, string> = {
  es: 'Preferencias de cookies',
  en: 'Cookie preferences'
};
