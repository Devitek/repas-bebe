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

L'app répond sur <http://localhost:3000>. Pour la mettre à jour, récupère la nouvelle image et
redémarre : les migrations passent automatiquement avant le démarrage de l'app.

```sh
docker compose pull && docker compose up -d
```

:::tip[Figer une version]
`ghcr.io/devitek/repas-bebe:latest` est la dernière
[version publiée](https://github.com/Devitek/repas-bebe/releases). Pour choisir quand mettre à jour,
indique une version (par exemple `ghcr.io/devitek/repas-bebe:1.11.6`) dans la variable `REPAS_BEBE_IMAGE`
de `.env`. Le tag `main` suit le développement : il peut être instable.
:::

## La servir en HTTPS

Place l'app derrière un reverse proxy en HTTPS (Caddy, Traefik, nginx…). Les navigateurs n'autorisent
la **caméra**, l'**installation sur le téléphone** et le **mode hors ligne** que sur des pages
sécurisées. Sans HTTPS, tu peux toujours taper les codes-barres à la main.

L'app n'a pas de connexion. Si elle est accessible depuis internet, protège-la avec ton proxy
(authentification simple, connexion unique…). Les connexions par cookie sont prises en charge : le
manifeste de l'app est chargé avec les cookies, l'installation sur téléphone continue de fonctionner.

## Avec Node.js

Prérequis : Node.js 22 ou plus récent, [pnpm](https://pnpm.io/), une base PostgreSQL.

```sh
git clone https://github.com/Devitek/repas-bebe.git
cd repas-bebe
cp .env.example .env    # renseigne DATABASE_URL
pnpm install
pnpm build
node migrate.mjs        # crée ou met à jour le schéma de la base
pnpm start              # http://localhost:3000
```

## Sondes de santé

- `GET /api/health` répond `200` dès que le serveur tourne (vivacité).
- `GET /api/ready` vérifie la base et répond `503` si elle est injoignable (disponibilité).

L'image tourne avec un utilisateur non-root (`1000:1000`) et son point d'entrée est `node` : lance
`migrate.mjs` avec la même image avant de démarrer l'app (un init container sur Kubernetes, le service
`migrate` avec Compose).
