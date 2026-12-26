---
postId: 011
filename: "011_ga4-gtm-angular-rgpd.en.md"
layout: "post"
title: "Google Analytics 4 and Google Tag Manager in Angular, GDPR compliant"
cover: "/assets/development/cover.png"
slug: "google-analytics-tag-manager-angular-rgpd"
chips:
  - label: "2026-12-21"
    icon: "pi pi-calendar"
  - label: "27 min"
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
  - GDPR
  - ePrivacy
  - Angular
  - SPA
summary: "How I measure this site with Google Analytics 4 and Google Tag Manager without breaking the GDPR. What each piece is (property, stream, event, container, tag, trigger, variable, dataLayer), why an Angular SPA needs virtual page views, how to set up Consent Mode v2 and a custom cookie banner, and how to configure GTM and GA4 step by step and check that it all works."
description: "How to measure an Angular site with Google Analytics 4 and Tag Manager under the GDPR: dataLayer, virtual page views, Consent Mode v2 and a cookie banner."
updated: "2026-12-26"
---

Adding Google Analytics to a site looks like a matter of pasting a `<script>` and forgetting about it. In an Angular application, and living in the European Union, that shortcut fails on two fronts at once:

1. **It measures badly.** Angular is a SPA (_single page application_): the browser loads the HTML once and then the router changes pages without reloading. Google's snippet only sees that first load, so visits to `/blog` or to an article do not show up, or show up with the previous page's title.
2. **It breaks the law.** The default snippet stores the `_ga` cookies as soon as the page opens, before the visitor has said anything. In Spain that clashes with article 22.2 of the LSSI (the local ePrivacy law) and with the GDPR.

In this post I explain how I solved it on this very site, with the real code. First I explain what each piece of Google Analytics 4 (GA4) and Google Tag Manager (GTM) is, then what the rules require, and then the Angular implementation and the GTM and GA4 setup step by step.

> **Disclaimer.** I am not a lawyer. This is what I applied after reading the guides of the AEPD (the Spanish data protection authority) and Google's documentation. If your site has a business behind it, have someone who knows data protection review it.

## 1. The pieces: GA4 and GTM

### 1.1 Google Analytics 4

GA4 is the tool that **stores and analyses** the data. Its model is very simple: everything is an **event** with **parameters**.

| Concept | What it is | On this site |
| --- | --- | --- |
| Account | The top-level container, usually one per company or person. | A personal account. |
| Property | A data set with its own reports, time zone and currency. | The nonodev96.github.io property. |
| Data stream | The data source: a website, an Android app or an iOS app. Each web stream has a **measurement ID** `G-XXXXXXXXXX`. | A web stream with `G-9G5X87TVTJ`. |
| Event | Something that happens: `page_view`, `scroll`, `file_download`… | `page_view`, `article_read`, `web_vitals`… |
| Parameter | A value that travels with the event: `page_title`, `link_url`… | `page_type`, `article_slug`… |
| Custom dimension / metric | A parameter "registered" so it shows up in reports. Unregistered, it arrives but you cannot see it. | `page_type`, `engaged_time_sec`… |
| User property | A value about the visitor, not about a single event. | `color_scheme`, `viewport_class`… |
| Enhanced measurement | Events GA4 collects on its own, with no code: page views, scrolls, outbound clicks, site search, downloads, videos and forms. | Mostly turned off (see below). |

GA4 has two kinds of events worth telling apart:

- **Automatically collected** or collected by **enhanced measurement**, with fixed names (`page_view`, `scroll`, `click`, `file_download`…).
- **Custom** events, the ones you send. Google publishes a list of [recommended events](https://support.google.com/analytics/answer/9267735) (`search`, `select_content`, `login`…): if what you measure fits, use that name and those parameters, because some reports already understand them.

Event and parameter names use `snake_case`, are case sensitive and have a 40 character limit. Text values are cut at 100 characters, except `page_location`, `page_title` and `page_referrer`, which allow more.

### 1.2 Google Tag Manager

GTM does not store data. It is a **tag manager**: a script you load once on the site that, following rules you set in its interface, injects other scripts (GA4, Google Ads, a pixel…). That way you can change what is measured without deploying the site.

| Concept | What it is | Example |
| --- | --- | --- |
| Container | The `GTM-XXXXXXX` script and all its configuration. | `GTM-MS4QGRW7` |
| Tag | The code that runs: "send an event to GA4". | `GA4 - page_view (SPA)` |
| Trigger | When the tag runs. | "When `virtual_page_view` arrives in the dataLayer". |
| Variable | A value read at firing time: from the URL, the DOM or the dataLayer. | `{{DLV - page_title}}` |
| dataLayer | A global array (`window.dataLayer`) where the site pushes objects. It is the **only** channel between your code and GTM. | `dataLayer.push({ event: 'search', search_term: 'gan' })` |
| Workspace, version | Changes are made in a draft, tested in preview and published as a numbered version. You can roll back to an earlier one. | |

The whole flow looks like this:

```mermaid
sequenceDiagram
    participant A as Angular
    participant D as dataLayer
    participant G as GTM
    participant GA as GA4
    A->>D: push({ event: 'virtual_page_view', page_title, ... })
    D->>G: GTM sees the event
    G->>G: Does a trigger match? Is there consent?
    G->>GA: GA4 event tag: page_view with its parameters
```

### 1.3 Why GTM and not `gtag.js` directly?

You can load GA4 without GTM, with `gtag.js`, and for a small site that is perfectly fine. I use GTM because:

- The Angular code **knows nothing about GA4**: it only pushes events to the `dataLayer`. If tomorrow I want to send those events to another tool, I change it in GTM.
- I can add or remove parameters, rename events or change the measurement ID without rebuilding.
- GTM's preview (Tag Assistant) shows which tags fired, with which values and with which consent state.

The trade-off is that GTM is one more layer to understand, and the container needs versioning too. In this repository it is exported to `docs/gtm-contenedor.json`.

## 2. What the law requires

### 2.1 ePrivacy, GDPR and the AEPD guide

In Spain cookies are regulated by **article 22.2 of the LSSI** (the transposition of the _ePrivacy_ directive), and consent is interpreted with the **GDPR** criteria. The [AEPD cookie guide](https://www.aepd.es/guias/guia-cookies.pdf), updated in 2023 to follow the European Data Protection Board guidelines, spells it out:

- **Technical** cookies (needed for the site to work, such as remembering the cookie choice or the language) do not need consent.
- Third-party **analytics** and **advertising** cookies do, and **before** they are set. "By continuing to browse you accept" is not valid.
- **Rejecting must be as easy as accepting**: the reject button goes in the first layer, with the same size and look as the accept button.
- Consent is **granular**: the visitor can accept analytics and not advertising.
- You must **inform** which cookies there are, whose they are, what they are for and how long they last.
- The visitor can **withdraw** consent at any time and it must be as easy as giving it. A permanent link in the footer does the job.
- The AEPD recommends asking again after a while; at most, **24 months**.

### 2.2 Isn't there consent-exempt analytics?

Yes, but Google Analytics does not qualify. In 2024 the AEPD published a [guide on audience measurement tools](https://www.aepd.es/guias/guia-cookies-analiticas-externas.pdf) that exempts analytics meeting all of this: it only measures that site's audience on behalf of that publisher, produces anonymous statistics, does not combine the data with other processing or share it, does not let anyone track the person across sites, and the provider does not reuse it. GA4 also uses the data for Google's own purposes, so it **needs consent**. Tools such as self-hosted Matomo or Plausible can fit the exemption if configured properly.

### 2.3 Transfers to the United States

GA4 data is processed by Google LLC, in the US. Between 2022 and 2023 several European authorities (Austria, France, Italy) ruled that using Universal Analytics was illegal because of those transfers. Since July 2023 there is an adequacy decision, the **EU-US Data Privacy Framework**, and Google is certified under it. The EU General Court upheld it in September 2025 (the _Latombe_ case), but an appeal is pending before the Court of Justice. Today the transfers are lawful; it is worth following the topic and mentioning it in the privacy policy.

### 2.4 What GA4 does on its own

Some things come out of the box and help:

- GA4 **does not log or store IP addresses** of EU visitors. It uses them to work out the approximate location and then discards them.
- Data is collected on servers in the EU before being sent to Google's data centres.
- You can choose how long event-level data is kept and turn off Google Signals, granular location and device data, and ads personalisation (section 6).

## 3. Consent Mode v2: the piece that links the banner to Google

Consent Mode is the API the site uses to tell Google tags what the visitor accepted. Google tags (GA4, Ads, Floodlight) read it by themselves and behave accordingly. It has these consent types:

| Type | Controls | Here |
| --- | --- | --- |
| `analytics_storage` | Analytics cookies (`_ga`, `_ga_<ID>`). | "Analytics" switch. |
| `ad_storage` | Advertising cookies (`_gcl_au`…). | "Advertising" switch. |
| `ad_user_data` | Permission to send user data to Google for advertising. _New in v2._ | Same as `ad_storage`. |
| `ad_personalization` | Permission to use the data for remarketing and personalised ads. _New in v2._ | Same as `ad_storage`. |
| `functionality_storage` | Storage the site needs to work (language…). | Always granted. |
| `personalization_storage` | Personalisation (recommendations…). | Not used. |
| `security_storage` | Security (authentication, fraud). | Always granted. |

"v2" means the two new types, `ad_user_data` and `ad_personalization`. Since March 2024 Google requires them to use its advertising features with traffic from the European Economic Area. Even if you do no advertising, it is worth sending them so the state is complete and consistent.

It works with two commands:

```js
// 1. Before loading anything: the default state.
gtag('consent', 'default', { analytics_storage: 'denied', /* ... */ });

// 2. When the visitor chooses (and on every visit, if they already chose).
gtag('consent', 'update', { analytics_storage: 'granted', /* ... */ });
```

### 3.1 Basic mode and advanced mode

There are two ways to apply it and the difference matters:

| | Basic mode | Advanced mode |
| --- | --- | --- |
| Before choosing | Google tags **are not loaded**. | Tags load with everything denied. |
| If they reject | Nothing is sent to Google. | **Cookieless** pings are sent: timestamp, user agent, referrer, the consent state and a random number per page. |
| If they accept | Full measurement. | Full measurement. |
| Modelling in GA4 | No data to model from. | GA4 estimates the visits of those who rejected (with enough traffic). |

Advanced mode **stores no cookies** without consent, but it does send requests to Google from the visitor's browser, and those carry their IP. There is debate on whether that also needs consent under ePrivacy. Basic mode is the conservative option; advanced mode gives better data. **The code in this article is for basic mode**: GTM is not downloaded until the visitor accepts, so without permission not a single request goes to Google. Switching to advanced is a one-line change, explained at the end of section 4.1.

> **This site uses advanced mode**, so GA4 can also estimate the visits of people who reject cookies. The article explains basic mode because it is the more careful starting point; the switch to advanced is at the end of section 4.1.

## 4. The Angular implementation

The split looks like this:

| Piece | Where | What it does |
| --- | --- | --- |
| Default consent and GTM loading | `src/index.html` | The first thing that runs, before Angular. Only downloads GTM with permission. |
| `ConsentService` | `src/app/services/analytics/` | Stores the choice, loads GTM on acceptance and calls `consent update`. |
| Cookie banner | `src/app/components/cookie-consent/` | The UI: accept, reject, customise. |
| `AnalyticsService` | `src/app/services/analytics/` | SPA page views and events to the `dataLayer`. |

### 4.1 `index.html`: consent goes before GTM

Order is the most important thing of all. The `consent default` must be in the `dataLayer` **before** GTM processes any tag; otherwise the GA4 tag may fire with Google's default state, which is "granted".

That is why I do not put it in an Angular service, which starts hundreds of milliseconds later, but in an inline `<script>` in the `<head>`:

```html
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}

  // 1. Everything denied until the visitor chooses.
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

  // 2. Downloads GTM with the permission already applied. It is only called
  //    if the visitor accepts: here, if they did on an earlier visit, or from
  //    ConsentService as soon as they do.
  window.nnLoadGtm = (function (position) {
    return function (choice) {
      window.nnLoadGtm = null; // Only once.
      // Events for the current page are waiting in the dataLayer: the
      // permission and the start event go first, so they are measured with it.
      var waiting = dataLayer.splice(position);
      var ads = choice.marketing ? 'granted' : 'denied';
      gtag('consent', 'update', {
        analytics_storage: choice.analytics ? 'granted' : 'denied',
        ad_storage: ads,
        ad_user_data: ads,
        ad_personalization: ads
      });
      // 3. GTM start event (the same as the official snippet does).
      dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
      dataLayer.push.apply(dataLayer, waiting);
      var script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-XXXXXXX';
      document.head.appendChild(script);
    };
  })(dataLayer.length);

  // 4. If they accepted on an earlier visit, GTM loads now and the first
  //    page is measured with their real consent.
  try {
    var c = JSON.parse(localStorage.getItem('nn-consent') || 'null');
    if (c && c.v === 1 && Date.now() - c.ts < 365 * 864e5 && (c.analytics || c.marketing)) {
      nnLoadGtm(c);
    }
  } catch (e) {}
</script>
```

Details that are not obvious:

- **`function gtag(){dataLayer.push(arguments);}`** must push `arguments`, not an array. GTM tells `gtag` commands (which arrive as an `Arguments` object) apart from normal events; with `[...arguments]` consent is silently ignored.
- **There is no `<script src="…gtm.js">` in the HTML.** That is what makes this basic mode: `nnLoadGtm()` creates it only when there is permission. Without it, the browser makes no request to Google at all.
- **`dataLayer.splice(position)`**: Angular may push events (the first page view, for instance) before the visitor clicks _Accept_. They are set aside, the `consent update` and GTM's start event go in front, and they are added back. GTM then processes them with the permission, so the page where the visitor accepts is measured too.
- **`wait_for_update: 500`** tells tags to wait up to half a second for a `consent update` before firing. It is useful when the banner is loaded by an external script. Here the update always comes before GTM, so it barely kicks in, but it does no harm.
- **`ads_data_redaction: true`** removes ad click identifiers (`gclid`, `dclid`) from requests while `ad_storage` is denied.
- **`url_passthrough: false`**: if it were `true`, Google would append those identifiers to internal URLs so as not to lose them without cookies. I do no advertising, so I do not want it.
- **`gtm.start` and `event: 'gtm.js'`** are the event the container starts with. If you load `gtm.js` without it, no "All Pages" trigger fires.
- The `try/catch` covers a blocked `localStorage` (some private modes) or a corrupt value. In that case GTM does not load until the visitor accepts in the banner.
- The key (`nn-consent`), version (`1`) and expiry (12 months) must match `ConsentService`. It is the only duplication in the system and it is commented in both places.

With **SSR or prerendering** (this site prerenders every route) this script is part of the generated HTML, so it works just as in a plain SPA. What you do have to watch is that no service touches `window`, `document.cookie` or `localStorage` on the server.

GTM's `<noscript>`, the `<iframe>` right after `<body>`, **is left out** in basic mode: without JavaScript there is no cookie banner, and that `iframe` would load GTM without permission.

**To switch to advanced mode**, always call `nnLoadGtm()` at the end of the script, with the stored choice or, if there is none, with everything denied:

```js
var choice = { analytics: false, marketing: false };
try {
  var c = JSON.parse(localStorage.getItem('nn-consent') || 'null');
  if (c && c.v === 1 && Date.now() - c.ts < 365 * 864e5) choice = c;
} catch (e) {}
nnLoadGtm(choice);
```

GTM then loads on every visit, stores no cookies without permission and sends the cookieless pings from the table in section 3.1. That is what this site does.

### 4.2 `ConsentService`: store the choice and tell Google

The service stores the choice in `localStorage` (not in a cookie: it does not need to go to the server), exposes it as a _signal_ for the banner and, on every change, calls `consent update`:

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

  /** null: no choice yet, the banner is shown. */
  readonly consent = signal<Consent_t | null>(null);
  readonly open = signal(false);

  constructor() {
    if (!this.isBrowser) return; // No localStorage during SSR.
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
      // GTM is not there yet: download it now, with the permission (section 4.1).
      if (choice.analytics || choice.marketing) window.nnLoadGtm(choice);
    } else {
      window.gtag?.('consent', 'update', {
        analytics_storage: choice.analytics ? 'granted' : 'denied',
        ad_storage: ads,
        ad_user_data: ads,
        ad_personalization: ads
      });
    }

    // Withdrawing consent also deletes whatever was already there.
    if (previous?.analytics && !choice.analytics) this.deleteAnalyticsCookies();

    // GTM cannot be removed from an open page: reload without it.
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

(I removed a couple of `try/catch` blocks and the SSR check so it reads better; the full code is in the repository.)

Four design decisions:

1. **The version.** If one day I add a category (say, YouTube videos), I bump `CONSENT_VERSION` and everybody sees the banner again, because their old choice no longer counts.
2. **Deleting cookies on withdrawal.** Consent Mode stops new cookies from being created, but it does not delete existing ones. The service walks `document.cookie` and expires the ones starting with `_ga`, `_gid`, `_gat` and `_gcl`:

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

   A cookie is only deleted with the same `domain` and `path` it was created with, hence the three attempts. On `github.io`, which is a public suffix, cookies live on the host itself.
3. **Reloading when everything is withdrawn.** In basic mode, someone who rejects must not have GTM on the page. If they withdraw after having accepted, GTM is already loaded and cannot be unloaded, so the page reloads and the `index.html` script no longer loads it. In advanced mode this is unnecessary: the `consent update` is enough.
4. **The `consent_update` event.** It measures the acceptance rate and works as a GTM trigger if some tag has to wait for the choice.

### 4.3 The cookie banner

The banner is a regular Angular component. What makes it follow the AEPD guide is not the code but the design:

- A **first layer** with short text and three buttons: _Reject_, _Accept_ and _Customise_. Reject and accept share the same style.
- A **second layer** with the categories (_Necessary_, always on; _Analytics_; _Advertising_), one switch per category, off by default, and a collapsible table listing every cookie: name, provider, purpose and duration.
- A **"Cookie preferences"** button in the footer of every page that reopens the banner straight on the second layer.
- It does not block the site (`aria-modal="false"`): you can read without choosing, and meanwhile nothing is stored.

```html
@if (consent.open()) {
  <section class="cc" role="dialog" aria-modal="false" aria-labelledby="cc-title">
    <h2 id="cc-title">{{ txt.title }}</h2>
    <p>{{ txt.intro }}</p>

    @if (showDetails()) {
      <!-- categories with switches and cookie table -->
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

The cookie table the banner shows:

| Cookie | Provider | Purpose | Duration |
| --- | --- | --- | --- |
| `nn-consent` (localStorage) | This site | Remember your choice. | 12 months |
| `_ga` | Google | Tell visitors apart. | 2 years |
| `_ga_<ID>` | Google | Keep the session state. | 2 years |
| `_gcl_au` | Google | Ad conversions (only with "Advertising"). | 3 months |

### 4.4 `AnalyticsService`: page views in a SPA

This is the measurement problem from the start. GA4's enhanced measurement has an option, _Page changes based on browser history events_, that listens to `history.pushState` and sends a `page_view`. It half works: it fires when the URL changes, **before** Angular has set the new title, and it counts changing only a query parameter or the `#anchor` as a new page.

The fix is to turn that option off and have Angular report the page itself once it is ready. This is a trimmed-down version of the real service:

```ts
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private referrer = '';
  /** Page waiting for the SEO service to provide its title. */
  private pending: { url: string; timer: ReturnType<typeof setTimeout> } | null = null;

  start(): void {
    this.referrer = document.referrer;
    // Outside the zone: listeners do not trigger change detection.
    this.zone.runOutsideAngular(() => {
      this.router.events
        .pipe(filter((e) => e instanceof NavigationEnd))
        .subscribe((e) => this.onNavigationEnd(e.urlAfterRedirects));
    });
  }

  private onNavigationEnd(url: string): void {
    // If nobody provides the title within 1.5 s, send whatever there is.
    const timer = setTimeout(() => this.flushPageView(url, null), 1500);
    this.pending = { url, timer };
  }

  /** Called by the SEO service once it has set the real title. */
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
    this.referrer = pageUrl; // The previous page within the SPA.
  }
}
```

And it is started once, only in the browser:

```ts
export class AppComponent {
  constructor() {
    const analytics = inject(AnalyticsService);
    afterNextRender(() => analytics.start());
  }
}
```

What each detail solves:

- **Waiting for the title.** On `NavigationEnd` the page component has not loaded its data yet (a blog article is downloaded afterwards). The service keeps the page "pending" until the SEO service hands it the real title, with a 1.5 s ceiling in case a page never does.
- **`page_referrer`.** In a SPA, `document.referrer` is always the one from the first load. The right referrer is the previous page within the SPA.
- **Ignoring the `#anchor`.** Jumping to a section of the same article is not a new page.
- **`runOutsideAngular`.** Scroll, click or visibility listeners should not trigger change detection on every event.
- **`afterNextRender`** only runs in the browser, never during SSR, and after hydration, so it does not delay it.

Besides pages, the same service sends real visible time, scroll depth, articles read (90 % scroll and at least 30 s), outbound clicks, downloads, language switches, searches, JavaScript errors and Core Web Vitals through the `web-vitals` library. The full list with its parameters is in `docs/analitica.md`.

### 4.5 The `dataLayer` remembers everything: clear the parameters

This one took me a while to find. GTM does not treat each `push` in isolation: it keeps a **data model** that accumulates every key ever pushed. If an outbound click pushes `link_url` and then a `scroll_depth` arrives without `link_url`, the `{{DLV - link_url}}` variable **still holds the click's URL**, and the generic event tag sends it along with the scroll.

The fix is to set to `undefined`, before each event, the keys from earlier events that this one does not carry:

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

GA4 does not send parameters whose value is `undefined`, so each event goes out with only its own.

### 4.6 Measuring buttons without touching the service

To avoid filling components with `analytics.push()` calls, the service listens to clicks on the whole document and reads `data-analytics-*` attributes:

```html
<a class="topic" [routerLink]="i18n.path('blog')" [queryParams]="{ tema: tp.name }"
   data-analytics-event="filter_select"
   data-analytics-filter-type="blog_topic"
   [attr.data-analytics-filter-value]="tp.name">
  {{ tp.name }}
</a>
```

That click reaches the `dataLayer` as `{ event: 'filter_select', filter_type: 'blog_topic', filter_value: 'Angular' }`. Normal links need no attributes: the service recognises external links, downloads and `mailto:` on its own.

### 4.7 Why are events pushed even after a rejection?

It may look odd: `AnalyticsService` always pushes events to the `dataLayer`, without checking consent. That is correct, because the `dataLayer` is an in-memory array in the browser itself, and pushing sends nothing to anyone. In basic mode, without permission, nobody reads it: GTM is not there. If the visitor accepts later, `nnLoadGtm()` places those events after the permission and they are measured. In advanced mode, what decides what goes to Google, and whether cookies are stored, is the GA4 tag reading Consent Mode. Either way the consent logic lives in one place instead of being spread across every event.

## 5. Setting up Google Tag Manager

### 5.1 Create the container and import

1. In [tagmanager.google.com](https://tagmanager.google.com) create an account and a **Web** container. Copy its `GTM-XXXXXXX` ID into `index.html`.
2. If you start from my setup: _Admin → Import Container_, choose `docs/gtm-contenedor.json`, the current workspace and **Merge → Rename conflicting tags, triggers and variables**.
3. Open the **GA4 - ID de medición** variable (_Constant_ type) and put in your `G-XXXXXXXXXX`. Every tag uses it, so it is the only place where it appears.

### 5.2 Variables

Each `dataLayer` parameter is read with a **Data Layer Variable** (version 2): `DLV - page_title` reads the `page_title` key, `DLV - link_url` reads `link_url`, and so on. Under _Variables → Built-In Variables_ also enable **Event**, which holds the current event name.

### 5.3 Triggers

| Trigger | Type | Condition |
| --- | --- | --- |
| Initialization - All Pages | Built-in | Runs before any other, except Consent Initialization. |
| `CE - virtual_page_view` | Custom Event | Event name equals `virtual_page_view`. |
| `CE - eventos de la web` | Custom Event | Event name matches the regex below. |
| `CE - user_context` | Custom Event | Event name equals `user_context`. |

The regex of the events trigger:

```text
^(scroll_depth|page_engagement|article_read|outbound_click|file_download|
contact_click|language_switch|navigation_click|select_content|filter_select|
search|code_copy|page_not_found|exception|web_vitals|consent_update)$
```

(In GTM it goes on a single line; it is split here for readability.)

A single trigger with a regex for almost every event avoids having twenty nearly identical tags. The explicit list stops GTM's internal events (`gtm.click`, `gtm.dom`…) from ending up in GA4.

### 5.4 Tags

**1. `Google tag - GA4`** (_Google Tag_ type)

- Tag ID: `{{GA4 - ID de medición}}`.
- Configuration: `send_page_view` = `false`. Without this it would send its own `page_view` on the first load and the first page would be counted twice.
- Trigger: _Initialization - All Pages_.

**2. `GA4 - page_view (SPA)`** (_Google Analytics: GA4 Event_ type)

- Event name: `page_view`. In the `dataLayer` it is called `virtual_page_view`, but GA4 receives it with the name its reports expect.
- Parameters: `page_location`, `page_title`, `page_referrer`, `page_type`, `content_group`, `page_language`… each with its `{{DLV - …}}`.
- Trigger: `CE - virtual_page_view`.

`page_location`, `page_title` and `page_referrer` are the parameters GA4 uses for its page reports; if you do not send them, it takes the browser's values, which in a SPA are stale. `content_group` fills the _Content group_ dimension with no extra setup.

**3. `GA4 - eventos de la web`** (_GA4 Event_ type)

- Event name: `{{Event}}`. Forwards each event under its own name.
- Parameters: every possible one. Those the event does not carry are `undefined` thanks to the clean-up from section 4.5, and GA4 drops them.
- Trigger: `CE - eventos de la web`.

**4. `GA4 - user_context`**: the same, but it also fills **user properties** (`color_scheme`, `viewport_class`, `browser_language`), which are stored with the visitor rather than with a single event.

### 5.5 Consent in GTM

Google tags come with **built-in consent checks**: they read `analytics_storage` and `ad_storage` and adapt without any setup. That is why the consent settings of this container's tags are _Not set_.

With the code in this article, **basic mode** is already done by the site: GTM is not downloaded without permission, so no tag can fire. As a second safeguard, in case the `index.html` script ever changes, you can set on every GA4 tag _Advanced Settings → Consent Settings → Require additional consent for tag to fire_ and add `analytics_storage`. Then, if the visitor rejected, the tag does not even run.

In **advanced mode** leave it _Not set_: if you require `analytics_storage`, the tag sends no cookieless pings and you are effectively back to basic.

Non-Google tags (another network's pixel, Hotjar…) have no built-in check: always set that "additional consent" on them, or they will fire without permission.

I recommend enabling _Admin → Container Settings → Enable consent overview_. A shield icon appears in the tag list that shows at a glance which consent each tag checks.

> **What about the "Consent Initialization" trigger?** It exists for consent managers installed as a template inside GTM: it is the very first trigger and that is where `consent default` runs. It is not needed here, because the default is already in the `dataLayer` before GTM loads.

### 5.6 Test and publish

1. Click **Preview**, type your site's URL (or `http://localhost:4200`) and it opens with **Tag Assistant** connected.
2. Before accepting cookies, in the browser's dev tools:
   - Under _Network_ there must **not** be any request to `googletagmanager.com` or `google-analytics.com`. That is why, in basic mode, Tag Assistant keeps waiting: it does not connect until you accept.
   - Under _Application → Cookies_ there must **not** be any `_ga`.
3. Accept analytics. Tag Assistant connects, the **Consent** tab shows _Denied_ as default and _Granted_ as updated, a `consent_update` appears and `_ga` and `_ga_<ID>` get created.
4. Browse several pages and check that each one produces **a single** `virtual_page_view` with the right title.
5. Click **Submit**, give the version a name ("Consent Mode v2 + SPA events") and **Publish**.

## 6. Setting up Google Analytics 4

In [analytics.google.com](https://analytics.google.com), under _Admin_:

### 6.1 Data stream and enhanced measurement

_Data collection and modification → Data streams → (your site)_. Copy the measurement ID and open **enhanced measurement** (the cog). This site leaves it like this:

| Option | State | Why |
| --- | --- | --- |
| Page views | On | It is the base. |
| ↳ Page changes based on browser history events | **Off** | Angular sends it, with the right title. |
| Scrolls | **Off** | `scroll_depth` measures 25/50/75/90/100 %, not just 90 %. |
| Outbound clicks | **Off** | `outbound_click` includes the area, social network and item. |
| Site search | **Off** | `search` includes the number of results. |
| Form interactions | Off | There are no forms. |
| Video engagement | Off | No embedded YouTube videos. |
| File downloads | **Off** | `file_download` includes the name and area. |

If you leave on an option that the site already sends, **every event is counted twice**.

### 6.2 Custom dimensions and metrics

_Data display → Custom definitions_. Without this step the parameters arrive (you see them in DebugView) but **do not show up in reports or Explorations**. For each parameter: _Create custom dimension_, the display name, the scope and the exact parameter name.

- **Event scope** for almost everything: `page_type`, `page_language`, `article_slug`, `link_location`, `metric_name`…
- **User scope** for user properties: `color_scheme`, `viewport_class`, `browser_language`.
- **Metrics** (numbers that are summed or averaged): `engaged_time_sec`, `read_time_sec`, `max_scroll_percent`, `metric_value`, `search_results`, with their unit.

A standard property allows 50 event-scoped and 25 user-scoped dimensions. Do not register parameters with near-unique values (IDs, timestamps): they fill the report with "(other)" rows.

Dimensions are **not retroactive**: they start filling in when you create them.

### 6.3 Privacy settings

Under _Data collection and modification_:

- **Data retention**: 14 months (the maximum in a standard property; the other option is 2). It affects Explorations; standard reports use aggregated data and do not expire. Turn on "Reset user data on new activity" only if you want the countdown to restart on every visit.
- **Data collection → Google Signals**: off. Turning it on links visits to signed-in Google accounts, a purpose much harder to justify.
- **Granular location and device data collection**: you can turn it off per region. Without it, GA4 does not store city, device model, OS version or screen resolution.
- **Ads personalisation**: turn it off for every region if you do not use Google Ads.
- **Data deletion requests**: this is where you delete data if a visitor exercises their right to erasure.

In _Account settings_ review Google's **data processing amendment** (the account admin accepts it) and leave unticked any data sharing with Google you do not need.

### 6.4 Checking the data

- _Admin → Data display → DebugView_ shows in real time the events of whoever is browsing with GTM's preview, with all their parameters. It is the way to verify that each event carries what it should.
- _Reports → Realtime_ shows the visits of the last 30 minutes.
- Regular reports take up to 24-48 hours to process.

## 7. Common mistakes

| Symptom | Likely cause |
| --- | --- |
| The first page shows up twice | `send_page_view` is not `false` on the Google tag, or enhanced measurement still has "browser history" on. |
| Pages carry the previous page's title | The `page_view` is sent on `NavigationEnd`, before the page sets its title. |
| There are `_ga` cookies before accepting | `consent default` comes after loading GTM, or `gtag` does not push `arguments`. |
| Consent does not change in Tag Assistant | `dataLayer.push({ ... })` is used instead of `gtag('consent', 'update', { ... })`. |
| An event carries another's parameters | GTM's data model keeps old keys (section 4.5). |
| No tag fires at all | `dataLayer.push({ 'gtm.start': …, event: 'gtm.js' })` is missing. |
| Tag Assistant does not connect | Expected in basic mode until you accept cookies. |
| There are requests to Google before accepting | A `<script src="…gtm.js">` or GTM's `<noscript>` is still in the HTML (in basic mode they must not be there). |
| Parameters do not appear in reports | They are not registered as custom dimensions, or were registered less than 24 h ago. |
| `window is not defined` error at build time | Some service touches the browser during SSR: use `isPlatformBrowser` or `afterNextRender`. |
| Local visits pollute the data | Create an internal traffic filter in GA4, or a separate stream for development. |

## 8. Final checklist

- [ ] `consent default` with everything denied **before** loading GTM.
- [ ] Basic mode: GTM only downloads after acceptance, and there is no GTM `<noscript>`.
- [ ] The stored choice is applied with `consent update`, also before GTM.
- [ ] The banner has _Reject_ in the first layer, with the same weight as _Accept_.
- [ ] Categories off by default and a table with every cookie, provider, purpose and duration.
- [ ] A permanent link to change or withdraw consent.
- [ ] On withdrawal, the `_ga*` cookies are deleted.
- [ ] Ask again after 24 months at most (here, 12).
- [ ] Virtual page views with the right title and referrer; "browser history" off.
- [ ] `send_page_view: false` on the Google tag.
- [ ] Enhanced measurement options that duplicate events, off.
- [ ] Custom dimensions and metrics registered.
- [ ] Data retention, Google Signals and granular data reviewed.
- [ ] A privacy policy that mentions Google Analytics, the purpose, the legal basis (consent), transfers to the US and how to withdraw consent.
- [ ] Tested with Tag Assistant and DebugView, rejecting too.

With this the site measures an Angular SPA properly and Google receives nothing from anyone who has not said yes. All the code is in [this site's repository](https://github.com/nonodev96/nonodev96.github.io), under `src/app/services/analytics/`, and the GTM container ready to import is in `docs/gtm-contenedor.json`.
