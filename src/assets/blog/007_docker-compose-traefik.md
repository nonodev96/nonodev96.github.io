---
postId: 007
filename: "007_docker-compose-traefik.md"
layout: "post"
title: "De Docker Compose a producción con Traefik"
cover: "/assets/development/cover.png"
slug: "docker-compose-produccion-traefik"
chips:
  - label: "2026-12-20"
    icon: "pi pi-calendar"
  - label: "35 min"
    icon: "pi pi-clock"
authors:
  - id: 0
    name: "nonodev96"
    image: "/assets/development/avatar.png"
categories:
  - DevOps
  - Docker
keywords:
  - Docker
  - Docker Compose
  - Traefik
  - TLS
  - Backups
  - Observabilidad
summary: "Lo que hay que añadir a un docker-compose.yml para que aguante en producción, contado con mi propio servidor self-hosted: un ejemplo mínimo con HTTPS que funciona, Traefik como única puerta de entrada, middlewares de seguridad, una red por servicio, proxy del socket de Docker, cortafuegos, límites de recursos, secretos, observabilidad, backups cifrados con restic y actualizaciones sin sustos."
description: "Lo que le falta a tu docker-compose.yml para producción: HTTPS con Traefik, redes por servicio, cortafuegos, límites, secretos, backups y actualizaciones."
---

Un `docker-compose.yml` que funciona en tu portátil no está listo para estar encendido meses en un servidor con un dominio público. Faltan cosas que no se notan hasta que fallan: HTTPS, un contenedor que se come toda la RAM, logs que llenan el disco o una base de datos que se corrompe sin copia de seguridad.

En esta entrada recorro lo que he ido añadiendo a mi propio servidor, que corre más de sesenta contenedores (Vaultwarden, Nextcloud, GitLab, Keycloak, Grafana, n8n…) con un único Docker Compose y [Traefik](https://traefik.io/traefik/) delante. Empieza con un ejemplo mínimo que puedes copiar y levantar, y después va añadiendo capas.

## La arquitectura

La regla principal: **Traefik es la única puerta de entrada**. Es el único contenedor que publica puertos al host, y cualquier petición pasa por él antes de llegar a una aplicación.

```mermaid
graph TD
  I[Internet] -->|80 / 443| T[Traefik]
  T --> CS[CrowdSec<br/>WAF / bouncer]
  T --> OA[oauth2-proxy<br/>+ Keycloak]
  T -->|net-vaultwarden| VW[Vaultwarden]
  T -->|net-nextcloud| NC[Nextcloud]
  T -->|net-observability| GF[Grafana]
  NC -->|nextcloud-network, internal| NDB[(Postgres)]
  B[backup] -.-> NDB
```

## 0. Un ejemplo mínimo que funciona

Antes de entrar en detalle, este es el esqueleto completo: Traefik con HTTPS automático de Let's Encrypt y una aplicación de prueba ([whoami](https://github.com/traefik/whoami)) detrás. Con un dominio que apunte a tu servidor y estos tres ficheros, `docker compose up -d` deja una web con HTTPS funcionando.

```text estructura
.
├── docker-compose.yml
└── traefik/
    ├── traefik.yml      # configuración estática
    └── dynamic.yml      # routers, middlewares y servicios
```

```yaml docker-compose.yml
x-logging: &default-logging
  driver: json-file
  options:
    max-size: "10m"
    max-file: "3"

services:
  traefik:
    image: traefik:v3.8
    restart: unless-stopped
    logging: *default-logging
    security_opt:
      - no-new-privileges:true
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./traefik/traefik.yml:/etc/traefik/traefik.yml:ro
      - ./traefik/dynamic.yml:/etc/traefik/dynamic.yml:ro
      - letsencrypt:/letsencrypt
    networks: [net-whoami]
    healthcheck:
      test: ["CMD", "traefik", "healthcheck", "--ping"]
      interval: 10s
      timeout: 5s
      retries: 3

  whoami:
    image: traefik/whoami:v1.11
    restart: unless-stopped
    logging: *default-logging
    deploy:
      resources:
        limits:
          cpus: "0.25"
          memory: 64M
    networks: [net-whoami]   # sin ports: solo Traefik llega hasta aquí

networks:
  net-whoami: {}

volumes:
  letsencrypt: {}
```

```yaml traefik/traefik.yml
entryPoints:
  web:
    address: ":80"
    http:
      redirections:
        entryPoint:
          to: websecure
          scheme: https
  websecure:
    address: ":443"

providers:
  file:
    filename: /etc/traefik/dynamic.yml
    watch: true

certificatesResolvers:
  letsencrypt:
    acme:
      email: admin@example.com    # cámbialo por el tuyo
      storage: /letsencrypt/acme.json
      tlsChallenge: {}

ping: {}

log:
  level: INFO
```

```yaml traefik/dynamic.yml
http:
  routers:
    whoami:
      rule: "Host(`whoami.example.com`)"
      entryPoints: [websecure]
      service: whoami
      tls:
        certResolver: letsencrypt

  services:
    whoami:
      loadBalancer:
        servers:
          - url: "http://whoami:80"
```

```bash
docker compose config --quiet   # valida el fichero antes de arrancar
docker compose up -d
docker compose ps               # los dos servicios, "healthy" el de Traefik
curl -I https://whoami.example.com
```

He probado esta configuración de Traefik en local: redirige HTTP a HTTPS, sirve `whoami` por su dominio y devuelve 404 a cualquier otro. El resto de la entrada explica cada pieza y lo que le falta a este esqueleto para un servidor de verdad.

## 1. Traefik como reverse proxy

Traefik se configura en dos ficheros:

- **Estático** (`traefik.yml`): se lee al arrancar. Define los _entrypoints_ (puertos), los _providers_ (de dónde saca las rutas), logs y métricas. Si lo cambias, hay que reiniciar Traefik.
- **Dinámico** (`dynamic.yml`): routers, middlewares y servicios. Se recarga en caliente al guardarlo.

En mi servidor el fichero estático añade el dashboard, un log de acceso en JSON sin credenciales y métricas para Prometheus:

```yaml Config/traefik-static.yml
api:
  dashboard: true
  insecure: false        # el dashboard nunca sin protección

accessLog:
  filePath: /var/log/traefik/access.log
  format: json
  fields:
    headers:
      defaultMode: keep
      names:
        Authorization: drop   # no guardar credenciales en los logs
        Cookie: drop
        X-Api-Key: drop

metrics:
  prometheus:
    buckets: [0.1, 0.3, 1.2, 5.0]

ping:
  entryPoint: traefik    # :8080, no publicado al host
```

### Sin `docker.sock`: rutas en un fichero

Mucha gente usa el _provider_ de Docker y declara las rutas con `labels` en cada contenedor. Yo lo quité: así Traefik **no necesita montar `/var/run/docker.sock`**, que da control total sobre el host a quien lo tenga. Todas las rutas viven en `dynamic.yml`, en un solo sitio y revisables de un vistazo. A cambio, cada servicio nuevo son dos bloques más en ese fichero:

```yaml Config/traefik-dynamic.yml
http:
  routers:
    vaultwarden:
      rule: "Host(`vw.example.com`)"
      entryPoints: [websecure]
      middlewares: [secure-media@file]
      service: vaultwarden-svc
      tls: {}

  services:
    vaultwarden-svc:
      loadBalancer:
        servers:
          - url: "http://vaultwarden:80"
        passHostHeader: true
```

Traefik encuentra `vaultwarden` por su nombre de servicio en la red de Docker; el contenedor no publica ningún puerto.

### Varias rutas en el mismo dominio

Cuando una aplicación tiene varias piezas bajo el mismo dominio, cada `PathPrefix` es un router con **prioridad** explícita, y el router general queda el último:

```yaml Config/traefik-dynamic.yml
http:
  routers:
    n8n_webhook:                 # webhooks públicos: sin login
      rule: "Host(`n8n.example.com`) && PathPrefix(`/webhook`)"
      priority: 20
      middlewares: [secure-media@file]
      service: n8n-svc
      tls: {}

    n8n:                         # el editor: detrás de Keycloak
      rule: "Host(`n8n.example.com`)"
      priority: 1
      middlewares: [secure-public@file]
      service: n8n-svc
      tls: {}
```

## 2. TLS

Con `web` redirigiendo a `websecure`, solo falta el certificado. Hay dos formas:

**Let's Encrypt automático.** Es lo del ejemplo mínimo: Traefik pide y renueva los certificados solo. `tlsChallenge` basta para un dominio por router. Para un certificado comodín (`*.example.com`), que cubre todos los subdominios a la vez, hace falta el reto DNS, con un token de la API de tu proveedor DNS:

```yaml traefik.yml
certificatesResolvers:
  letsencrypt:
    acme:
      email: admin@example.com
      storage: /letsencrypt/acme.json
      dnsChallenge:
        provider: cloudflare   # lee CF_DNS_API_TOKEN del entorno
```

```yaml dynamic.yml
http:
  routers:
    dashboard:
      rule: "Host(`traefik.example.com`)"
      service: api@internal
      tls:
        certResolver: letsencrypt
        domains:
          - main: "example.com"
            sans: ["*.example.com"]
```

Guarda `acme.json` en un volumen (y en el backup): si se pierde, Traefik vuelve a pedir todos los certificados y puedes chocar con los [límites de Let's Encrypt](https://letsencrypt.org/docs/rate-limits/).

**Certificados propios.** Es lo que uso en local: los genero con [mkcert](https://github.com/FiloSottile/mkcert), los monto en el contenedor (`./Config/certs:/etc/certs:ro`) y los declaro en la configuración dinámica:

```yaml dynamic.yml
tls:
  certificates:
    - certFile: /etc/certs/example.com.crt
      keyFile: /etc/certs/example.com.key
```

## 3. Middlewares: seguridad antes de llegar a la app

Los middlewares procesan la petición antes de pasarla al servicio. En vez de repetirlos en cada router, los agrupo en **cadenas** según el tipo de aplicación:

```yaml Config/traefik-dynamic.yml
http:
  middlewares:
    rate-limit:
      rateLimit:
        average: 50
        burst: 100

    security-headers:
      headers:
        stsSeconds: 15768000
        stsIncludeSubdomains: true
        stsPreload: true
        forceSTSHeader: true
        frameDeny: true
        contentTypeNosniff: true
        referrerPolicy: strict-origin-when-cross-origin
        customResponseHeaders:
          Server: ""          # no anunciar la tecnología
          X-Powered-By: ""

    # Apps con clientes móviles o API (Vaultwarden, Nextcloud, GitLab):
    # no se les puede poner un login web delante sin romper esos clientes
    secure-media:
      chain:
        middlewares: [crowdsec, rate-limit, security-headers, compress]

    # Herramientas solo para mí, desde el navegador: login con Keycloak
    secure-public:
      chain:
        middlewares: [crowdsec, rate-limit, auth-oauth2proxy, security-headers, compress]

    # Paneles de administración (Traefik, Prometheus): IP de confianza + basic auth
    secure-private:
      chain:
        middlewares: [crowdsec, ipAllowListAdmin, dashboard-basic-auth, security-headers, compress]
```

| Cadena | Para qué | Ejemplos |
| --- | --- | --- |
| `secure-media` | Apps con su propio login y clientes nativos | Vaultwarden, Nextcloud, GitLab, Jellyfin |
| `secure-public` | Herramientas de navegador sin usuarios propios | n8n (editor), Uptime Kuma, Open WebUI |
| `secure-private` | Paneles de administración | Traefik, Prometheus, Grafana |

- **[CrowdSec](https://www.crowdsec.net/)** lee el access log de Traefik, detecta patrones de ataque (fuerza bruta, escaneos, CVE conocidas) y bloquea esas IP con un _bouncer_ en forma de plugin de Traefik.
- **`forwardAuth` con oauth2-proxy** manda una subpetición por cada request: si no hay sesión válida, el usuario acaba en el login de Keycloak.

```yaml Config/traefik-dynamic.yml
http:
  middlewares:
    auth-oauth2proxy:
      forwardAuth:
        address: "http://oauth2_proxy:4180/oauth2/auth"
        trustForwardHeader: true
        authResponseHeaders:
          - X-Auth-Request-User
          - X-Auth-Request-Email
```

- Las cabeceras de seguridad son genéricas a propósito. Una CSP estricta global rompería apps que ya envían la suya; esas van en un middleware aparte, solo para la app que lo necesita.

## 4. Una red por servicio

Antes tenía una única red `backend` con veinte servicios: cualquiera de ellos podía hablar con Vaultwarden directamente, sin pasar por Traefik. Ahora cada aplicación tiene su propia red, compartida solo con Traefik, y las bases de datos van en redes `internal: true`, sin salida a internet:

```yaml docker-compose.yml
networks:
  proxy: {}                  # solo para lo que necesita salir a internet
  net-nextcloud: {}          # Traefik <-> Nextcloud
  nextcloud-network:         # Nextcloud <-> su Postgres
    internal: true

services:
  nextcloud:
    networks: [net-nextcloud, nextcloud-network]

  nextcloud_postgres:
    networks: [nextcloud-network]   # inalcanzable desde Traefik y desde internet
```

Si una aplicación queda comprometida, el atacante solo ve su base de datos, no las del resto.

### El API de Docker, solo lectura

Algunas herramientas necesitan ver los contenedores (Homarr, Uptime Kuma, Promtail). En lugar de montarles `docker.sock`, hablan con [docker-socket-proxy](https://github.com/Tecnativa/docker-socket-proxy), que solo deja pasar las llamadas de lectura que activas:

```yaml docker-compose.yml
services:
  docker_socket_proxy:
    image: tecnativa/docker-socket-proxy:3.4
    read_only: true
    environment:
      CONTAINERS: 1      # listar e inspeccionar contenedores
      EVENTS: 1
      INFO: 1
      PING: 1
      VERSION: 1
      # POST, EXEC, BUILD, IMAGES, VOLUMES... siguen deshabilitados
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    networks: [socket-proxy]

networks:
  socket-proxy:
    internal: true
```

### Ojo con el cortafuegos

Docker escribe sus propias reglas de iptables para los puertos publicados, y **se salta UFW**: un `ports: ["5432:5432"]` deja Postgres abierto a internet aunque `ufw deny 5432` diga lo contrario. Por eso la regla de oro es que solo Traefik tenga `ports:`. Si necesitas un puerto solo para ti, publícalo en localhost (`"127.0.0.1:5432:5432"`) y entra por un túnel SSH.

## 5. Límites de recursos y endurecimiento

Sin límites, un servicio con una fuga de memoria tumba el servidor entero. Cada servicio lleva un bloque como este:

```yaml docker-compose.yml
x-logging: &default-logging
  driver: json-file
  options:
    max-size: "10m"   # sin esto los logs de Docker no rotan
    max-file: "3"

services:
  vaultwarden:
    image: vaultwarden/server:1.37.5-alpine   # versión fija, nunca :latest
    logging: *default-logging
    restart: unless-stopped
    deploy:
      resources:
        limits:
          cpus: "1"
          memory: 512M
    security_opt:
      - no-new-privileges:true
    healthcheck:
      test: ["CMD", "wget", "--spider", "-q", "http://localhost:80/alive"]
      interval: 30s
      timeout: 5s
      retries: 3
      start_period: 20s
```

| Opción | Qué evita |
| --- | --- |
| `deploy.resources.limits` | Que un contenedor se coma la RAM o la CPU del servidor. Docker Compose v2 lo aplica también fuera de Swarm |
| `restart: unless-stopped` | Que un fallo al arrancar deje el servicio caído hasta que entres a mano |
| `no-new-privileges` | Que un proceso del contenedor gane privilegios (por ejemplo, con binarios `setuid`) |
| `logging` con `max-size` | Que los logs llenen el disco en unos meses |
| `healthcheck` | Que Docker dé por bueno un proceso vivo que no responde |
| Versión fija de la imagen | Que un `pull` traiga una versión mayor con cambios incompatibles |
| `read_only: true` | Que alguien escriba en el sistema de ficheros del contenedor (cuando la imagen lo permite) |

## 6. Secretos

- Todo lo sensible va en un `.env` que **no** se sube al repositorio; en su lugar se sube un `.env.example` con las claves vacías.
- Docker Compose interpola `${VARIABLE}` desde `.env`, y `${VARIABLE:-valor}` da un valor por defecto.
- `chmod 600 .env` para que solo tu usuario pueda leerlo.
- Para ficheros (claves privadas, contraseñas de basic auth), móntalos con `:ro`.

```ini .env.example
PROJECT_NAME=nonodev96
TZ=Europe/Madrid
RESTIC_PASSWORD=
NEXTCLOUD_DB_USER=
NEXTCLOUD_DB_PASSWORD=
```

## 7. Observabilidad y alertas

Un servidor que nadie mira falla en silencio. Traefik expone métricas para Prometheus, `node_exporter` las del host, y Alertmanager avisa cuando algo va mal:

```yaml Config/prometheus/prometheus.yml
scrape_configs:
  - job_name: "traefik"
    static_configs:
      - targets: ["traefik:8080"]

  - job_name: "node_exporter"
    static_configs:
      - targets: ["node_exporter:9100"]
```

```yaml Config/prometheus/alert.rules
groups:
  - name: service-availability
    rules:
      - alert: ServiceDown
        expr: up == 0
        for: 2m
        labels:
          severity: critical
        annotations:
          summary: "{{ $labels.job }} lleva caído más de 2 minutos"

      - alert: TraefikTargetMissing
        expr: absent(up{job="traefik"})
        for: 1m
        labels:
          severity: critical
```

Grafana dibuja los paneles y Loki con Promtail centraliza los logs de todos los contenedores, así no hace falta ir uno a uno con `docker logs`.

## 8. Backups automáticos con restic

Un contenedor `backup` hace cada noche, con cron:

1. Un **volcado lógico** de cada base de datos (`pg_dumpall` en Postgres, `mysqldump --single-transaction` en MariaDB). Un volcado es consistente y portable entre versiones; copiar los ficheros de una base de datos en marcha no lo es.
2. **`restic backup`** de esos volcados, de los volúmenes sin base de datos (Vaultwarden, repos de GitLab…) y del `.env` y la configuración. restic cifra y deduplica: cada copia diaria solo ocupa lo que ha cambiado.
3. **`restic forget --prune`** con una retención de 7 diarias, 4 semanales y 6 mensuales.

```bash Apps/backup/backup.sh
pg_backup() {
  local name="$1" host="$2" user="$3" password="$4"
  PGPASSWORD="$password" pg_dumpall -h "$host" -U "$user" \
    | gzip > "/backups/dumps/pg_${name}.sql.gz"
}

pg_backup nextcloud nextcloud_postgres "$NEXTCLOUD_DB_USER" "$NEXTCLOUD_DB_PASSWORD"

restic backup /backups/dumps /volumes /secrets --tag automated
restic forget --keep-daily 7 --keep-weekly 4 --keep-monthly 6 --prune
```

```yaml docker-compose.yml
services:
  backup:
    build: ./Apps/backup
    restart: unless-stopped
    environment:
      BACKUP_SCHEDULE: "30 3 * * *"
      RESTIC_REPOSITORY: ${RESTIC_REPOSITORY:-/repo}
      RESTIC_PASSWORD: ${RESTIC_PASSWORD}
    volumes:
      - vaultwarden_data:/volumes/vaultwarden:ro   # solo lectura
    networks: [proxy, nextcloud-network]           # alcanza cada BD aislada
```

Tres lecciones:

- **Un backup en el mismo disco no es un backup.** `RESTIC_REPOSITORY` debe apuntar fuera del servidor (`s3:`, `sftp:`, `rclone:`…).
- **Guarda `RESTIC_PASSWORD` aparte**, en un gestor de contraseñas. Sin ella los backups no se pueden descifrar.
- **Un backup que nunca has restaurado no sabes si funciona.** Prueba a restaurar de vez en cuando:

```bash
docker compose exec backup restic snapshots
docker compose exec backup restic dump latest /backups/dumps/pg_nextcloud.sql.gz \
  | gunzip \
  | docker compose exec -T nextcloud_postgres psql -U "$NEXTCLOUD_DB_USER" -d postgres
```

## 9. Actualizar sin sustos

Con las versiones fijadas, actualizar es un cambio deliberado:

```bash
# 1. Lee las notas de la versión nueva (cambios incompatibles, migraciones)
# 2. Haz un backup en ese momento
docker compose exec backup /usr/local/bin/backup.sh
# 3. Cambia el tag en docker-compose.yml y aplica solo ese servicio
docker compose pull vaultwarden
docker compose up -d vaultwarden
# 4. Comprueba que arranca sano
docker compose ps vaultwarden
docker compose logs --tail=50 vaultwarden
```

Cuidado con los **saltos de versión mayor** de las bases de datos: pasar Postgres de la 16 a la 19 sobre datos existentes no es cambiar el tag, necesita `pg_upgrade` o volcar y restaurar. Y algunas aplicaciones, como Nextcloud, solo se pueden actualizar de una versión mayor en una.

## Lista de comprobación

- [ ] Solo Traefik publica puertos; ningún otro servicio tiene `ports:` hacia fuera.
- [ ] Todo HTTP redirige a HTTPS y los certificados se renuevan solos.
- [ ] Ningún contenedor de aplicación monta `/var/run/docker.sock`; quien lo necesite va por un proxy de solo lectura.
- [ ] Los paneles de administración tienen autenticación además de la de la propia app.
- [ ] Cada app tiene su red, y las bases de datos están en redes `internal: true`.
- [ ] Todos los servicios tienen límites de CPU y memoria, `restart`, healthcheck y rotación de logs.
- [ ] Las imágenes usan versiones fijas.
- [ ] Los secretos están en `.env`, que no se sube al repositorio (sí un `.env.example`).
- [ ] Hay métricas y alertas para cuando un servicio se cae.
- [ ] Hay backups automáticos, cifrados, fuera del servidor, y has probado a restaurarlos.

## Referencias

- [Documentación de Traefik](https://doc.traefik.io/traefik/)
- [Traefik: Let's Encrypt](https://doc.traefik.io/traefik/https/acme/)
- [Docker Compose: deploy y recursos](https://docs.docker.com/reference/compose-file/deploy/)
- [Docker y los cortafuegos con iptables](https://docs.docker.com/engine/network/packet-filtering-firewalls/)
- [CrowdSec y Traefik](https://docs.crowdsec.net/docs/next/getting_started/install_crowdsec/)
- [docker-socket-proxy](https://github.com/Tecnativa/docker-socket-proxy)
- [restic](https://restic.readthedocs.io/)
