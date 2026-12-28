---
title: Installation
description: Lancer Repas Bébé avec Docker Compose, ou avec Node.js et ta propre base PostgreSQL.
---

## Avec Docker Compose (recommandé)

Le dépôt fournit un
[`compose.yaml`](https://github.com/Devitek/repas-bebe/blob/main/compose.yaml) prêt à l'emploi : une
base PostgreSQL, un service ponctuel qui applique les migrations de la base, et l'application.

```sh
curl -O https://raw.githubusercontent.com/Devitek/repas-bebe/main/compose.yaml
echo "POSTGRES_PASSWORD=$(openssl rand -hex 16)" > .env
docker compose up -d
```

L'image tourne sur les machines 64 bits Intel/AMD (`amd64`) et ARM (`arm64`), par exemple un Raspberry
Pi 4 ou 5 avec un système 64 bits, ou un NAS ARM. Docker choisit la bonne.

L'app répond sur <http://localhost:3000>. Pour la mettre à jour,
[sauvegarde la base](/repas-bebe/fr/start/maintenance/), récupère la nouvelle image et redémarre : les
migrations passent automatiquement avant le démarrage de l'app.

```sh
docker compose pull && docker compose up -d
```

:::tip[Figer une version]
`ghcr.io/devitek/repas-bebe:latest` est la dernière
[version publiée](https://github.com/Devitek/repas-bebe/releases). Pour choisir quand mettre à jour,
indique une version (par exemple `ghcr.io/devitek/repas-bebe:1.11.7`) dans la variable `REPAS_BEBE_IMAGE`
de `.env`. Le tag `main` suit le développement : il peut être instable. Pour revenir à une version plus
ancienne, il faut [restaurer une sauvegarde](/repas-bebe/fr/start/maintenance/).
:::

Indique ton fuseau horaire dans `.env` (`TZ=Europe/Paris`) : il décide quand une nouvelle semaine commence.
Les autres réglages sont dans [Configuration](/repas-bebe/fr/start/configuration/).

## Accéder à l'app

Le port 3000 n'est ouvert que sur la machine elle-même, pour que personne ne contourne ton reverse proxy :

- **Proxy sur la même machine** : dirige-le vers `http://127.0.0.1:3000`.
- **Proxy dans un conteneur** : place-le sur le même réseau Docker et dirige-le vers `http://app:3000`.
- **Proxy sur une autre machine, ou pas de proxy** : ajoute `REPAS_BEBE_BIND=0.0.0.0` dans `.env`, ou l'adresse
  sur laquelle écouter. Toute personne du réseau peut alors ouvrir l'app sans passer par ton proxy, et Docker
  ouvre en général le port même si un pare-feu comme `ufw` le ferme.

:::caution[Mettre à jour un ancien compose.yaml]
Deux choses ont changé. Le port 3000 était ouvert sur toutes les adresses : définis `REPAS_BEBE_BIND` si tu en
avais besoin. Et un mot de passe est maintenant obligatoire : si tu n'as jamais eu de fichier `.env`, crées-en
un avec `POSTGRES_PASSWORD=change-me`, l'ancienne valeur par défaut, car la base existante la garde.
:::

## La servir en HTTPS

Place l'app derrière un reverse proxy en HTTPS (Caddy, Traefik, nginx…). Les navigateurs n'autorisent
la **caméra**, l'**installation sur le téléphone** et le **mode hors ligne** que sur des pages
sécurisées. Sans HTTPS, tu peux toujours taper les codes-barres à la main.

L'app n'a pas de connexion. Si elle est accessible depuis internet, protège-la avec ton proxy
(authentification simple, connexion unique…). Les connexions par cookie sont prises en charge : le
manifeste de l'app est chargé avec les cookies, l'installation sur téléphone continue de fonctionner.

## Avec Node.js

Prérequis : Node.js 22.19 ou plus récent, [pnpm](https://pnpm.io/), une base PostgreSQL.

```sh
git clone https://github.com/Devitek/repas-bebe.git
cd repas-bebe
cp .env.example .env               # renseigne DATABASE_URL
pnpm install
pnpm build
node --env-file=.env migrate.mjs   # crée ou met à jour le schéma de la base
pnpm start                         # http://localhost:3000
```

## Sondes de santé

- `GET /api/health` répond `200` dès que le serveur tourne (vivacité).
- `GET /api/ready` vérifie la base et répond `503` si elle est injoignable (disponibilité).

L'image tourne avec un utilisateur non-root (`1000:1000`) et son point d'entrée est `node` : lance
`migrate.mjs` avec la même image avant de démarrer l'app (un init container sur Kubernetes, le service
`migrate` avec Compose).
