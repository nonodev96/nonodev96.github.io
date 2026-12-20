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
  - label: "30 min"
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
summary: "Lo que hay que añadir a un docker-compose.yml para que aguante en producción, contado con mi propio servidor self-hosted: Traefik como única puerta de entrada, TLS, middlewares de seguridad, una red por servicio, límites de recursos, healthchecks, rotación de logs y backups cifrados con restic."
---

Un `docker-compose.yml` que funciona en tu portátil no está listo para estar encendido meses en un servidor con un dominio público. Faltan cosas que no se notan hasta que fallan: HTTPS, un contenedor que se come toda la RAM, logs que llenan el disco o una base de datos que se corrompe sin copia de seguridad.

En esta entrada recorro lo que he ido añadiendo a mi propio servidor, que corre más de sesenta contenedores (Vaultwarden, Nextcloud, GitLab, Keycloak, Grafana, n8n…) con un único Docker Compose y [Traefik](https://traefik.io/traefik/) delante.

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

## 1. Traefik como reverse proxy

Traefik se configura en dos ficheros:

- **Estático** (`traefik.yml`): se lee al arrancar. Define los _entrypoints_ (puertos), los _providers_ (de dónde saca las rutas), logs y métricas.
- **Dinámico** (`dynamic.yml`): routers, middlewares y servicios. Se recarga en caliente al guardarlo.

```yaml
# traefik.yml
api:
  dashboard: true
  insecure: false        # el dashboard nunca sin protección

providers:
  file:
    filename: /etc/traefik/dynamic.yml
    watch: true

entryPoints:
  web:
    address: ":80"
    http:
      redirections:      # todo HTTP se redirige a HTTPS
        entryPoint:
          to: websecure
          scheme: https
  websecure:
    address: ":443"

ping:
  entryPoint: traefik    # para el healthcheck

accessLog:
  filePath: /var/log/traefik/access.log
  format: json
  fields:
    headers:
      names:
        Authorization: drop   # no guardar credenciales en los logs
        Cookie: drop
```

Mucha gente usa el _provider_ de Docker y declara las rutas con `labels` en cada contenedor. Yo lo quité: así Traefik **no necesita montar `/var/run/docker.sock`**, que da control total sobre el host a quien lo tenga. Todas las rutas viven en `dynamic.yml`, en un solo sitio y revisables de un vistazo:

```yaml
# dynamic.yml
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
```

Traefik encuentra `vaultwarden` por su nombre de servicio en la red de Docker; el contenedor no publica ningún puerto.

## 2. TLS

Con `web` redirigiendo a `websecure`, solo falta el certificado. Hay dos formas:

**Certificados propios.** Es lo que uso ahora: los certificados se montan en el contenedor (`./Config/certs:/etc/certs:ro`) y para desarrollo local genero los míos con [mkcert](https://github.com/FiloSottile/mkcert). Se declaran en la configuración dinámica:

```yaml
tls:
  certificates:
    - certFile: /etc/certs/example.com.crt
      keyFile: /etc/certs/example.com.key
```

**Let's Encrypt automático.** Traefik puede pedir y renovar los certificados solo con ACME. Para un certificado comodín (`*.example.com`), que cubre todos los subdominios a la vez, hace falta el reto DNS:

```yaml
# traefik.yml
certificatesResolvers:
  letsencrypt:
    acme:
      email: admin@example.com
      storage: /letsencrypt/acme.json
      dnsChallenge:
        provider: cloudflare   # lee CF_DNS_API_TOKEN del entorno
```

```yaml
# dynamic.yml, en un router
tls:
  certResolver: letsencrypt
  domains:
    - main: "example.com"
      sans: ["*.example.com"]
```

Guarda `acme.json` en un volumen (y en el backup): si se pierde, Traefik vuelve a pedir todos los certificados y puedes chocar con los límites de Let's Encrypt.

## 3. Middlewares: seguridad antes de llegar a la app

Los middlewares procesan la petición antes de pasarla al servicio. En vez de repetirlos en cada router, los agrupo en **cadenas** según el tipo de aplicación:

```yaml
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

- **[CrowdSec](https://www.crowdsec.net/)** lee el access log de Traefik, detecta patrones de ataque (fuerza bruta, escaneos, CVE conocidas) y bloquea esas IP con un _bouncer_ en forma de plugin de Traefik.
- **`forwardAuth` con oauth2-proxy** manda una subpetición por cada request: si no hay sesión válida, el usuario acaba en el login de Keycloak. Así herramientas sin usuarios propios quedan protegidas.
- Las cabeceras de seguridad son genéricas a propósito. Una CSP estricta global rompería apps que ya envían la suya; esas van en un middleware aparte, solo para la app que lo necesita.

## 4. Una red por servicio

Antes tenía una única red `backend` con veinte servicios: cualquiera de ellos podía hablar con Vaultwarden directamente, sin pasar por Traefik. Ahora cada aplicación tiene su propia red, compartida solo con Traefik, y las bases de datos van en redes `internal: true`, sin salida a internet:

```yaml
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

## 5. Límites de recursos y endurecimiento

Sin límites, un servicio con una fuga de memoria tumba el servidor entero. Cada servicio lleva un bloque como este:

```yaml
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

- **`deploy.resources.limits`**: Docker Compose v2 los aplica también fuera de Swarm. Si el contenedor pasa de la memoria indicada, el kernel lo mata y `restart` lo levanta, en lugar de que se lleve el servidor por delante.
- **`restart: unless-stopped`**: con `on-failure:1`, un único fallo al arrancar Traefik dejaba todo el stack caído hasta que entraba a mano.
- **`no-new-privileges`**: impide que un proceso del contenedor gane privilegios (por ejemplo, con binarios `setuid`).
- **Rotación de logs**: con el ancla `x-logging` se aplica a todos los servicios con una línea. El driver por defecto no rota y, en meses, puede llenar el disco.
- **Healthchecks**: Docker sabe si el servicio responde, no solo si el proceso existe. Traefik usa el suyo con `traefik healthcheck --ping`.
- **Versiones fijas**: `:latest` puede traer una versión mayor con cambios incompatibles en cualquier `pull`.

## 6. Backups automáticos con restic

Un contenedor `backup` hace cada noche, con cron:

1. Un **volcado lógico** de cada base de datos (`pg_dumpall` en Postgres, `mysqldump --single-transaction` en MariaDB). Un volcado es consistente y portable entre versiones; copiar los ficheros de una base de datos en marcha no lo es.
2. **`restic backup`** de esos volcados, de los volúmenes sin base de datos (Vaultwarden, repos de GitLab…) y del `.env` y la configuración. restic cifra y deduplica: cada copia diaria solo ocupa lo que ha cambiado.
3. **`restic forget --prune`** con una retención de 7 diarias, 4 semanales y 6 mensuales.

```bash
pg_backup() {
  local name="$1" host="$2" user="$3" password="$4"
  PGPASSWORD="$password" pg_dumpall -h "$host" -U "$user" \
    | gzip > "/backups/dumps/pg_${name}.sql.gz"
}

pg_backup nextcloud nextcloud_postgres "$NEXTCLOUD_DB_USER" "$NEXTCLOUD_DB_PASSWORD"

restic backup /backups/dumps /volumes /secrets --tag automated
restic forget --keep-daily 7 --keep-weekly 4 --keep-monthly 6 --prune
```

```yaml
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

## Lista de comprobación

- [ ] Solo Traefik publica puertos; ningún otro servicio tiene `ports:`.
- [ ] Todo HTTP redirige a HTTPS y los certificados se renuevan solos (o tienes un recordatorio).
- [ ] Ningún contenedor de aplicación monta `/var/run/docker.sock`.
- [ ] Los paneles de administración tienen autenticación además de la de la propia app.
- [ ] Cada app tiene su red, y las bases de datos están en redes `internal: true`.
- [ ] Todos los servicios tienen límites de CPU y memoria, `restart`, healthcheck y rotación de logs.
- [ ] Las imágenes usan versiones fijas.
- [ ] Los secretos están en `.env`, que no se sube al repositorio (sí un `.env.example`).
- [ ] Hay backups automáticos, cifrados, fuera del servidor, y has probado a restaurarlos.

## Referencias

- [Documentación de Traefik](https://doc.traefik.io/traefik/)
- [Traefik: Let's Encrypt](https://doc.traefik.io/traefik/https/acme/)
- [Docker Compose: deploy y recursos](https://docs.docker.com/reference/compose-file/deploy/)
- [CrowdSec y Traefik](https://docs.crowdsec.net/docs/next/getting_started/install_crowdsec/)
- [restic](https://restic.readthedocs.io/)
