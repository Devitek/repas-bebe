---
title: Install
description: Run Repas Bébé with Docker Compose, or with Node.js and your own PostgreSQL.
---

## With Docker Compose (recommended)

The repository ships a ready-to-use
[`compose.yaml`](https://github.com/Devitek/repas-bebe/blob/main/compose.yaml): a PostgreSQL
database, a one-shot service that applies the database migrations, and the app.

```sh
curl -O https://raw.githubusercontent.com/Devitek/repas-bebe/main/compose.yaml
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" > .env
docker compose up -d
```

The image runs on 64-bit Intel/AMD (`amd64`) and ARM (`arm64`) machines, such as a Raspberry Pi 4 or 5
with a 64-bit system, or an ARM NAS. Docker picks the right one.

The app answers on <http://localhost:3000>. To update, pull the new image and restart: migrations run
automatically before the app starts.

```sh
docker compose pull && docker compose up -d
```

:::tip[Pin a version]
`ghcr.io/devitek/repas-bebe:latest` is the last [release](https://github.com/Devitek/repas-bebe/releases).
To update deliberately, use a version (for example `ghcr.io/devitek/repas-bebe:1.11.6`) through the
`REPAS_BEBE_IMAGE` variable in `.env`. The `main` tag follows development: it may break.
:::

## Serve it over HTTPS

Put the app behind a reverse proxy with HTTPS (Caddy, Traefik, nginx…). Browsers only allow the
**camera**, the **phone installation** and the **offline mode** on secure pages. Without HTTPS, you can
still type barcodes by hand.

The app has no login. If it is reachable from the internet, protect it with your proxy (basic auth,
single sign-on…). Logins based on a cookie are supported: the app manifest is loaded with credentials,
so the phone installation keeps working.

## With Node.js

Requirements: Node.js 22 or later, [pnpm](https://pnpm.io/), a PostgreSQL database.

```sh
git clone https://github.com/Devitek/repas-bebe.git
cd repas-bebe
cp .env.example .env    # set DATABASE_URL
pnpm install
pnpm build
node migrate.mjs        # create or update the database schema
pnpm start              # http://localhost:3000
```

## Health checks

- `GET /api/health` answers `200` as soon as the server runs (liveness).
- `GET /api/ready` checks the database and answers `503` when it is unreachable (readiness).

The image runs as a non-root user (`1000:1000`) and its entry point is `node`: run `migrate.mjs` with
the same image before starting the app (an init container on Kubernetes, the `migrate` service with
Compose).
