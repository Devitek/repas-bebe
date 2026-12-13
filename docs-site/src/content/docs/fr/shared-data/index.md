---
title: Base partagée
sidebar:
  label: Présentation
description: Une base facultative, tenue par la communauté, qui corrige les données d'Open Food Facts pour les petits pots.
---

[Open Food Facts](https://fr.openfoodfacts.org/) est une formidable base ouverte, mais les petits pots
y sont souvent incomplets : un nom manquant, un pack vu comme un seul pot, un pot et son pack
enregistrés comme deux produits sans lien. Chaque instance de Repas Bébé corrige ça à la main ; la
**base partagée** permet à tout le monde de profiter d'une correction faite une fois.

## L'utiliser

Dans l'app, **Scanner → « Utiliser la base partagée »**. Elle est **désactivée par défaut** : tant
qu'elle l'est, ton serveur ne contacte jamais le site qui la publie.

Une fois activée, le serveur télécharge
[`corrections.json`](https://devitek.github.io/repas-bebe/data/corrections.json) (quelques kilo-octets),
le garde en mémoire 24 heures et s'en sert quand un **code-barres inconnu** est scanné :

1. les corrections complètent ou remplacent ce que dit Open Food Facts ;
2. une correction qui regroupe un pot et son pack les rattache au même produit.

Les corrections ne modifient jamais les produits déjà dans ton stock. La base ne contient que des
informations produit (codes-barres, noms, marques, catégories) : rien n'est envoyé depuis ton instance.

## Proposer une correction

- Depuis une **fiche produit** dans l'app : « Proposer une correction » ouvre une issue GitHub
  préremplie.
- Ou directement avec le
  [formulaire de correction](https://github.com/Devitek/repas-bebe/issues/new?template=correction.yml).

Ne remplis que ce qui est faux ou manquant sur Open Food Facts, recopié **depuis l'étiquette du pot**.
Un compte GitHub est nécessaire.

Tu peux aussi corriger le produit directement sur Open Food Facts : ça aide toutes les applications qui
l'utilisent.

## Le parcours d'une correction

1. Un mainteneur vérifie l'issue et ajoute le label `correction-acceptée`.
2. Une GitHub Action la valide et ouvre une pull request qui l'ajoute à
   [`shared-data/corrections.json`](https://github.com/Devitek/repas-bebe/blob/main/shared-data/corrections.json).
   Si la proposition n'est pas valable, l'action explique pourquoi dans l'issue.
3. Un mainteneur relit et fusionne la pull request ; le site de documentation publie le nouveau
   fichier.

Chaque changement est un commit relu : l'historique de la base est celui de ce fichier.

## Héberger ta propre copie

Renseigne `SHARED_CORRECTIONS_URL` avec n'importe quelle adresse qui sert un fichier au
[même format](/repas-bebe/fr/shared-data/format/), par exemple un fork que tu relis avant de le mettre à
jour.
