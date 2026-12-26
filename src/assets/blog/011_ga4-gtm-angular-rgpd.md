---
postId: 011
filename: "011_ga4-gtm-angular-rgpd.md"
layout: "post"
title: "Google Analytics 4 y Google Tag Manager en Angular, cumpliendo el RGPD"
cover: "/assets/development/cover.png"
slug: "google-analytics-tag-manager-angular-rgpd"
chips:
  - label: "2026-12-21"
    icon: "pi pi-calendar"
  - label: "29 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - Angular
  - Analytics
  - Privacy
keywords:
  - Google Analytics 4
  - Google Tag Manager
  - Consent Mode v2
  - RGPD
  - LSSI
  - Angular
  - SPA
summary: "Cómo mido esta web con Google Analytics 4 y Google Tag Manager sin saltarme el RGPD. Qué es cada pieza (propiedad, flujo, evento, contenedor, etiqueta, activador, variable, dataLayer), por qué una SPA de Angular necesita páginas vistas virtuales, cómo montar Consent Mode v2 y un aviso de cookies propio, y cómo configurar GTM y GA4 paso a paso y comprobar que todo funciona."
description: "Cómo medir una web de Angular con Google Analytics 4 y Tag Manager cumpliendo el RGPD: dataLayer, páginas virtuales, Consent Mode v2 y aviso de cookies."
updated: "2026-12-26"
---

Poner Google Analytics en una web parece cosa de copiar un `<script>` y olvidarse. En una aplicación de Angular, y viviendo en la Unión Europea, ese atajo falla por dos lados a la vez:

1. **Mide mal.** Angular es una SPA (_single page application_): el navegador carga el HTML una sola vez y después el router cambia de página sin recargar. El fragmento de Google solo ve esa primera carga, así que las visitas a `/blog` o a un artículo no aparecen, o aparecen con el título de la página anterior.
2. **Incumple la ley.** El fragmento por defecto guarda las cookies `_ga` nada más abrir la página, antes de que el visitante haya dicho nada. En España eso choca con el artículo 22.2 de la LSSI y con el RGPD.

En esta entrada cuento cómo lo he resuelto en esta misma web, con el código real. Primero explico qué es cada pieza de Google Analytics 4 (GA4) y de Google Tag Manager (GTM), después lo que exige la normativa, y luego la implementación en Angular y la configuración de GTM y GA4 paso a paso.

> **Aviso.** No soy abogado. Esto es lo que yo he aplicado leyendo las guías de la AEPD y la documentación de Google. Si tu web tiene un negocio detrás, que lo revise alguien que sepa de protección de datos.

## 1. Las piezas: GA4 y GTM

### 1.1 Google Analytics 4

GA4 es la herramienta que **guarda y analiza** los datos. Su modelo es muy simple: todo es un **evento** con **parámetros**.

| Concepto | Qué es | En esta web |
| --- | --- | --- |
| Cuenta | El contenedor de más alto nivel, normalmente una por empresa o persona. | Una cuenta personal. |
| Propiedad | Un conjunto de datos con sus informes, su zona horaria y su moneda. | La propiedad de nonodev96.github.io. |
| Flujo de datos | La fuente de los datos: una web, una app de Android o una de iOS. Cada flujo web tiene un **ID de medición** `G-XXXXXXXXXX`. | Un flujo web con `G-9G5X87TVTJ`. |
| Evento | Algo que pasa: `page_view`, `scroll`, `file_download`… | `page_view`, `article_read`, `web_vitals`… |
| Parámetro | Un dato que acompaña al evento: `page_title`, `link_url`… | `page_type`, `article_slug`… |
| Dimensión / métrica personalizada | Un parámetro "registrado" para que salga en los informes. Sin registrar, llega pero no lo ves. | `page_type`, `engaged_time_sec`… |
| Propiedad de usuario | Un dato del visitante, no de un evento concreto. | `color_scheme`, `viewport_class`… |
| Medición mejorada | Eventos que GA4 recoge solo, sin código: páginas vistas, scroll, clics salientes, búsquedas, descargas, vídeos y formularios. | La mayoría desactivados (ver más abajo). |

GA4 tiene dos tipos de eventos que conviene distinguir:

- **Recogidos automáticamente** o por la **medición mejorada**, con nombres fijos (`page_view`, `scroll`, `click`, `file_download`…).
- **Personalizados**, los que envías tú. Google publica una lista de [eventos recomendados](https://support.google.com/analytics/answer/9267735) (`search`, `select_content`, `login`…): si lo que mides encaja, usa ese nombre y esos parámetros, porque algunos informes ya los entienden.

Los nombres de eventos y parámetros van en `snake_case`, distinguen mayúsculas y minúsculas y tienen un máximo de 40 caracteres. Los valores de texto se cortan a 100 caracteres, salvo `page_location`, `page_title` y `page_referrer`, que admiten más.

### 1.2 Google Tag Manager

GTM no guarda datos. Es un **gestor de etiquetas**: un script que cargas una vez en la web y que, según reglas que configuras desde su interfaz, inyecta otros scripts (GA4, Google Ads, un píxel…). Así puedes cambiar qué se mide sin desplegar la web.

| Concepto | Qué es | Ejemplo |
| --- | --- | --- |
| Contenedor | El script `GTM-XXXXXXX` y toda su configuración. | `GTM-MS4QGRW7` |
| Etiqueta (_tag_) | El código que se ejecuta: "envía un evento a GA4". | `GA4 - page_view (SPA)` |
| Activador (_trigger_) | Cuándo se ejecuta la etiqueta. | "Cuando en el dataLayer llegue `virtual_page_view`". |
| Variable | Un valor que se lee en el momento de disparar: de la URL, del DOM o del dataLayer. | `{{DLV - page_title}}` |
| dataLayer | Un array global (`window.dataLayer`) donde la web empuja objetos. Es la **única** comunicación entre tu código y GTM. | `dataLayer.push({ event: 'search', search_term: 'gan' })` |
| Espacio de trabajo, versión | Los cambios se hacen en un borrador, se prueban en vista previa y se publican como una versión numerada. Puedes volver a una anterior. | |

El flujo completo es este:

```mermaid
sequenceDiagram
    participant A as Angular
    participant D as dataLayer
    participant G as GTM
    participant GA as GA4
    A->>D: push({ event: 'virtual_page_view', page_title, ... })
    D->>G: GTM ve el evento
    G->>G: ¿Algún activador coincide? ¿Hay consentimiento?
    G->>GA: Etiqueta de evento de GA4: page_view con sus parámetros
```

### 1.3 ¿Por qué GTM y no `gtag.js` directamente?

Se puede cargar GA4 sin GTM, con `gtag.js`, y para una web pequeña es perfectamente válido. Yo uso GTM porque:

- El código de Angular **no sabe nada de GA4**: solo empuja eventos al `dataLayer`. Si mañana quiero mandar esos eventos a otra herramienta, lo cambio en GTM.
- Puedo añadir o quitar parámetros, renombrar eventos o cambiar el ID de medición sin volver a compilar.
- La vista previa de GTM (Tag Assistant) enseña qué etiquetas se han disparado, con qué valores y con qué estado de consentimiento.

La contrapartida es que GTM es una capa más que hay que entender y que el contenedor también hay que versionarlo. En este repositorio está exportado en `docs/gtm-contenedor.json`.

## 2. Lo que exige la ley

### 2.1 LSSI, RGPD y la guía de la AEPD

En España las cookies las regula el **artículo 22.2 de la LSSI** (la trasposición de la directiva _ePrivacy_), y el consentimiento se interpreta con los criterios del **RGPD**. La [guía sobre el uso de cookies de la AEPD](https://www.aepd.es/guias/guia-cookies.pdf), actualizada en 2023 para seguir las directrices del Comité Europeo de Protección de Datos, lo concreta así:

- Las cookies **técnicas** (las que hacen falta para que la web funcione, como recordar la elección de cookies o el idioma) no necesitan consentimiento.
- Las de **análisis** y **publicidad** de terceros sí, y **antes** de instalarse. "Si sigues navegando aceptas" no vale.
- **Rechazar debe ser tan fácil como aceptar**: el botón de rechazar va en la primera capa, con el mismo tamaño y aspecto que el de aceptar.
- El consentimiento es **granular**: el visitante puede aceptar análisis y no publicidad.
- Hay que **informar** de qué cookies hay, de quién son, para qué sirven y cuánto duran.
- El visitante puede **retirar** el consentimiento en cualquier momento y tiene que ser igual de fácil que darlo. Un enlace permanente en el pie cumple.
- La AEPD recomienda volver a preguntar al cabo de un tiempo; como máximo, **24 meses**.

### 2.2 ¿Y no hay analítica exenta de consentimiento?

Sí, pero Google Analytics no entra. En 2024 la AEPD publicó una [guía sobre herramientas de medición de audiencia](https://www.aepd.es/guias/guia-cookies-analiticas-externas.pdf) que exime del consentimiento a la analítica que cumple todo esto: solo mide la audiencia de ese sitio y en nombre de ese editor, produce estadísticas anónimas, no cruza los datos con otros tratamientos ni los cede, no permite seguir a la persona entre sitios y el proveedor no los reutiliza. GA4 usa los datos también para fines propios de Google, así que **necesita consentimiento**. Herramientas como Matomo autoalojado o Plausible sí pueden encajar en la exención si se configuran bien.

### 2.3 Transferencias a Estados Unidos

Los datos de GA4 los trata Google LLC, en EE. UU. Entre 2022 y 2023 varias autoridades europeas (Austria, Francia, Italia) declararon ilegal el uso de Universal Analytics por esas transferencias. Desde julio de 2023 hay una decisión de adecuación, el **Marco de Privacidad de Datos UE-EE. UU.** (_Data Privacy Framework_), y Google está adherido. El Tribunal General de la UE la confirmó en septiembre de 2025 (asunto _Latombe_), pero hay un recurso pendiente ante el Tribunal de Justicia. Hoy las transferencias son legales; conviene seguir el tema y mencionarlo en la política de privacidad.

### 2.4 Lo que hace GA4 por su cuenta

Algunas cosas ya vienen de serie y ayudan:

- GA4 **no registra ni guarda direcciones IP** de visitantes de la UE. La usa para calcular la ubicación aproximada y la descarta.
- Los datos se recogen en servidores de la UE antes de enviarse a los centros de datos de Google.
- Puedes elegir cuánto tiempo se guardan los datos a nivel de evento y desactivar Google Signals, los datos granulares de ubicación y dispositivo y la personalización de anuncios (sección 6).

## 3. Consent Mode v2: la pieza que conecta el aviso con Google

Consent Mode es la API con la que la web le dice a las etiquetas de Google qué ha aceptado el visitante. Las etiquetas de Google (GA4, Ads, Floodlight) lo leen solas y se comportan en consecuencia. Tiene estos tipos de consentimiento:

| Tipo | Controla | Aquí |
| --- | --- | --- |
| `analytics_storage` | Cookies de analítica (`_ga`, `_ga_<ID>`). | Casilla "Analítica". |
| `ad_storage` | Cookies de publicidad (`_gcl_au`…). | Casilla "Publicidad". |
| `ad_user_data` | Permiso para enviar datos del usuario a Google con fines publicitarios. _Nuevo en v2._ | Igual que `ad_storage`. |
| `ad_personalization` | Permiso para usar los datos en remarketing y anuncios personalizados. _Nuevo en v2._ | Igual que `ad_storage`. |
| `functionality_storage` | Almacenamiento para que la web funcione (idioma…). | Siempre concedido. |
| `personalization_storage` | Personalización (recomendaciones…). | No se usa. |
| `security_storage` | Seguridad (autenticación, fraude). | Siempre concedido. |

La "v2" son los dos tipos nuevos, `ad_user_data` y `ad_personalization`. Desde marzo de 2024 Google los exige para usar sus funciones de publicidad con tráfico del Espacio Económico Europeo. Aunque no hagas publicidad, conviene enviarlos para que el estado sea completo y coherente.

Se usa con dos comandos:

```js
// 1. Antes de cargar nada: el estado por defecto.
gtag('consent', 'default', { analytics_storage: 'denied', /* ... */ });

// 2. Cuando el visitante elige (y en cada visita, si ya eligió).
gtag('consent', 'update', { analytics_storage: 'granted', /* ... */ });
```

### 3.1 Modo básico y modo avanzado

Hay dos formas de aplicarlo y la diferencia importa:

| | Modo básico | Modo avanzado |
| --- | --- | --- |
| Antes de elegir | Las etiquetas de Google **no se cargan**. | Las etiquetas se cargan con todo denegado. |
| Si rechaza | No se envía nada a Google. | Se envían _pings_ **sin cookies**: marca de tiempo, user agent, referrer, el estado del consentimiento y un número aleatorio por página. |
| Si acepta | Medición completa. | Medición completa. |
| Modelado en GA4 | No hay datos para modelar. | GA4 estima las visitas de quien rechazó (con tráfico suficiente). |

El modo avanzado **no guarda cookies** sin consentimiento, pero sí envía peticiones a Google desde el navegador del visitante, y estas llevan su IP. Hay debate sobre si eso necesita también consentimiento según la LSSI. El modo básico es la opción conservadora; el avanzado da mejores datos. **El código de este artículo es el del modo básico**: GTM no se descarga hasta que el visitante acepta, así que sin permiso no sale ni una petición hacia Google. Pasar al avanzado es cambiar una línea, y lo explico al final de la sección 4.1.

> **Esta web usa el modo avanzado**, para que GA4 pueda estimar también las visitas de quien rechaza las cookies. El artículo explica el básico porque es el punto de partida más prudente; el cambio al avanzado está al final de la sección 4.1.

## 4. La implementación en Angular

El reparto queda así:

| Pieza | Dónde | Qué hace |
| --- | --- | --- |
| Consentimiento por defecto y carga de GTM | `src/index.html` | Lo primero que se ejecuta, antes de Angular. Solo descarga GTM con permiso. |
| `ConsentService` | `src/app/services/analytics/` | Guarda la elección, carga GTM al aceptar y llama a `consent update`. |
| Aviso de cookies | `src/app/components/cookie-consent/` | La interfaz: aceptar, rechazar, configurar. |
| `AnalyticsService` | `src/app/services/analytics/` | Páginas vistas de la SPA y eventos al `dataLayer`. |

### 4.1 `index.html`: el consentimiento va antes que GTM

El orden es lo más importante de todo. El `consent default` tiene que estar en el `dataLayer` **antes** de que GTM procese cualquier etiqueta; si no, la etiqueta de GA4 puede dispararse con el estado por defecto de Google, que es "concedido".

Por eso no lo pongo en un servicio de Angular, que arranca cientos de milisegundos después, sino en un `<script>` en línea en el `<head>`:

```html
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}

  // 1. Todo denegado hasta que el visitante elija.
  gtag('consent', 'default', {
    analytics_storage: 'denied',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', false);
  gtag('js', new Date());

  // 2. Descarga GTM con el permiso ya aplicado. Solo se llama si el
  //    visitante acepta: aquí, si ya lo hizo en otra visita, o desde
  //    ConsentService en cuanto lo hace.
  window.nnLoadGtm = (function (position) {
    return function (choice) {
      window.nnLoadGtm = null; // Una sola vez.
      // Los eventos de la página actual esperan en el dataLayer: el permiso
      // y el arranque van delante, para que se midan con él.
      var waiting = dataLayer.splice(position);
      var ads = choice.marketing ? 'granted' : 'denied';
      gtag('consent', 'update', {
        analytics_storage: choice.analytics ? 'granted' : 'denied',
        ad_storage: ads,
        ad_user_data: ads,
        ad_personalization: ads
      });
      // 3. Arranque de GTM (lo mismo que hace el fragmento oficial).
      dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      dataLayer.push.apply(dataLayer, waiting);
      var script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-XXXXXXX';
      document.head.appendChild(script);
    };
  })(dataLayer.length);

  // 4. Si ya aceptó en otra visita, GTM se carga ya y la primera página
  //    se mide con su consentimiento real.
  try {
    var c = JSON.parse(localStorage.getItem('nn-consent') || 'null');
    if (c && c.v === 1 && Date.now() - c.ts < 365 * 864e5 && (c.analytics || c.marketing)) {
      nnLoadGtm(c);
    }
  } catch (e) {}
</script>
```

Detalles que no son obvios:

- **`function gtag(){dataLayer.push(arguments);}`** tiene que empujar `arguments`, no un array. GTM distingue los comandos de `gtag` (que llegan como objeto `Arguments`) de los eventos normales; con `[...arguments]` el consentimiento se ignora sin dar ningún error.
- **No hay `<script src="…gtm.js">` en el HTML.** Es lo que hace que el modo sea el básico: GTM lo crea `nnLoadGtm()` solo cuando hay permiso. Sin él, el navegador no hace ninguna petición a Google.
- **`dataLayer.splice(position)`**: Angular puede empujar eventos (la primera página vista, por ejemplo) antes de que el visitante pulse _Aceptar_. Se apartan, se pone delante el `consent update` y el arranque de GTM, y se vuelven a añadir. Así GTM los procesa ya con el permiso y la página en la que se acepta también se mide.
- **`wait_for_update: 500`** le dice a las etiquetas que esperen hasta medio segundo a un `consent update` antes de disparar. Es útil cuando el aviso lo carga un script externo. Aquí el `update` siempre va antes de GTM, así que apenas actúa, pero no estorba.
- **`ads_data_redaction: true`** hace que, con `ad_storage` denegado, se eliminen de las peticiones los identificadores de clics de anuncios (`gclid`, `dclid`).
- **`url_passthrough: false`**: si fuera `true`, Google añadiría esos identificadores a las URL internas para no perderlos sin cookies. No hago publicidad, así que no lo quiero.
- **`gtm.start` y `event: 'gtm.js'`** son el evento con el que arranca el contenedor. Si cargas `gtm.js` sin él, no se dispara ningún activador de "Todas las páginas".
- El `try/catch` cubre el `localStorage` bloqueado (algunos modos privados) o un valor corrupto. En ese caso GTM no se carga hasta que el visitante acepte en el aviso.
- La clave (`nn-consent`), la versión (`1`) y la caducidad (12 meses) tienen que ser las mismas que en `ConsentService`. Es la única duplicación del sistema y está comentada en los dos sitios.

Con **SSR o prerenderizado** (esta web prerenderiza todas las rutas) este script va dentro del HTML generado, así que funciona igual que en una SPA normal. Lo que sí hay que vigilar es que ningún servicio toque `window`, `document.cookie` o `localStorage` en el servidor.

El `<noscript>` de GTM, el `<iframe>` que va justo después de `<body>`, **no se pone** en el modo básico: sin JavaScript no hay aviso de cookies, y ese `iframe` cargaría GTM sin permiso.

**Para pasar al modo avanzado** basta con llamar siempre a `nnLoadGtm()` al final del script, con la elección guardada o, si no la hay, con todo denegado:

```js
var choice = { analytics: false, marketing: false };
try {
  var c = JSON.parse(localStorage.getItem('nn-consent') || 'null');
  if (c && c.v === 1 && Date.now() - c.ts < 365 * 864e5) choice = c;
} catch (e) {}
nnLoadGtm(choice);
```

GTM se carga entonces en todas las visitas, no guarda cookies sin permiso y envía los avisos sin cookies de la tabla de la sección 3.1. Es lo que hace esta web.

### 4.2 `ConsentService`: guardar la elección y avisar a Google

El servicio guarda la elección en `localStorage` (no en una cookie: no hace falta enviarla al servidor), la expone como _signal_ para el aviso y, en cada cambio, llama a `consent update`:

```ts
export const CONSENT_KEY = 'nn-consent';
export const CONSENT_VERSION = 1;
export const CONSENT_MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000;

export interface Consent_t {
  analytics: boolean;
  marketing: boolean;
}

@Injectable({ providedIn: 'root' })
export class ConsentService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  /** null: aún no ha elegido, se muestra el aviso. */
  readonly consent = signal<Consent_t | null>(null);
  readonly open = signal(false);

  constructor() {
    if (!this.isBrowser) return; // En SSR no hay localStorage.
    const stored = this.read();
    this.consent.set(stored);
    this.open.set(!stored);
  }

  acceptAll() { this.save({ analytics: true, marketing: true }, 'accept_all'); }
  rejectAll() { this.save({ analytics: false, marketing: false }, 'reject_all'); }
  saveChoice(choice: Consent_t) { this.save(choice, 'custom'); }

  private save(choice: Consent_t, method: string): void {
    const previous = this.consent();
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ ...choice, v: CONSENT_VERSION, ts: Date.now() })
    );
    this.consent.set(choice);
    this.open.set(false);

    const ads = choice.marketing ? 'granted' : 'denied';
    if (window.nnLoadGtm) {
      // GTM aún no está: se descarga ahora, ya con el permiso (sección 4.1).
      if (choice.analytics || choice.marketing) window.nnLoadGtm(choice);
    } else {
      window.gtag?.('consent', 'update', {
        analytics_storage: choice.analytics ? 'granted' : 'denied',
        ad_storage: ads,
        ad_user_data: ads,
        ad_personalization: ads
      });
    }

    // Retirar el consentimiento también borra lo que ya hubiera.
    if (previous?.analytics && !choice.analytics) this.deleteAnalyticsCookies();

    // GTM no se puede quitar de una página abierta: se recarga sin él.
    if ((previous?.analytics || previous?.marketing) && !choice.analytics && !choice.marketing) {
      this.document.location.reload();
      return;
    }

    window.dataLayer.push({
      event: 'consent_update',
      consent_method: method,
      consent_analytics: choice.analytics ? 'granted' : 'denied',
      consent_marketing: ads
    });
  }
}
```

(He quitado algún `try/catch` y la comprobación de SSR para que se lea mejor; el código completo está en el repositorio.)

Cuatro decisiones de diseño:

1. **La versión.** Si algún día añado una categoría (por ejemplo, vídeos de YouTube), subo `CONSENT_VERSION` y todo el mundo vuelve a ver el aviso, porque su elección antigua ya no vale.
2. **Borrar las cookies al retirar el consentimiento.** Consent Mode impide que se creen cookies nuevas, pero no borra las que ya existen. El servicio recorre `document.cookie` y caduca las que empiezan por `_ga`, `_gid`, `_gat` y `_gcl`:

   ```ts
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
   ```

   Una cookie solo se borra con el mismo `domain` y `path` con que se creó, de ahí los tres intentos. En `github.io`, que es un sufijo público, las cookies quedan en el propio host.
3. **Recargar al retirarlo todo.** En el modo básico, quien rechaza no debe tener GTM en la página. Si lo retira después de haberlo aceptado, GTM ya está cargado y no hay forma de descargarlo, así que se recarga la página y el script de `index.html` ya no lo carga. En el modo avanzado esto sobra: el `consent update` basta.
4. **El evento `consent_update`.** Sirve para medir la tasa de aceptación y como activador en GTM si alguna etiqueta tiene que esperar a la elección.

### 4.3 El aviso de cookies

El aviso es un componente de Angular normal. Lo que lo hace cumplir la guía de la AEPD no es el código, sino el diseño:

- **Primera capa** con un texto corto y tres botones: _Rechazar_, _Aceptar_ y _Configurar_. Rechazar y aceptar tienen el mismo estilo.
- **Segunda capa** con las categorías (_Necesarias_, siempre activas; _Analítica_; _Publicidad_), un interruptor por categoría desmarcado por defecto, y una tabla desplegable con cada cookie: nombre, proveedor, finalidad y duración.
- Un botón **"Preferencias de cookies"** en el pie de todas las páginas que vuelve a abrir el aviso directamente en la segunda capa.
- No bloquea la web (`aria-modal="false"`): se puede leer sin elegir, y mientras tanto no se guarda nada.

```html
@if (consent.open()) {
  <section class="cc" role="dialog" aria-modal="false" aria-labelledby="cc-title">
    <h2 id="cc-title">{{ txt.title }}</h2>
    <p>{{ txt.intro }}</p>

    @if (showDetails()) {
      <!-- categorías con interruptores y tabla de cookies -->
    }

    <div class="cc__actions">
      <button type="button" class="cc__btn" (click)="reject()">{{ txt.reject }}</button>
      <button type="button" class="cc__btn" (click)="accept()">{{ txt.accept }}</button>
      @if (showDetails()) {
        <button type="button" class="cc__btn cc__btn--outline" (click)="save()">{{ txt.save }}</button>
      } @else {
        <button type="button" class="cc__btn cc__btn--link" (click)="toggleDetails()">{{ txt.customize }}</button>
      }
    </div>
  </section>
}
```

La tabla de cookies que enseña el aviso:

| Cookie | Proveedor | Finalidad | Duración |
| --- | --- | --- | --- |
| `nn-consent` (localStorage) | Esta web | Recordar tu elección. | 12 meses |
| `_ga` | Google | Distinguir visitantes. | 2 años |
| `_ga_<ID>` | Google | Mantener el estado de la sesión. | 2 años |
| `_gcl_au` | Google | Conversiones de anuncios (solo con "Publicidad"). | 3 meses |

### 4.4 `AnalyticsService`: las páginas vistas de una SPA

Este es el problema de medición del principio. GA4 tiene en la medición mejorada una opción, _Cambios de página basados en eventos del historial del navegador_, que escucha `history.pushState` y envía un `page_view`. Funciona a medias: se dispara cuando cambia la URL, **antes** de que Angular haya puesto el título nuevo, y cuenta como página nueva cambiar solo un parámetro o el `#ancla`.

La solución es desactivar esa opción y que Angular avise él mismo cuando la página esté lista. Esta es una versión reducida del servicio real:

```ts
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private referrer = '';
  /** Página a la espera de que el servicio de SEO dé su título. */
  private pending: { url: string; timer: ReturnType<typeof setTimeout> } | null = null;

  start(): void {
    this.referrer = document.referrer;
    // Fuera de la zona: los listeners no disparan detección de cambios.
    this.zone.runOutsideAngular(() => {
      this.router.events
        .pipe(filter((e) => e instanceof NavigationEnd))
        .subscribe((e) => this.onNavigationEnd(e.urlAfterRedirects));
    });
  }

  private onNavigationEnd(url: string): void {
    // Si nadie da el título en 1,5 s, se envía con el que haya.
    const timer = setTimeout(() => this.flushPageView(url, null), 1500);
    this.pending = { url, timer };
  }

  /** Lo llama el servicio de SEO cuando ya ha puesto el título real. */
  setPage(meta: { path: string; title: string }): void {
    if (this.pending && samePath(this.pending.url, meta.path)) {
      this.flushPageView(this.pending.url, meta);
    }
  }

  private flushPageView(url: string, meta: { title: string } | null): void {
    if (this.pending) clearTimeout(this.pending.timer);
    this.pending = null;
    const pageUrl = window.location.origin + url.split('#')[0];
    this.push('virtual_page_view', {
      page_location: pageUrl,
      page_title: meta?.title ?? document.title,
      page_referrer: this.referrer || undefined,
      page_type: pageType(url),
      page_language: langFromUrl(url)
    });
    this.referrer = pageUrl; // La página anterior de la SPA.
  }
}
```

Y se arranca una sola vez, solo en el navegador:

```ts
export class AppComponent {
  constructor() {
    const analytics = inject(AnalyticsService);
    afterNextRender(() => analytics.start());
  }
}
```

Lo que resuelve cada detalle:

- **Esperar al título.** En `NavigationEnd` el componente de la página aún no ha cargado sus datos (un artículo del blog se descarga después). El servicio deja la página "pendiente" hasta que el servicio de SEO le pasa el título real, con un tiempo máximo de 1,5 s por si una página no lo hace nunca.
- **`page_referrer`.** En una SPA, `document.referrer` es siempre el de la primera carga. Lo correcto es mandar como referrer la página anterior de la propia SPA.
- **Ignorar el `#ancla`.** Saltar a una sección del mismo artículo no es una página nueva.
- **`runOutsideAngular`.** Los listeners de scroll, clics o visibilidad no tienen que provocar detección de cambios en cada evento.
- **`afterNextRender`** solo se ejecuta en el navegador, nunca durante el SSR, y después de la hidratación, así que no la retrasa.

Además de las páginas, el mismo servicio envía tiempo visible real, profundidad de scroll, artículos leídos (90 % de scroll y al menos 30 s), clics salientes, descargas, cambios de idioma, búsquedas, errores de JavaScript y Core Web Vitals con la librería `web-vitals`. La lista completa con sus parámetros está en `docs/analitica.md`.

### 4.5 El `dataLayer` recuerda todo: limpiar los parámetros

Esto me costó un rato descubrirlo. GTM no trata cada `push` como algo aislado: mantiene un **modelo de datos** que acumula todas las claves que se han empujado. Si un clic saliente empuja `link_url` y después llega un `scroll_depth` sin `link_url`, la variable `{{DLV - link_url}}` **sigue valiendo la URL del clic**, y la etiqueta genérica de eventos la envía con el scroll.

La solución es que antes de cada evento se pongan a `undefined` las claves de eventos anteriores que este no trae:

```ts
private readonly usedKeys = new Set<string>();

push(event: string, params: Record<string, unknown> = {}): void {
  const reset: Record<string, undefined> = {};
  for (const key of this.usedKeys) {
    if (!(key in params)) reset[key] = undefined;
  }
  if (Object.keys(reset).length) window.dataLayer.push(reset);
  for (const key of Object.keys(params)) this.usedKeys.add(key);
  window.dataLayer.push({ event, ...params });
}
```

GA4 no envía los parámetros cuyo valor es `undefined`, así que cada evento sale solo con lo suyo.

### 4.6 Medir botones sin tocar el servicio

Para no llenar los componentes de llamadas a `analytics.push()`, el servicio escucha los clics en todo el documento y lee atributos `data-analytics-*`:

```html
<a class="topic" [routerLink]="i18n.path('blog')" [queryParams]="{ tema: tp.name }"
   data-analytics-event="filter_select"
   data-analytics-filter-type="blog_topic"
   [attr.data-analytics-filter-value]="tp.name">
  {{ tp.name }}
</a>
```

Ese clic llega al `dataLayer` como `{ event: 'filter_select', filter_type: 'blog_topic', filter_value: 'Angular' }`. Los enlaces normales no necesitan atributos: el servicio reconoce solo los externos, las descargas y los `mailto:`.

### 4.7 ¿Por qué se envían eventos aunque se haya rechazado?

Puede parecer raro: `AnalyticsService` empuja eventos al `dataLayer` siempre, sin mirar el consentimiento. Es correcto, porque el `dataLayer` es un array en memoria del propio navegador y empujar no envía nada a nadie. En el modo básico, sin permiso, nadie lo lee: GTM no está. Si el visitante acepta más tarde, `nnLoadGtm()` coloca esos eventos detrás del permiso y se miden. En el modo avanzado, quien decide qué sale hacia Google, y si se guardan cookies, es la etiqueta de GA4 leyendo Consent Mode. En los dos casos la lógica del consentimiento está en un solo sitio y no repartida por todos los eventos.

## 5. Configurar Google Tag Manager

### 5.1 Crear el contenedor e importar

1. En [tagmanager.google.com](https://tagmanager.google.com) crea una cuenta y un contenedor de tipo **Web**. Copia su ID `GTM-XXXXXXX` en `index.html`.
2. Si partes de mi configuración: _Administrar → Importar contenedor_, elige `docs/gtm-contenedor.json`, el espacio de trabajo actual y **Combinar → Cambiar el nombre de los conflictos**.
3. Abre la variable **GA4 - ID de medición** (tipo _Constante_) y pon tu `G-XXXXXXXXXX`. Todas las etiquetas la usan, así que es el único sitio donde aparece.

### 5.2 Variables

Cada parámetro del `dataLayer` se lee con una **variable de capa de datos** (versión 2): `DLV - page_title` lee la clave `page_title`, `DLV - link_url` lee `link_url`, etc. En _Variables → Variables integradas_ activa además **Event**, que contiene el nombre del evento actual.

### 5.3 Activadores

| Activador | Tipo | Condición |
| --- | --- | --- |
| Inicialización - Todas las páginas | Integrado | Se ejecuta antes que cualquier otro, salvo el de inicialización del consentimiento. |
| `CE - virtual_page_view` | Evento personalizado | Nombre del evento igual a `virtual_page_view`. |
| `CE - eventos de la web` | Evento personalizado | Nombre del evento que coincide con la expresión regular de abajo. |
| `CE - user_context` | Evento personalizado | Nombre del evento igual a `user_context`. |

La expresión regular del activador de eventos:

```text
^(scroll_depth|page_engagement|article_read|outbound_click|file_download|
contact_click|language_switch|navigation_click|select_content|filter_select|
search|code_copy|page_not_found|exception|web_vitals|consent_update)$
```

(En GTM va en una sola línea; aquí está partida para que se lea.)

Un único activador con una expresión regular para casi todos los eventos evita tener veinte etiquetas casi iguales. La lista explícita impide que un evento interno de GTM (`gtm.click`, `gtm.dom`…) acabe en GA4.

### 5.4 Etiquetas

**1. `Google tag - GA4`** (tipo _Etiqueta de Google_)

- ID de la etiqueta: `{{GA4 - ID de medición}}`.
- Configuración: `send_page_view` = `false`. Sin esto mandaría su propio `page_view` en la primera carga y la primera página se contaría dos veces.
- Activador: _Inicialización - Todas las páginas_.

**2. `GA4 - page_view (SPA)`** (tipo _Google Analytics: evento de GA4_)

- Nombre del evento: `page_view`. En el `dataLayer` se llama `virtual_page_view`, pero a GA4 le llega con el nombre que sus informes esperan.
- Parámetros: `page_location`, `page_title`, `page_referrer`, `page_type`, `content_group`, `page_language`… cada uno con su `{{DLV - …}}`.
- Activador: `CE - virtual_page_view`.

`page_location`, `page_title` y `page_referrer` son los parámetros que GA4 usa para sus informes de páginas; si no los mandas, toma los del navegador, que en una SPA están desfasados. `content_group` rellena la dimensión _Grupo de contenido_ sin más configuración.

**3. `GA4 - eventos de la web`** (tipo _evento de GA4_)

- Nombre del evento: `{{Event}}`. Reenvía cada evento con su propio nombre.
- Parámetros: todos los posibles. Los que el evento no trae valen `undefined` gracias a la limpieza de la sección 4.5, y GA4 los descarta.
- Activador: `CE - eventos de la web`.

**4. `GA4 - user_context`**: igual, pero además rellena **propiedades de usuario** (`color_scheme`, `viewport_class`, `browser_language`), que se guardan con el visitante y no con un evento concreto.

### 5.5 El consentimiento en GTM

Las etiquetas de Google llevan **comprobaciones de consentimiento integradas**: leen `analytics_storage` y `ad_storage` y se adaptan sin que configures nada. Por eso en las etiquetas de este contenedor la configuración de consentimiento está en _No establecido_.

Con el código de este artículo el **modo básico** ya lo hace la web: GTM no se descarga sin permiso, así que no hay etiqueta que pueda dispararse. Como segunda barrera, por si algún día el script de `index.html` cambia, puedes marcar en cada etiqueta de GA4 _Configuración avanzada → Configuración de consentimiento → Requerir consentimiento adicional para que se active la etiqueta_ y añadir `analytics_storage`. Con eso, si se ha rechazado, la etiqueta ni se ejecuta.

En el **modo avanzado** deja _No establecido_: si exiges `analytics_storage`, la etiqueta no envía los avisos sin cookies y vuelves en la práctica al básico.

Para etiquetas que no son de Google (un píxel de otra red, Hotjar…) no hay comprobación integrada: hay que poner siempre ese "consentimiento adicional", porque si no se dispararán sin permiso.

Recomiendo activar _Administrar → Configuración del contenedor → Habilitar la vista general de consentimiento_. Aparece un icono de escudo en la lista de etiquetas que muestra, de un vistazo, qué consentimiento comprueba cada una.

> **¿Y el activador "Inicialización del consentimiento"?** Existe para los gestores de consentimiento que se instalan como plantilla dentro de GTM: es el primer activador de todos y ahí se ejecuta el `consent default`. Aquí no hace falta, porque el `default` ya está en el `dataLayer` antes de que GTM cargue.

### 5.6 Probar y publicar

1. Pulsa **Vista previa**, escribe la URL de tu web (o `http://localhost:4200`) y se abrirá con **Tag Assistant** conectado.
2. Antes de aceptar las cookies, en las herramientas del navegador:
   - En _Red_ **no** debe haber ninguna petición a `googletagmanager.com` ni a `google-analytics.com`. Por eso, en el modo básico, Tag Assistant se queda esperando: no se conecta hasta que aceptas.
   - En _Aplicación → Cookies_ **no** debe haber ninguna `_ga`.
3. Acepta la analítica. Se conecta Tag Assistant, en la pestaña **Consentimiento** el estado predeterminado es _Denegado_ y el actualizado _Concedido_, aparece `consent_update` y se crean `_ga` y `_ga_<ID>`.
4. Navega por varias páginas y comprueba que cada una genera **un solo** `virtual_page_view` con el título correcto.
5. Pulsa **Enviar**, escribe un nombre de versión ("Consent Mode v2 + eventos de la SPA") y **Publicar**.

## 6. Configurar Google Analytics 4

En [analytics.google.com](https://analytics.google.com), dentro de _Administrar_:

### 6.1 Flujo de datos y medición mejorada

_Recogida y modificación de datos → Flujos de datos → (tu web)_. Copia el ID de medición y abre la **medición mejorada** (rueda dentada). Esta web la deja así:

| Opción | Estado | Motivo |
| --- | --- | --- |
| Páginas vistas | Activada | Es la base. |
| ↳ Cambios de página basados en el historial del navegador | **Desactivada** | Lo envía Angular, con el título bueno. |
| Desplazamientos | **Desactivada** | `scroll_depth` mide 25/50/75/90/100 % y no solo el 90 %. |
| Clics salientes | **Desactivada** | `outbound_click` incluye zona, red social y elemento. |
| Búsqueda en el sitio | **Desactivada** | `search` incluye el número de resultados. |
| Interacción con formularios | Desactivada | No hay formularios. |
| Interacción con vídeos | Desactivada | No hay vídeos de YouTube incrustados. |
| Descargas de archivos | **Desactivada** | `file_download` incluye nombre y zona. |

Si dejas activada una opción que la web ya envía, **cada evento se cuenta dos veces**.

### 6.2 Dimensiones y métricas personalizadas

_Visualización de datos → Definiciones personalizadas_. Sin este paso los parámetros llegan (los ves en DebugView) pero **no salen en los informes ni en Exploraciones**. Por cada parámetro: _Crear dimensión personalizada_, el nombre visible, el ámbito y el nombre exacto del parámetro.

- **Ámbito evento** para casi todo: `page_type`, `page_language`, `article_slug`, `link_location`, `metric_name`…
- **Ámbito usuario** para las propiedades de usuario: `color_scheme`, `viewport_class`, `browser_language`.
- **Métricas** (números que se suman o se promedian): `engaged_time_sec`, `read_time_sec`, `max_scroll_percent`, `metric_value`, `search_results`, con su unidad.

Una propiedad estándar admite 50 dimensiones de ámbito evento y 25 de ámbito usuario. No registres parámetros con valores casi únicos (IDs, marcas de tiempo): llenan el informe de filas "(other)".

Las dimensiones **no son retroactivas**: empiezan a rellenarse cuando las creas.

### 6.3 Ajustes de privacidad

En _Recogida y modificación de datos_:

- **Retención de datos**: 14 meses (el máximo en una propiedad estándar; la otra opción es 2). Afecta a las Exploraciones; los informes estándar usan datos agregados y no caducan. Activa "Restablecer los datos de usuario con cada nueva actividad" solo si quieres que la cuenta atrás empiece de nuevo en cada visita.
- **Recogida de datos → Google Signals**: desactivado. Activarlo cruza las visitas con cuentas de Google con sesión iniciada, una finalidad mucho más difícil de justificar.
- **Recogida de datos granulares de ubicación y dispositivo**: puedes desactivarla por regiones. Sin ella, GA4 no guarda ciudad, modelo de dispositivo, versión del sistema operativo ni resolución.
- **Personalización de anuncios**: desactívala para todas las regiones si no usas Google Ads.
- **Solicitudes de eliminación de datos**: aquí se borran datos si un visitante ejerce su derecho de supresión.

En _Configuración de la cuenta_ revisa la **adenda de tratamiento de datos** de Google (la acepta el administrador de la cuenta) y deja sin marcar el uso compartido de datos con Google que no necesites.

### 6.4 Comprobar los datos

- _Administrar → Visualización de datos → DebugView_ muestra en tiempo real los eventos de quien navega con la vista previa de GTM, con todos sus parámetros. Es la forma de verificar que cada evento lleva lo que debe.
- _Informes → Tiempo real_ muestra las visitas de los últimos 30 minutos.
- Los informes normales tardan hasta 24-48 horas en procesar.

## 7. Errores típicos

| Síntoma | Causa probable |
| --- | --- |
| La primera página aparece dos veces | `send_page_view` no está a `false` en la etiqueta de Google, o la medición mejorada sigue con "historial del navegador". |
| Las páginas tienen el título de la anterior | El `page_view` se envía en `NavigationEnd`, antes de que la página ponga su título. |
| Hay cookies `_ga` antes de aceptar | El `consent default` va después de cargar GTM, o el `gtag` no empuja `arguments`. |
| El consentimiento no cambia en Tag Assistant | Se usa `dataLayer.push({ ... })` en lugar de `gtag('consent', 'update', { ... })`. |
| Un evento lleva parámetros de otro | El modelo de datos de GTM conserva claves antiguas (sección 4.5). |
| No se dispara ninguna etiqueta | Falta `dataLayer.push({ 'gtm.start': …, event: 'gtm.js' })`. |
| Tag Assistant no se conecta | Es lo esperado en el modo básico hasta que aceptas las cookies. |
| Hay peticiones a Google antes de aceptar | Queda un `<script src="…gtm.js">` o el `<noscript>` de GTM en el HTML (en el modo básico no deben estar). |
| Los parámetros no salen en los informes | No están registrados como dimensiones personalizadas, o se registraron hace menos de 24 h. |
| Error `window is not defined` al compilar | Algún servicio toca el navegador durante el SSR: usa `isPlatformBrowser` o `afterNextRender`. |
| Las visitas en local ensucian los datos | Crea en GA4 un filtro de tráfico interno, o un flujo aparte para desarrollo. |

## 8. Lista de comprobación final

- [ ] `consent default` con todo denegado **antes** de cargar GTM.
- [ ] Modo básico: GTM solo se descarga tras aceptar, y no hay `<noscript>` de GTM.
- [ ] La elección guardada se aplica con `consent update` también antes de GTM.
- [ ] El aviso tiene _Rechazar_ en la primera capa, con el mismo peso que _Aceptar_.
- [ ] Categorías desmarcadas por defecto y tabla con cada cookie, proveedor, finalidad y duración.
- [ ] Enlace permanente para cambiar o retirar el consentimiento.
- [ ] Al retirarlo, se borran las cookies `_ga*`.
- [ ] Se vuelve a preguntar como máximo a los 24 meses (aquí, a los 12).
- [ ] Páginas vistas virtuales con título y referrer correctos; "historial del navegador" desactivado.
- [ ] `send_page_view: false` en la etiqueta de Google.
- [ ] Opciones de la medición mejorada que duplican eventos, desactivadas.
- [ ] Dimensiones y métricas personalizadas registradas.
- [ ] Retención de datos, Google Signals y datos granulares revisados.
- [ ] Política de privacidad que menciona Google Analytics, la finalidad, la base jurídica (consentimiento), las transferencias a EE. UU. y cómo retirar el consentimiento.
- [ ] Probado con Tag Assistant y DebugView, también rechazando.

Con esto la web mide bien una SPA de Angular y Google no recibe nada de quien no ha dicho que sí. Todo el código está en [el repositorio de esta web](https://github.com/nonodev96/nonodev96.github.io), en `src/app/services/analytics/`, y el contenedor de GTM listo para importar en `docs/gtm-contenedor.json`.
