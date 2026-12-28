---
title: Configuration
description: Variables d'environnement et réglages.
---

## Variables d'environnement

| Variable | Valeur par défaut | Description |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://repas:repas@localhost:5432/repas_bebe` | Connexion à la base PostgreSQL. |
| `PORT` | `3000` | Port d'écoute du serveur. |
| `ALLOWED_HOSTS` | vide | [Noms sous lesquels l'app répond](#noms-autorisés), par exemple `repas.example.com`. Recommandé. |
| `TZ` | `UTC` avec Docker, sinon celui de la machine | Fuseau horaire du foyer, par exemple `Europe/Paris`. Il décide quand une semaine commence et finit. |
| `SHARED_CORRECTIONS_URL` | `https://devitek.github.io/repas-bebe/data/corrections.json` | Adresse de la [base partagée](/repas-bebe/fr/shared-data/), quand elle est activée. Pointe vers ta propre copie pour relire les changements avant de les utiliser. |

Avec Docker Compose, mets `ALLOWED_HOSTS` et `TZ` dans un fichier `.env` à côté de `compose.yaml`. Il lit aussi
`POSTGRES_PASSWORD`, `REPAS_BEBE_IMAGE` et `REPAS_BEBE_BIND` : voir [Installation](/repas-bebe/fr/start/install/).
Pour changer `SHARED_CORRECTIONS_URL`, décommente sa ligne dans `compose.yaml`.

### Noms autorisés

Donne à `ALLOWED_HOSTS` le nom que tu tapes dans le navigateur, sans `https://` ni port. Sépare
plusieurs noms par des virgules : `ALLOWED_HOSTS=repas.example.com,192.168.1.20`. L'app refuse alors les
requêtes faites sous un autre nom (statut 421).

- Si tu ouvres l'app par son adresse IP ou sur `localhost`, ajoute-les à la liste.
- Ton reverse proxy doit transmettre le nom d'origine (en-tête `Host`). Caddy et Traefik le font ; avec
  nginx, ajoute `proxy_set_header Host $host;`.
- `/api/health` et `/api/ready` répondent toujours, pour les sondes.

Quand la variable est vide, l'app répond sous n'importe quel nom et l'indique dans son journal au
démarrage.

## Réglages dans l'app

Les **Réglages** s'ouvrent depuis le prénom de l'enfant en haut du menu (ou la roue s'il n'y a qu'un enfant).

**Réglages → Utiliser la base partagée**, désactivé par défaut. Tant qu'il l'est, le serveur ne contacte
le site qui publie la base que si tu le demandes, avec « Télécharger pour comparer » dans « Partager mes
corrections ». Une fois activé, la base est téléchargée puis gardée en mémoire
24 heures.

**Réglages → Langue** : français ou anglais. Par défaut, l'app suit la langue du navigateur ; un choix
manuel est mémorisé sur l'appareil (cookie `repas-lang`). Le nom et les raccourcis de l'app installée
suivent la même langue.

## Requêtes sortantes

Le serveur n'appelle que :

- **Open Food Facts**, quand un code-barres inconnu est scanné (nom, marque, photo, contenance), et quand tu
  compares tes corrections dans « Partager mes corrections », pour chaque code-barres pas encore lu ;
- l'adresse de la **base partagée**, si tu l'as activée ou si tu as demandé à la télécharger pour comparer.

Les photos des produits sont chargées par le navigateur depuis Open Food Facts. Rien d'autre ne quitte
ton serveur.
