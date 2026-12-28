---
title: Configuration
description: Environment variables and settings.
---

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://repas:repas@localhost:5432/repas_bebe` | PostgreSQL connection string. |
| `PORT` | `3000` | Port the server listens on. |
| `ALLOWED_HOSTS` | empty | [Names the app answers to](#allowed-hosts), for example `repas.example.com`. Recommended. |
| `TZ` | `UTC` in Docker, else the machine's | Time zone of the household, for example `Europe/Paris`. It decides when a week starts and ends. |
| `SHARED_CORRECTIONS_URL` | `https://devitek.github.io/repas-bebe/data/corrections.json` | Where to download the [shared corrections](/repas-bebe/shared-data/) from, when they are enabled. Point it to your own copy to review changes before using them. |

With Docker Compose, put `ALLOWED_HOSTS` and `TZ` in a `.env` file next to `compose.yaml`. It also reads
`POSTGRES_PASSWORD`, `REPAS_BEBE_IMAGE` and `REPAS_BEBE_BIND`: see [Install](/repas-bebe/start/install/). To change
`SHARED_CORRECTIONS_URL`, uncomment its line in `compose.yaml`.

### Allowed hosts

Set `ALLOWED_HOSTS` to the name you type in the browser, without `https://` or port. Separate several
names with commas: `ALLOWED_HOSTS=repas.example.com,192.168.1.20`. The app then refuses requests made
under any other name (status 421).

- If you open the app by IP address or on `localhost`, add them to the list.
- Your reverse proxy must pass the original name (`Host` header). Caddy and Traefik do; with nginx, add
  `proxy_set_header Host $host;`.
- `/api/health` and `/api/ready` always answer, for health checks.

When the variable is empty, the app answers to any name and logs a warning at startup.

## Settings in the app

Open **Settings** from the child's name at the top of the menu (or the gear icon with a single child).

**Settings → Use the shared database**, off by default. While it is off,
the server only contacts the site that publishes the database if you ask for it, with **Download to compare**
in **Share my corrections**. Once on, the database is downloaded
and kept in memory for 24 hours.

**Settings → Language**: English or French. By default, the app follows the browser's language; a
manual choice is remembered on the device (a `repas-lang` cookie). The installed app's name and
shortcuts follow the same language.

## Outgoing requests

The server only calls:

- **Open Food Facts**, when an unknown barcode is scanned (product name, brand, photo, quantity), and when you
  compare your corrections in **Share my corrections**, for each barcode it has not read yet;
- the **shared corrections** URL, if you enabled them or asked to download them to compare.

Product photos are loaded by the browser from Open Food Facts. Nothing else leaves your server.
