# Analítica y cookies

La web usa Google Tag Manager (`GTM-MS4QGRW7`) con **Google Consent Mode v2**
en su modo avanzado: GTM se carga siempre, todo empieza denegado y no se
guarda ninguna cookie hasta que el visitante acepta en el aviso de cookies.

| Pieza | Dónde |
| --- | --- |
| Consentimiento por defecto y carga de GTM | `src/index.html` |
| Elección del visitante y `consent update` | `src/app/services/analytics/consent.service.ts` |
| Aviso de cookies (ES/EN) | `src/app/components/cookie-consent/` |
| Eventos al `dataLayer` | `src/app/services/analytics/analytics.service.ts` |
| Contenedor de GTM listo para importar | `docs/gtm-contenedor.json` |

## Puesta en marcha en GTM y GA4

1. **GA4**: el flujo web de la propiedad tiene el ID de medición
   `G-9G5X87TVTJ` (*Administrar → Flujos de datos → Web*).
2. **Medición mejorada** del mismo flujo: desactiva *Cambios de página basados
   en eventos del historial del navegador*, *Desplazamientos*, *Clics
   salientes*, *Búsqueda en el sitio* y *Descargas de archivos*. La web ya los
   envía con más detalle y, si no, se contarían dos veces.
3. **GTM**: *Administrar → Importar contenedor*, elige
   `docs/gtm-contenedor.json`, el espacio de trabajo actual y la opción
   **Combinar → Cambiar el nombre de los conflictos**.
4. La variable **GA4 - ID de medición** ya trae `G-9G5X87TVTJ`. Si algún día
   cambias de propiedad, cambia el ID solo ahí.
5. *Vista previa* con Tag Assistant, navega por la web, acepta las cookies y
   comprueba en GA4 *DebugView* que llegan `page_view` y el resto de eventos.
   Después, *Enviar → Publicar*.
6. **Dimensiones personalizadas** (GA4 → *Administrar → Definiciones
   personalizadas*). Sin esto los parámetros llegan pero no salen en los
   informes. Las recomendadas:

   | Nombre | Parámetro | Ámbito |
   | --- | --- | --- |
   | Tipo de página | `page_type` | Evento |
   | Idioma de la página | `page_language` | Evento |
   | Tipo de navegación | `navigation_type` | Evento |
   | Artículo | `article_slug` | Evento |
   | Etiquetas del artículo | `article_tags` | Evento |
   | Tema del blog | `blog_topic` | Evento |
   | Ubicación del enlace | `link_location` | Evento |
   | Elemento | `item_name` | Evento |
   | Red social | `social_network` | Evento |
   | Profundidad de scroll | `percent_scrolled` | Evento |
   | Tipo de filtro / Valor | `filter_type` / `filter_value` | Evento |
   | Métrica Web Vitals | `metric_name` | Evento |
   | Valoración Web Vitals | `metric_rating` | Evento |
   | Elemento Web Vitals | `debug_target` | Evento |
   | Tema de color | `color_scheme` | Usuario |
   | Tipo de pantalla | `viewport_class` | Usuario |
   | Idioma del navegador | `browser_language` | Usuario |

   Y como **métricas personalizadas** (ámbito evento): `engaged_time_sec`
   (segundos), `max_scroll_percent`, `read_time_sec` (segundos),
   `metric_value` (ms; CLS x1000) y `search_results`.

7. Opcional: en *Administrar → Agrupaciones de contenido* no hace falta nada,
   `content_group` ya llega con cada página (`home`, `projects`, `blog_post`…).

## Eventos

Todos van al `dataLayer`. GTM los reenvía a GA4 con el mismo nombre, salvo
`virtual_page_view`, que llega a GA4 como `page_view`.

| Evento | Cuándo | Parámetros |
| --- | --- | --- |
| `virtual_page_view` | Cada página, también al navegar dentro de la SPA. Espera a que la página tenga su título real. | `page_location`, `page_path`, `page_title`, `page_referrer` (la página anterior de la SPA), `page_type`, `content_group`, `page_language`, `navigation_type` (`initial`, `spa`, `back_forward`), `page_number`, `article_slug`, `article_published`, `article_tags`, `blog_topic` |
| `page_engagement` | Al salir de una página o cerrar la pestaña (si estuvo visible ≥ 1 s). | `engaged_time_sec` (solo con la pestaña visible), `max_scroll_percent`, `exit_reason` |
| `scroll_depth` | Una vez por página al pasar del 25, 50, 75, 90 y 100 %. | `percent_scrolled`, `page_path`, `page_type` |
| `article_read` | Post del blog leído: 90 % de scroll y ≥ 30 s visible. | `article_slug`, `read_time_sec` |
| `outbound_click` | Enlace a otro dominio (también con la rueda del ratón). | `link_url`, `link_domain`, `link_text`, `link_location`, `item_name`, `social_network` |
| `file_download` | Enlace a un PDF, ZIP, imagen… y descarga de un QR, del CSV del Pomodoro o de un archivo del editor de PDF o del de imágenes (solo el formato, ni el nombre ni el contenido). | `file_name`, `file_extension`, `link_url`, `link_text`, `link_location`, `item_name` |
| `contact_click` | Botón «Escríbeme» del CV y enlaces `mailto:` o `tel:`. | `contact_method`, `link_location` |
| `language_switch` | Cambio ES ↔ EN. | `language_from`, `language_to`, `page_path` |
| `navigation_click` | Menú principal y logo. | `link_text`, `link_url`, `link_location` |
| `select_content` | Clic en una tarjeta interna o en un post. | `content_type`, `item_id`, `item_name`, `link_location` |
| `filter_select` | Filtros de charlas y temas del blog. | `filter_type`, `filter_value`, `link_location` |
| `search` | Búsqueda en el blog o en toda la web (1,2 s después de dejar de escribir). | `search_term`, `search_results`, `blog_topic` |
| `code_copy` | Botón "Copiar" de un bloque de código o copia seleccionando. | `copy_method`, `code_language` |
| `commit_open` | Enlace a un commit en «Historial de Git». Sin su dirección, que puede ser de un repositorio privado. | `link_location` |
| `page_not_found` | Post que no existe. La página 404 llega como `page_type = not_found`. | `page_path` |
| `exception` | Error de JavaScript de la propia web. | `description`, `fatal` |
| `web_vitals` | LCP, INP, CLS, FCP y TTFB de visitantes reales. | `metric_name`, `metric_value`, `metric_rating`, `metric_id`, `debug_target` (selector del elemento culpable), `lcp_resource_ms`, `lcp_render_delay_ms`, `inp_interaction_type`, `inp_input_delay_ms`, `inp_processing_ms`, `inp_presentation_ms` |
| `user_context` | Una vez por visita. Se guarda también como propiedades de usuario. | `color_scheme`, `reduced_motion`, `viewport_class`, `browser_language`, `connection_type`, `save_data` |
| `consent_update` | El visitante acepta, rechaza o guarda su selección. | `consent_method` (`accept_all`, `reject_all`, `custom`), `consent_analytics`, `consent_marketing` |

Para medir un botón nuevo no hace falta tocar el servicio: basta con atributos
`data-analytics-*` en el HTML.

```html
<button data-analytics-event="filter_select"
        data-analytics-filter-type="talk_kind"
        [attr.data-analytics-filter-value]="kind">…</button>
```

`data-analytics-location="hero"` fija la zona de los clics de dentro y
`data-analytics-item="Nombre"` el nombre de una tarjeta.

## Consentimiento

- Por defecto: `analytics_storage`, `ad_storage`, `ad_user_data` y
  `ad_personalization` denegados; `wait_for_update: 500`.
- La elección se guarda en `localStorage` (`nn-consent`) durante 12 meses y se
  aplica en `src/index.html` antes de que arranque GTM, así que en las
  siguientes visitas la primera página ya se mide con su consentimiento.
- Si el visitante retira el permiso, se borran las cookies `_ga*`, `_gid`,
  `_gat*` y `_gcl*`.
- Modo **avanzado** de Consent Mode: `nnLoadGtm()` (en `src/index.html`) carga
  GTM en todas las visitas. Sin permiso, GA4 recibe avisos sin cookies ni
  identificadores, que usa para estimar las visitas de quien no acepta
  (modelado de comportamiento, en *Administrar → Configuración de datos →
  Recogida de datos*). Al aceptar o rechazar, `ConsentService` envía
  `consent update` sin recargar la página.
- Para volver al modo **básico** (nada de Google sin permiso), en
  `src/index.html` llama a `nnLoadGtm(choice)` solo si
  `choice.analytics || choice.marketing`, como antes de diciembre de 2026.
- Para volver a preguntar a todo el mundo (por ejemplo, al añadir una
  categoría), sube `CONSENT_VERSION` en `consent.service.ts` y el `c.v === 1`
  de `src/index.html`.

## Favicon

`src/icons/favicon.svg` es el original. Tras cambiarlo, regenera el ICO y los
PNG con `node scripts/favicon.mjs`. Todo lo que hay en `src/icons` se publica
en la raíz de la web.
