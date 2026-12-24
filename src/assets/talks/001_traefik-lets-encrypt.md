---
title: "Traefik y Let's Encrypt paso a paso"
summary: "De un contenedor en un puerto suelto a varias aplicaciones con dominio propio y HTTPS que se renueva solo."
---

<!-- .slide: class="cover" -->

<p class="eyebrow">Docker / Traefik / HTTPS</p>

# Traefik y Let's Encrypt paso a paso

<p class="lead">De un puerto suelto a varias aplicaciones con dominio propio y HTTPS.</p>

Nota: Preguntar quién ha usado Docker Compose y quién ha configurado un proxy inverso alguna vez.

---

## Cada aplicación, un puerto

<div class="cols">
<div>

### Sin proxy inverso

- `servidor:3000` es el panel
- `servidor:8080` es la nube
- `servidor:8443` ya no te acuerdas

</div>
<div>

### Con proxy inverso

- `panel.example.com`
- `nube.example.com`
- Solo se abren el 80 y el 443 <!-- .element: class="fragment" -->

</div>
</div>

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 1</p>

## Traefik

---

## El camino de una petición

<ol class="flow">
<li><strong>Entrypoint</strong> El puerto por el que entra</li>
<li><strong>Router</strong> La regla que decide a dónde va</li>
<li><strong>Middleware</strong> Lo que se hace por el camino</li>
<li><strong>Service</strong> El contenedor de destino</li>
</ol>

Las rutas salen de un **provider**: etiquetas de Docker o un fichero.

Nota: Volver a esta diapositiva cuando algo falle en la demo. Un 404 es del router y un 502, del service.

---

## Traefik en local

```yaml [1-2|3-7|8-10|11-12]
services:
  traefik:
    image: traefik:v3.8
    command:
      - --providers.docker=true
      - --providers.docker.exposedbydefault=false
      - --entrypoints.web.address=:80
    ports:
      # Lo único que se publica al exterior
      - "80:80"
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
```

Nota: El socket de Docker da control sobre el host aunque se monte en solo lectura.

---

## Una aplicación, cuatro etiquetas

```yaml [2|4|5|6|7]
  whoami:
    image: traefik/whoami
    labels:
      - traefik.enable=true
      - traefik.http.routers.whoami.rule=Host(`whoami.localhost`)
      - traefik.http.routers.whoami.entrypoints=web
      - traefik.http.services.whoami.loadbalancer.server.port=80
```

Sin `ports`: solo Traefik habla con ella.

---

<!-- .slide: class="divider" -->

<p class="eyebrow">Parte 2</p>

## Let's Encrypt

---

## Demuestra que el dominio es tuyo

| Reto | Cómo se comprueba | Cuándo usarlo |
| --- | --- | --- |
| **HTTP-01** | Una respuesta en el puerto 80 | El caso general |
| **TLS-ALPN-01** | Un certificado en el puerto 443 | Si el 80 está cerrado |
| **DNS-01** | Un registro TXT en tu DNS | Para `*.example.com` |

---

## HTTPS en Traefik

```yaml [1|2-4|5-6]
- --entrypoints.websecure.address=:443
- --certificatesresolvers.le.acme.email=tu@example.com
- --certificatesresolvers.le.acme.storage=/letsencrypt/acme.json
- --certificatesresolvers.le.acme.tlschallenge=true
# Entorno de pruebas: quítalo para el certificado real
- --certificatesresolvers.le.acme.caserver=https://acme-staging-v02.api.letsencrypt.org/directory
```

---

<p class="eyebrow">Por qué automatizarlo</p>

> Los certificados pasan de 90 a 64 días en febrero de 2027, y a 45 en febrero de 2028.

[Calendario de Let's Encrypt](https://letsencrypt.org/2025/12/02/from-90-to-45)
