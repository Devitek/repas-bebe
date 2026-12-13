---
title: Introduction
description: Ce que fait Repas Bébé, pour qui, et comment.
---

Repas Bébé est une petite application web que tu héberges toi-même pour gérer les **petits pots** de
ton bébé : ce qu'il y a dans le placard, et ce qu'il mange cette semaine, le midi et le soir. Elle a
été conçue pour une famille, puis publiée en open source pour que d'autres puissent l'utiliser.

## Ce qu'elle fait

- **Le stock en scannant.** Scanne le code-barres d'un pot ou d'un pack avec le téléphone : le stock
  augmente du bon nombre de pots. Un pot et son pack (deux codes-barres différents) sont reconnus comme
  un seul produit, avec un seul stock.
- **Un menu chaque semaine.** Un pot le midi et un pot le soir, du lundi au dimanche, à partir du stock
  réel : environ trois viandes variées, deux poissons et deux repas végétariens le midi, jamais deux
  jours de suite le même type ni deux plats proches. Les pots du soir (toujours végétariens) sont
  réservés au dîner.
- **Ajuster à la main.** Remplace un pot en un geste, vois pourquoi un pot convient moins bien, note
  ce que le bébé a aimé, prépare la semaine suivante à l'avance.
- **Garder un stock juste.** Valide le menu pour retirer ses pots du stock, ou fais un
  [inventaire](/repas-bebe/fr/guides/inventory/) complet pour comparer l'app et le placard.

## Comment ça marche

L'app est un serveur [TanStack Start](https://tanstack.com/start) (React) avec une base
[PostgreSQL](https://www.postgresql.org/), livré dans une seule image Docker. Les noms, marques et
photos viennent d'[Open Food Facts](https://fr.openfoodfacts.org/), la base ouverte des produits
alimentaires. En option, une [base partagée de corrections](/repas-bebe/fr/shared-data/) corrige ce
qu'Open Food Facts a de faux pour les petits pots.

Il n'y a **ni compte ni authentification** : utilise-la sur le réseau de la maison, ou derrière ton
propre reverse proxy avec connexion. Voir [Installation](/repas-bebe/fr/start/install/).

## Langue

L'interface existe en français et en anglais : elle suit la langue du navigateur, et se change dans
l'app (Réglages → Langue). Cette documentation existe en français et en anglais. Traduire l'app dans une
autre langue est une [contribution](https://github.com/Devitek/repas-bebe/blob/main/CONTRIBUTING.md#traductions)
bienvenue.
