---
title: Back up and update
description: Back up and restore the database, update, go back to an earlier version, upgrade PostgreSQL.
---

The commands below are for [Docker Compose](/repas-bebe/start/install/). Run them in the folder that holds
`compose.yaml`. With your own PostgreSQL, use the same `pg_dump` and `pg_restore` options.

## Back up

```sh
docker compose exec -T db pg_dump -U repas -Fc repas_bebe > repas-bebe.dump
```

The app can keep running. Copy the file to another machine, with your `.env`.

The backup holds everything the server knows: products, stock, children's first names, menus, ratings,
schedules and settings. Each child's **photo and date of birth** are only on the phones: they are not in it.

## Restore

This **replaces all the data** with that of the backup.

```sh
docker compose stop app
docker compose exec -T db dropdb -U repas --force repas_bebe
docker compose exec -T db createdb -U repas repas_bebe
docker compose exec -T db pg_restore -U repas -d repas_bebe < repas-bebe.dump
docker compose up -d
```

## Update

Back up first: the new version may change the database when it starts, and that cannot be undone.

```sh
docker compose exec -T db pg_dump -U repas -Fc repas_bebe > repas-bebe.dump
docker compose pull && docker compose up -d
```

## Go back to an earlier version

An earlier version may not understand a database that a newer one has changed. You need **both**:

1. the earlier image: set it in `.env`, for example `REPAS_BEBE_IMAGE=ghcr.io/devitek/repas-bebe:1.11.7`;
2. the backup made with that version: [restore it](#restore).

What was recorded since the backup is lost.

## Upgrade PostgreSQL

A new major version of PostgreSQL (17 to 18, for example) cannot read the files of the previous one.
Move the data with a backup:

1. [Back up](#back-up), then stop everything: `docker compose down`.
2. In `compose.yaml`, change the image (`postgres:18-alpine`) and give the volume a new name, in both
   places: `db-data-18` instead of `db-data`. From version 18, it is mounted on `/var/lib/postgresql`,
   without `/data`.
3. Start the database alone: `docker compose up -d --wait db`.
4. [Restore](#restore) the backup.

The old volume is untouched. Delete it once everything works: `docker volume ls` gives its name, then
`docker volume rm`.

## One instance at a time

Run a single copy of the app per database: part of its state (the shared corrections, the comparison
with Open Food Facts) lives in memory.
