---
postId: 007
filename: "007_docker-compose-traefik.en.md"
layout: "post"
title: "From Docker Compose to production with Traefik"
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
summary: "What you need to add to a docker-compose.yml so it holds up in production, told through my own self-hosted server: Traefik as the only way in, TLS, security middlewares, one network per service, resource limits, healthchecks, log rotation and encrypted backups with restic."
---

A `docker-compose.yml` that works on your laptop is not ready to run for months on a server with a public domain. Things are missing that you do not notice until they break: HTTPS, a container that eats all the RAM, logs that fill the disk or a database that gets corrupted with no backup.

In this post I go through what I have been adding to my own server, which runs more than sixty containers (Vaultwarden, Nextcloud, GitLab, Keycloak, Grafana, n8n…) with a single Docker Compose and [Traefik](https://traefik.io/traefik/) in front.

## The architecture

The main rule: **Traefik is the only way in**. It is the only container that publishes ports to the host, and every request goes through it before reaching an application.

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

## 1. Traefik as a reverse proxy

Traefik is configured in two files:

- **Static** (`traefik.yml`): read at startup. It defines the _entrypoints_ (ports), the _providers_ (where it gets the routes from), logs and metrics.
- **Dynamic** (`dynamic.yml`): routers, middlewares and services. It is hot-reloaded when you save it.

```yaml
# traefik.yml
api:
  dashboard: true
  insecure: false        # never an unprotected dashboard

providers:
  file:
    filename: /etc/traefik/dynamic.yml
    watch: true

entryPoints:
  web:
    address: ":80"
    http:
      redirections:      # all HTTP is redirected to HTTPS
        entryPoint:
          to: websecure
          scheme: https
  websecure:
    address: ":443"

ping:
  entryPoint: traefik    # for the healthcheck

accessLog:
  filePath: /var/log/traefik/access.log
  format: json
  fields:
    headers:
      names:
        Authorization: drop   # do not store credentials in the logs
        Cookie: drop
```

Many people use the Docker _provider_ and declare the routes with `labels` on each container. I removed it: that way Traefik **does not need to mount `/var/run/docker.sock`**, which gives full control of the host to whoever has it. All the routes live in `dynamic.yml`, in one place and easy to review at a glance:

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

Traefik finds `vaultwarden` by its service name on the Docker network; the container does not publish any port.

## 2. TLS

With `web` redirecting to `websecure`, all that is left is the certificate. There are two ways:

**Your own certificates.** This is what I use now: the certificates are mounted into the container (`./Config/certs:/etc/certs:ro`) and for local development I generate mine with [mkcert](https://github.com/FiloSottile/mkcert). They are declared in the dynamic configuration:

```yaml
tls:
  certificates:
    - certFile: /etc/certs/example.com.crt
      keyFile: /etc/certs/example.com.key
```

**Automatic Let's Encrypt.** Traefik can request and renew certificates on its own with ACME. For a wildcard certificate (`*.example.com`), which covers every subdomain at once, you need the DNS challenge:

```yaml
# traefik.yml
certificatesResolvers:
  letsencrypt:
    acme:
      email: admin@example.com
      storage: /letsencrypt/acme.json
      dnsChallenge:
        provider: cloudflare   # reads CF_DNS_API_TOKEN from the environment
```

```yaml
# dynamic.yml, in a router
tls:
  certResolver: letsencrypt
  domains:
    - main: "example.com"
      sans: ["*.example.com"]
```

Keep `acme.json` in a volume (and in the backup): if it is lost, Traefik requests every certificate again and you can hit Let's Encrypt's rate limits.

## 3. Middlewares: security before reaching the app

Middlewares process the request before passing it to the service. Instead of repeating them on every router, I group them into **chains** depending on the type of application:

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
          Server: ""          # do not advertise the technology
          X-Powered-By: ""

    # Apps with mobile or API clients (Vaultwarden, Nextcloud, GitLab):
    # you cannot put a web login in front of them without breaking those clients
    secure-media:
      chain:
        middlewares: [crowdsec, rate-limit, security-headers, compress]

    # Tools only for me, from the browser: login with Keycloak
    secure-public:
      chain:
        middlewares: [crowdsec, rate-limit, auth-oauth2proxy, security-headers, compress]

    # Admin dashboards (Traefik, Prometheus): trusted IP + basic auth
    secure-private:
      chain:
        middlewares: [crowdsec, ipAllowListAdmin, dashboard-basic-auth, security-headers, compress]
```

- **[CrowdSec](https://www.crowdsec.net/)** reads Traefik's access log, detects attack patterns (brute force, scans, known CVEs) and blocks those IPs with a _bouncer_ that runs as a Traefik plugin.
- **`forwardAuth` with oauth2-proxy** sends a sub-request for every request: if there is no valid session, the user ends up on the Keycloak login. That way tools without their own users are protected.
- The security headers are deliberately generic. A strict global CSP would break apps that already send their own; those go in a separate middleware, only for the app that needs it.

## 4. One network per service

I used to have a single `backend` network with twenty services: any of them could talk to Vaultwarden directly, without going through Traefik. Now each application has its own network, shared only with Traefik, and the databases sit on `internal: true` networks, with no way out to the internet:

```yaml
networks:
  proxy: {}                  # only for what needs to reach the internet
  net-nextcloud: {}          # Traefik <-> Nextcloud
  nextcloud-network:         # Nextcloud <-> its Postgres
    internal: true

services:
  nextcloud:
    networks: [net-nextcloud, nextcloud-network]

  nextcloud_postgres:
    networks: [nextcloud-network]   # unreachable from Traefik and from the internet
```

If an application is compromised, the attacker only sees its database, not everyone else's.

## 5. Resource limits and hardening

Without limits, a service with a memory leak takes down the whole server. Every service has a block like this one:

```yaml
x-logging: &default-logging
  driver: json-file
  options:
    max-size: "10m"   # without this, Docker logs do not rotate
    max-file: "3"

services:
  vaultwarden:
    image: vaultwarden/server:1.37.5-alpine   # pinned version, never :latest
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

- **`deploy.resources.limits`**: Docker Compose v2 applies them outside Swarm too. If the container goes over the given memory, the kernel kills it and `restart` brings it back up, instead of it taking the server down with it.
- **`restart: unless-stopped`**: with `on-failure:1`, a single failure when starting Traefik left the whole stack down until I logged in by hand.
- **`no-new-privileges`**: stops a process in the container from gaining privileges (for example, with `setuid` binaries).
- **Log rotation**: with the `x-logging` anchor it applies to every service with one line. The default driver does not rotate and, over months, can fill the disk.
- **Healthchecks**: Docker knows whether the service responds, not just whether the process exists. Traefik uses its own with `traefik healthcheck --ping`.
- **Pinned versions**: `:latest` can bring a major version with breaking changes on any `pull`.

## 6. Automatic backups with restic

A `backup` container does this every night, with cron:

1. A **logical dump** of each database (`pg_dumpall` for Postgres, `mysqldump --single-transaction` for MariaDB). A dump is consistent and portable across versions; copying the files of a running database is not.
2. **`restic backup`** of those dumps, of the volumes without a database (Vaultwarden, GitLab repos…) and of the `.env` and the configuration. restic encrypts and deduplicates: each daily copy only takes up what has changed.
3. **`restic forget --prune`** with a retention of 7 daily, 4 weekly and 6 monthly snapshots.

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
      - vaultwarden_data:/volumes/vaultwarden:ro   # read-only
    networks: [proxy, nextcloud-network]           # reaches each isolated DB
```

Three lessons:

- **A backup on the same disk is not a backup.** `RESTIC_REPOSITORY` must point outside the server (`s3:`, `sftp:`, `rclone:`…).
- **Keep `RESTIC_PASSWORD` somewhere else**, in a password manager. Without it the backups cannot be decrypted.
- **If you have never restored a backup, you do not know whether it works.** Try a restore every now and then:

```bash
docker compose exec backup restic snapshots
docker compose exec backup restic dump latest /backups/dumps/pg_nextcloud.sql.gz \
  | gunzip \
  | docker compose exec -T nextcloud_postgres psql -U "$NEXTCLOUD_DB_USER" -d postgres
```

## Checklist

- [ ] Only Traefik publishes ports; no other service has `ports:`.
- [ ] All HTTP redirects to HTTPS and the certificates renew on their own (or you have a reminder).
- [ ] No application container mounts `/var/run/docker.sock`.
- [ ] Admin dashboards have authentication on top of the app's own.
- [ ] Each app has its own network, and the databases are on `internal: true` networks.
- [ ] Every service has CPU and memory limits, `restart`, a healthcheck and log rotation.
- [ ] Images use pinned versions.
- [ ] Secrets live in `.env`, which is not committed to the repository (a `.env.example` is).
- [ ] There are automatic, encrypted, off-server backups, and you have tried restoring them.

## References

- [Traefik documentation](https://doc.traefik.io/traefik/)
- [Traefik: Let's Encrypt](https://doc.traefik.io/traefik/https/acme/)
- [Docker Compose: deploy and resources](https://docs.docker.com/reference/compose-file/deploy/)
- [CrowdSec and Traefik](https://docs.crowdsec.net/docs/next/getting_started/install_crowdsec/)
- [restic](https://restic.readthedocs.io/)
