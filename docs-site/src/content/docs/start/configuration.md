---
title: Configuration
description: Environment variables and settings.
---

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://repas:repas@localhost:5432/repas_bebe` | PostgreSQL connection string. |
| `PORT` | `3000` | Port the server listens on. |
| `SHARED_CORRECTIONS_URL` | `https://devitek.github.io/repas-bebe/data/corrections.json` | Where to download the [shared corrections](/repas-bebe/shared-data/) from, when they are enabled. Point it to your own copy to review changes before using them. |

## Settings in the app

Open **Settings** from the child's name at the top of the menu (or the gear icon with a single child).

**Settings → Use the shared database**, off by default. While it is off,
the server never contacts the site that publishes the database. Once on, the database is downloaded
and kept in memory for 24 hours.

**Settings → Language**: English or French. By default, the app follows the browser's language; a
manual choice is remembered on the device (a `repas-lang` cookie). The installed app's name and
shortcuts follow the same language.

## Outgoing requests

The server only calls:

- **Open Food Facts**, when an unknown barcode is scanned (product name, brand, photo, quantity);
- the **shared corrections** URL, only if you enabled them.

Product photos are loaded by the browser from Open Food Facts. Nothing else leaves your server.
