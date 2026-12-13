---
title: Configuration
description: Variables d'environnement et réglages.
---

## Variables d'environnement

| Variable | Valeur par défaut | Description |
| --- | --- | --- |
| `DATABASE_URL` | `postgres://repas:repas@localhost:5432/repas_bebe` | Connexion à la base PostgreSQL. |
| `PORT` | `3000` | Port d'écoute du serveur. |
| `SHARED_CORRECTIONS_URL` | `https://devitek.github.io/repas-bebe/data/corrections.json` | Adresse de la [base partagée](/repas-bebe/fr/shared-data/), quand elle est activée. Pointe vers ta propre copie pour relire les changements avant de les utiliser. |

## Réglages dans l'app

Les **Réglages** s'ouvrent depuis le prénom de l'enfant en haut du menu (ou la roue s'il n'y a qu'un enfant).

**Réglages → Utiliser la base partagée**, désactivé par défaut. Tant qu'il l'est, le serveur ne contacte
jamais le site qui publie la base. Une fois activé, la base est téléchargée puis gardée en mémoire
24 heures.

**Réglages → Langue** : français ou anglais. Par défaut, l'app suit la langue du navigateur ; un choix
manuel est mémorisé sur l'appareil (cookie `repas-lang`). Le nom et les raccourcis de l'app installée
suivent la même langue.

## Requêtes sortantes

Le serveur n'appelle que :

- **Open Food Facts**, quand un code-barres inconnu est scanné (nom, marque, photo, contenance) ;
- l'adresse de la **base partagée**, seulement si tu l'as activée.

Les photos des produits sont chargées par le navigateur depuis Open Food Facts. Rien d'autre ne quitte
ton serveur.
