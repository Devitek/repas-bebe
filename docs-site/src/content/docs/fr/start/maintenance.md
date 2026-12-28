---
title: Sauvegarder et mettre à jour
description: Sauvegarder et restaurer la base, mettre à jour, revenir à une version précédente, changer de version de PostgreSQL.
---

Les commandes ci-dessous sont pour [Docker Compose](/repas-bebe/fr/start/install/). Lance-les dans le
dossier qui contient `compose.yaml`. Avec ta propre base PostgreSQL, utilise les mêmes options de `pg_dump`
et `pg_restore`.

## Sauvegarder

```sh
docker compose exec -T db pg_dump -U repas -Fc repas_bebe > repas-bebe.dump
```

L'app peut continuer de tourner. Copie le fichier sur une autre machine, avec ton `.env`.

La sauvegarde contient tout ce que sait le serveur : produits, stock, prénoms des enfants, menus, notes,
plannings et réglages. La **photo et la date de naissance** de chaque enfant ne sont que sur les
téléphones : elles n'y sont pas.

## Restaurer

Cette opération **remplace toutes les données** par celles de la sauvegarde.

```sh
docker compose stop app
docker compose exec -T db dropdb -U repas --force repas_bebe
docker compose exec -T db createdb -U repas repas_bebe
docker compose exec -T db pg_restore -U repas -d repas_bebe < repas-bebe.dump
docker compose up -d
```

## Mettre à jour

Sauvegarde d'abord : la nouvelle version peut modifier la base au démarrage, et c'est irréversible.

```sh
docker compose exec -T db pg_dump -U repas -Fc repas_bebe > repas-bebe.dump
docker compose pull && docker compose up -d
```

## Revenir à une version précédente

Une version plus ancienne peut ne pas comprendre une base modifiée par une plus récente. Il faut **les
deux** :

1. l'ancienne image : indique-la dans `.env`, par exemple `REPAS_BEBE_IMAGE=ghcr.io/devitek/repas-bebe:1.11.6` ;
2. la sauvegarde faite avec cette version : [restaure-la](#restaurer).

Ce qui a été enregistré depuis la sauvegarde est perdu.

## Changer de version de PostgreSQL

Une nouvelle version majeure de PostgreSQL (de 17 à 18, par exemple) ne sait pas lire les fichiers de la
précédente. Déplace les données avec une sauvegarde :

1. [Sauvegarde](#sauvegarder), puis arrête tout : `docker compose down`.
2. Dans `compose.yaml`, change l'image (`postgres:18-alpine`) et donne un nouveau nom au volume, aux deux
   endroits : `db-data-18` à la place de `db-data`. À partir de la version 18, il se monte sur
   `/var/lib/postgresql`, sans `/data`.
3. Démarre la base seule : `docker compose up -d --wait db`.
4. [Restaure](#restaurer) la sauvegarde.

L'ancien volume n'est pas touché. Supprime-le quand tout fonctionne : `docker volume ls` donne son nom,
puis `docker volume rm`.

## Une seule instance à la fois

Lance une seule copie de l'app par base : une partie de son état (la base partagée, la comparaison avec
Open Food Facts) est en mémoire.
