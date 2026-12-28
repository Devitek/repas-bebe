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

Pour voir ce qu'elle contient, [explore les corrections](/repas-bebe/fr/shared-data/explore/) : cherche
par nom, marque ou code-barres, et compare ce que disait Open Food Facts avec ce que la base corrige.

## L'utiliser

Dans l'app, **Réglages → Utiliser la base partagée**. Elle est **désactivée par défaut** : tant
qu'elle l'est, ton serveur ne contacte le site qui la publie que si tu demandes à la télécharger, pour
comparer tes propres corrections.

Une fois activée, le serveur télécharge
[`corrections.json`](https://devitek.github.io/repas-bebe/data/corrections.json) (quelques kilo-octets),
le garde en mémoire 24 heures et s'en sert quand un **code-barres inconnu** est scanné :

1. les corrections complètent ou remplacent ce que dit Open Food Facts ;
2. une correction qui regroupe un pot et son pack les rattache au même produit.

Les corrections ne modifient jamais les produits déjà dans ton stock. La base ne contient que des
informations produit (codes-barres, noms, marques, catégories) : rien n'est envoyé depuis ton instance.

## Partager toutes tes corrections

Dans l'app, **Réglages → Partager mes corrections** retrouve tout ce que tu as corrigé à la main : pour
chaque produit, ce qui diffère d'Open Food Facts et de la base partagée. La comparaison lit Open Food
Facts code par code, ce qui prend une minute ; elle continue sur ton serveur si tu quittes la page. Si la
base partagée est désactivée, l'app demande ton accord avant de la télécharger une fois pour comparer
(le réglage reste désactivé).

Les corrections sont rangées en trois groupes : **Nouvelles**, **Différentes de la base** (un mainteneur
tranchera) et **Déjà partagées** par ton foyer, depuis n'importe quel appareil. Décoche ce que tu
préfères garder, puis **Partager** : GitHub s'ouvre avec un lot prérempli, tu le relis et tu l'envoies.
Seules les données des pots partent : jamais le stock, les notes, les menus ni les enfants. Un compte
GitHub est nécessaire.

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

1. Un mainteneur lit l'issue et ajoute le label `analyse-correction` : une GitHub Action contrôle la
   proposition et répond dans l'issue avec une **analyse** (ce qui serait ajouté, confirmé ou complété,
   et les éventuels conflits). Rien ne change encore ; reposer le label met l'analyse à jour.
2. Si tout est bon, le mainteneur ajoute le label `correction-acceptée`. Seuls les mainteneurs du dépôt
   peuvent utiliser ces deux labels.
3. L'action enregistre ce que disait Open Food Facts à ce moment et prépare une pull request qui ajoute la
   correction à
   [`shared-data/corrections.json`](https://github.com/Devitek/repas-bebe/blob/main/shared-data/corrections.json).
   Elle donne son lien dans l'issue. Pour un lot, chaque correction déjà présente avec la même valeur compte
   comme une **confirmation** ; un lot qui contient une valeur différente (un conflit) n'est pas intégré :
   les conflits sont listés dans l'issue, à trancher d'abord.
4. Le mainteneur approuve les vérifications de la pull request, la relit et la fusionne. Le site est alors
   publié, le contributeur remercié et l'issue fermée.

Chaque changement est un commit relu : l'historique de la base est celui de ce fichier.

## Héberger ta propre copie

Renseigne `SHARED_CORRECTIONS_URL` avec n'importe quelle adresse qui sert un fichier au
[même format](/repas-bebe/fr/shared-data/format/), par exemple un fork que tu relis avant de le mettre à
jour.
