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
  - Observability
summary: "What you need to add to a docker-compose.yml so it holds up in production, told through my own self-hosted server: a minimal working HTTPS example, Traefik as the only way in, security middlewares, one network per service, a Docker socket proxy, the firewall, resource limits, secrets, observability, encrypted backups with restic and safe updates."
description: "What your docker-compose.yml needs for production: HTTPS with Traefik, one network per service, firewall, limits, secrets, backups and safe updates."
---

A `docker-compose.yml` that works on your laptop is not ready to run for months on a server with a public domain. Things are missing that you do not notice until they break: HTTPS, a container that eats all the RAM, logs that fill the disk or a database that gets corrupted with no backup.

In this post I walk through what I have been adding to my own server, which runs more than sixty containers (Vaultwarden, Nextcloud, GitLab, Keycloak, Grafana, n8n…) with a single Docker Compose file and [Traefik](https://traefik.io/traefik/) in front. It starts with a minimal example you can copy and bring up, and then adds layers.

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

## 0. A minimal example that works

Before going into detail, this is the whole skeleton: Traefik with automatic HTTPS from Let's Encrypt and a test application ([whoami](https://github.com/traefik/whoami)) behind it. With a domain pointing at your server and these three files, `docker compose up -d` gives you a working site over HTTPS.

```text structure
.
├── docker-compose.yml
└── traefik/
    ├── traefik.yml      # static configuration
    └── dynamic.yml      # routers, middlewares and services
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
    networks: [net-whoami]   # no ports: only Traefik reaches it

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
      email: admin@example.com    # use your own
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
docker compose config --quiet   # validates the file before starting
docker compose up -d
docker compose ps               # both services, Traefik "healthy"
curl -I https://whoami.example.com
```

I tested this Traefik configuration locally: it redirects HTTP to HTTPS, serves `whoami` on its domain and returns 404 for any other. The rest of the post explains each piece and what this skeleton is missing for a real server.

## 1. Traefik as a reverse proxy

Traefik is configured in two files:

- **Static** (`traefik.yml`): read at startup. It defines the _entrypoints_ (ports), the _providers_ (where routes come from), logs and metrics. If you change it, Traefik needs a restart.
- **Dynamic** (`dynamic.yml`): routers, middlewares and services. It is hot-reloaded when you save it.

On my server the static file adds the dashboard, a JSON access log without credentials and metrics for Prometheus:

```yaml Config/traefik-static.yml
api:
  dashboard: true
  insecure: false        # never an unprotected dashboard

accessLog:
  filePath: /var/log/traefik/access.log
  format: json
  fields:
    headers:
      defaultMode: keep
      names:
        Authorization: drop   # do not store credentials in the logs
        Cookie: drop
        X-Api-Key: drop

metrics:
  prometheus:
    buckets: [0.1, 0.3, 1.2, 5.0]

ping:
  entryPoint: traefik    # :8080, not published to the host
```

### No `docker.sock`: routes in a file

Many people use the Docker _provider_ and declare routes with `labels` on each container. I removed it: that way Traefik **does not need to mount `/var/run/docker.sock`**, which gives whoever holds it full control over the host. All routes live in `dynamic.yml`, in one place and reviewable at a glance. The price is that each new service means two more blocks in that file:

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

Traefik finds `vaultwarden` by its service name on the Docker network; the container publishes no port.

### Several routes on the same domain

When an application has several parts under the same domain, each `PathPrefix` is a router with an explicit **priority**, and the general router goes last:

```yaml Config/traefik-dynamic.yml
http:
  routers:
    n8n_webhook:                 # public webhooks: no login
      rule: "Host(`n8n.example.com`) && PathPrefix(`/webhook`)"
      priority: 20
      middlewares: [secure-media@file]
      service: n8n-svc
      tls: {}

    n8n:                         # the editor: behind Keycloak
      rule: "Host(`n8n.example.com`)"
      priority: 1
      middlewares: [secure-public@file]
      service: n8n-svc
      tls: {}
```

## 2. TLS

With `web` redirecting to `websecure`, all that is missing is the certificate. There are two ways:

**Automatic Let's Encrypt.** This is what the minimal example does: Traefik requests and renews the certificates by itself. `tlsChallenge` is enough for one domain per router. For a wildcard certificate (`*.example.com`), which covers every subdomain at once, you need the DNS challenge, with an API token from your DNS provider:

```yaml traefik.yml
certificatesResolvers:
  letsencrypt:
    acme:
      email: admin@example.com
      storage: /letsencrypt/acme.json
      dnsChallenge:
        provider: cloudflare   # reads CF_DNS_API_TOKEN from the environment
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

Keep `acme.json` in a volume (and in the backup): if it is lost, Traefik requests every certificate again and you can hit the [Let's Encrypt rate limits](https://letsencrypt.org/docs/rate-limits/).

**Your own certificates.** This is what I use locally: I generate them with [mkcert](https://github.com/FiloSottile/mkcert), mount them in the container (`./Config/certs:/etc/certs:ro`) and declare them in the dynamic configuration:

```yaml dynamic.yml
tls:
  certificates:
    - certFile: /etc/certs/example.com.crt
      keyFile: /etc/certs/example.com.key
```

## 3. Middlewares: security before reaching the app

Middlewares process the request before passing it to the service. Instead of repeating them on every router, I group them into **chains** by type of application:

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
          Server: ""          # do not advertise the technology
          X-Powered-By: ""

    # Apps with mobile or API clients (Vaultwarden, Nextcloud, GitLab):
    # a web login in front of them would break those clients
    secure-media:
      chain:
        middlewares: [crowdsec, rate-limit, security-headers, compress]

    # Tools just for me, from the browser: login with Keycloak
    secure-public:
      chain:
        middlewares: [crowdsec, rate-limit, auth-oauth2proxy, security-headers, compress]

    # Admin dashboards (Traefik, Prometheus): trusted IP + basic auth
    secure-private:
      chain:
        middlewares: [crowdsec, ipAllowListAdmin, dashboard-basic-auth, security-headers, compress]
```

| Chain | For | Examples |
| --- | --- | --- |
| `secure-media` | Apps with their own login and native clients | Vaultwarden, Nextcloud, GitLab, Jellyfin |
| `secure-public` | Browser tools without their own users | n8n (editor), Uptime Kuma, Open WebUI |
| `secure-private` | Admin dashboards | Traefik, Prometheus, Grafana |

- **[CrowdSec](https://www.crowdsec.net/)** reads Traefik's access log, detects attack patterns (brute force, scans, known CVEs) and blocks those IPs with a _bouncer_ that runs as a Traefik plugin.
- **`forwardAuth` with oauth2-proxy** sends a subrequest for every request: without a valid session, the user ends up on the Keycloak login.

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

- The security headers are generic on purpose. A strict global CSP would break apps that already send their own; those go in a separate middleware, only for the app that needs it.

## 4. One network per service

I used to have a single `backend` network with twenty services: any of them could talk to Vaultwarden directly, without going through Traefik. Now each application has its own network, shared only with Traefik, and the databases sit on `internal: true` networks, with no way out to the internet:

```yaml docker-compose.yml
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

### The Docker API, read-only

Some tools need to see the containers (Homarr, Uptime Kuma, Promtail). Instead of mounting `docker.sock` for them, they talk to [docker-socket-proxy](https://github.com/Tecnativa/docker-socket-proxy), which only lets through the read calls you enable:

```yaml docker-compose.yml
services:
  docker_socket_proxy:
    image: tecnativa/docker-socket-proxy:3.4
    read_only: true
    environment:
      CONTAINERS: 1      # list and inspect containers
      EVENTS: 1
      INFO: 1
      PING: 1
      VERSION: 1
      # POST, EXEC, BUILD, IMAGES, VOLUMES... stay disabled
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock:ro
    networks: [socket-proxy]

networks:
  socket-proxy:
    internal: true
```

### Watch the firewall

Docker writes its own iptables rules for published ports, and **bypasses UFW**: a `ports: ["5432:5432"]` leaves Postgres open to the internet even if `ufw deny 5432` says otherwise. That is why the golden rule is that only Traefik has `ports:`. If you need a port just for yourself, publish it on localhost (`"127.0.0.1:5432:5432"`) and come in through an SSH tunnel.

## 5. Resource limits and hardening

Without limits, a service with a memory leak takes down the whole server. Every service carries a block like this one:

```yaml docker-compose.yml
x-logging: &default-logging
  driver: json-file
  options:
    max-size: "10m"   # without this Docker logs never rotate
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

| Option | What it prevents |
| --- | --- |
| `deploy.resources.limits` | A container eating the server's RAM or CPU. Docker Compose v2 applies it outside Swarm too |
| `restart: unless-stopped` | A failed start leaving the service down until you log in by hand |
| `no-new-privileges` | A process in the container gaining privileges (for example, with `setuid` binaries) |
| `logging` with `max-size` | Logs filling the disk within a few months |
| `healthcheck` | Docker accepting a live process that does not respond |
| Pinned image version | A `pull` bringing a major version with breaking changes |
| `read_only: true` | Anyone writing to the container's file system (when the image allows it) |

## 6. Secrets

- Everything sensitive goes in a `.env` that is **not** committed; a `.env.example` with empty values is committed instead.
- Docker Compose interpolates `${VARIABLE}` from `.env`, and `${VARIABLE:-value}` gives a default.
- `chmod 600 .env` so only your user can read it.
- Mount files (private keys, basic auth passwords) with `:ro`.

```ini .env.example
PROJECT_NAME=nonodev96
TZ=Europe/Madrid
RESTIC_PASSWORD=
NEXTCLOUD_DB_USER=
NEXTCLOUD_DB_PASSWORD=
```

## 7. Observability and alerts

A server nobody watches fails silently. Traefik exposes metrics for Prometheus, `node_exporter` those of the host, and Alertmanager warns you when something goes wrong:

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
          summary: "{{ $labels.job }} has been down for more than 2 minutes"

      - alert: TraefikTargetMissing
        expr: absent(up{job="traefik"})
        for: 1m
        labels:
          severity: critical
```

Grafana draws the dashboards and Loki with Promtail centralises the logs of every container, so there is no need to go one by one with `docker logs`.

## 8. Automatic backups with restic

A `backup` container does this every night, with cron:

1. A **logical dump** of each database (`pg_dumpall` for Postgres, `mysqldump --single-transaction` for MariaDB). A dump is consistent and portable across versions; copying the files of a running database is not.
2. **`restic backup`** of those dumps, of the volumes without a database (Vaultwarden, GitLab repositories…) and of `.env` and the configuration. restic encrypts and deduplicates: each daily copy only takes up what changed.
3. **`restic forget --prune`** keeping 7 daily, 4 weekly and 6 monthly snapshots.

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
      - vaultwarden_data:/volumes/vaultwarden:ro   # read-only
    networks: [proxy, nextcloud-network]           # reaches each isolated DB
```

Three lessons:

- **A backup on the same disk is not a backup.** `RESTIC_REPOSITORY` must point outside the server (`s3:`, `sftp:`, `rclone:`…).
- **Keep `RESTIC_PASSWORD` somewhere else**, in a password manager. Without it the backups cannot be decrypted.
- **You do not know whether a backup you have never restored works.** Try a restore now and then:

```bash
docker compose exec backup restic snapshots
docker compose exec backup restic dump latest /backups/dumps/pg_nextcloud.sql.gz \
  | gunzip \
  | docker compose exec -T nextcloud_postgres psql -U "$NEXTCLOUD_DB_USER" -d postgres
```

## 9. Updating without surprises

With pinned versions, updating is a deliberate change:

```bash
# 1. Read the new version's release notes (breaking changes, migrations)
# 2. Take a backup right then
docker compose exec backup /usr/local/bin/backup.sh
# 3. Change the tag in docker-compose.yml and apply only that service
docker compose pull vaultwarden
docker compose up -d vaultwarden
# 4. Check that it starts healthy
docker compose ps vaultwarden
docker compose logs --tail=50 vaultwarden
```

Watch out for **major version jumps** in databases: moving Postgres from 16 to 19 on existing data is not a tag change, it needs `pg_upgrade` or a dump and restore. And some applications, like Nextcloud, can only be upgraded one major version at a time.

## Checklist

- [ ] Only Traefik publishes ports; no other service has public `ports:`.
- [ ] All HTTP redirects to HTTPS and certificates renew by themselves.
- [ ] No application container mounts `/var/run/docker.sock`; whoever needs it goes through a read-only proxy.
- [ ] Admin dashboards have authentication on top of the app's own.
- [ ] Each app has its own network, and databases sit on `internal: true` networks.
- [ ] Every service has CPU and memory limits, `restart`, a healthcheck and log rotation.
- [ ] Images use pinned versions.
- [ ] Secrets are in `.env`, which is not committed (a `.env.example` is).
- [ ] There are metrics and alerts for when a service goes down.
- [ ] There are automatic, encrypted, off-server backups, and you have tried restoring them.

## References

- [Traefik documentation](https://doc.traefik.io/traefik/)
- [Traefik: Let's Encrypt](https://doc.traefik.io/traefik/https/acme/)
- [Docker Compose: deploy and resources](https://docs.docker.com/reference/compose-file/deploy/)
- [Docker and iptables firewalls](https://docs.docker.com/engine/network/packet-filtering-firewalls/)
- [CrowdSec and Traefik](https://docs.crowdsec.net/docs/next/getting_started/install_crowdsec/)
- [docker-socket-proxy](https://github.com/Tecnativa/docker-socket-proxy)
- [restic](https://restic.readthedocs.io/)
