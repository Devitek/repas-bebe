---
title: Contribuer
description: Lancer le projet en local, les vérifications à passer et comment proposer un changement.
---

Les contributions sont les bienvenues : signalements de bugs,
[corrections pour la base partagée](/repas-bebe/fr/shared-data/), documentation, code. Le guide complet
est dans [`CONTRIBUTING.md`](https://github.com/Devitek/repas-bebe/blob/main/CONTRIBUTING.md) ; voici
l'essentiel.

## Lancer en local

Prérequis : Node.js 22.19 ou plus récent, [pnpm](https://pnpm.io/), Docker (pour PostgreSQL).

```sh
docker run -d --name repas-bebe-pg -p 5432:5432 \
  -e POSTGRES_USER=repas -e POSTGRES_PASSWORD=repas -e POSTGRES_DB=repas_bebe postgres:17
cp .env.example .env
pnpm install
node --env-file=.env migrate.mjs
pnpm dev                 # http://localhost:3000
```

## Vérifications

L'intégration continue lance, et une pull request doit passer :

```sh
pnpm typecheck
node shared-data/cli.mjs validate
pnpm i18n:check
pnpm test
pnpm build
```

## Changer la base de données

Modifie `src/db/schema.ts`, puis `pnpm db:generate` crée la migration SQL dans `drizzle/`. Commite les
deux. `node --env-file=.env migrate.mjs` applique les migrations en attente.

## Pull requests

- Un sujet par pull request, sur sa propre branche.
- Les titres suivent les [Conventional Commits](https://www.conventionalcommits.org/fr/) (`feat:`,
  `fix:`, `docs:`…) : ils produisent le changelog et les numéros de version.
- Les données d'exemple (tests, captures, documentation) sont fictives : des marques comme « Acme
  Bébé » et des codes-barres comme `3000000000014`.

## Premières contributions

- **Traduire l'app dans une autre langue** : l'interface utilise des catalogues Lingui (fichiers `.po`),
  voir [`CONTRIBUTING.md`](https://github.com/Devitek/repas-bebe/blob/main/CONTRIBUTING.md#traductions).
- Améliorer la reconnaissance des catégories d'après le nom des produits (`src/lib/suggest.ts`).
- Proposer des corrections pour les pots que tu as chez toi.
