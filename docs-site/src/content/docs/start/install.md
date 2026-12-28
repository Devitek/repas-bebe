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

The app answers on <http://localhost:3000>. To update, [back up the database](/repas-bebe/start/maintenance/),
pull the new image and restart: migrations run automatically before the app starts.

```sh
docker compose pull && docker compose up -d
```

:::tip[Pin a version]
`ghcr.io/devitek/repas-bebe:latest` is the last [release](https://github.com/Devitek/repas-bebe/releases).
To update deliberately, use a version (for example `ghcr.io/devitek/repas-bebe:1.11.6`) through the
`REPAS_BEBE_IMAGE` variable in `.env`. The `main` tag follows development: it may break. Going back
to an earlier version requires [restoring a backup](/repas-bebe/start/maintenance/).
:::

Set your time zone in `.env` (`TZ=Europe/Paris`): it decides when a new week starts. The other settings are
in [Configuration](/repas-bebe/start/configuration/).

## Reach the app

Port 3000 is only open on the machine itself, so that nobody can bypass your reverse proxy:

- **Proxy on the same machine**: point it to `http://127.0.0.1:3000`.
- **Proxy in a container**: put it on the same Docker network and point it to `http://app:3000`.
- **Proxy on another machine, or no proxy**: add `REPAS_BEBE_BIND=0.0.0.0` to `.env`, or the address to listen
  on. Anyone on the network can then open the app without your proxy, and Docker usually opens the port even
  if a firewall such as `ufw` closes it.

:::caution[Updating an older compose.yaml]
Two things changed. Port 3000 used to be open on every address: set `REPAS_BEBE_BIND` if you relied on it.
And a password is now required: if you never had a `.env` file, create one with
`POSTGRES_PASSWORD=change-me`, the previous default, because the existing database keeps it.
:::

## Serve it over HTTPS

Put the app behind a reverse proxy with HTTPS (Caddy, Traefik, nginx…). Browsers only allow the
**camera**, the **phone installation** and the **offline mode** on secure pages. Without HTTPS, you can
still type barcodes by hand.

The app has no login. If it is reachable from the internet, protect it with your proxy (basic auth,
single sign-on…). Logins based on a cookie are supported: the app manifest is loaded with credentials,
so the phone installation keeps working.

## With Node.js

Requirements: Node.js 22.19 or later, [pnpm](https://pnpm.io/), a PostgreSQL database.

```sh
git clone https://github.com/Devitek/repas-bebe.git
cd repas-bebe
cp .env.example .env               # set DATABASE_URL
pnpm install
pnpm build
node --env-file=.env migrate.mjs   # create or update the database schema
pnpm start                         # http://localhost:3000
```

## Health checks

- `GET /api/health` answers `200` as soon as the server runs (liveness).
- `GET /api/ready` checks the database and answers `503` when it is unreachable (readiness).

The image runs as a non-root user (`1000:1000`) and its entry point is `node`: run `migrate.mjs` with
the same image before starting the app (an init container on Kubernetes, the `migrate` service with
Compose).
