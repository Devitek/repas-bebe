---
title: Scanner des pots
description: Ajouter des pots au stock avec la caméra, packs, produits inconnus et corrections rapides.
---

![Scan d'un pot connu](../../../../assets/shots/scan.png)

## Scanner un pot

Dans l'onglet **Scanner**, « Démarrer la caméra » puis vise le code-barres. Dès qu'un code est lu,
l'image se fige et le téléphone vibre : le pot est ajouté une fois, jamais deux. « Scanner le pot
suivant » relance la lecture. Tu peux toujours taper le code-barres ; son dernier chiffre est vérifié
pour éviter les fautes de frappe. L'app ne lit que les codes de produits : EAN-8, EAN-13 et UPC-A.

La caméra demande le HTTPS (voir [Installation](/repas-bebe/fr/start/install/)).

## Pot connu

Le stock augmente du nombre de pots de ce code-barres : 1 pour un pot, 2 pour un pack de deux…
« Bien classé ? » permet de corriger sur place le créneau (midi ou soir) et la catégorie ; les pots du
soir sont toujours végétariens.

## Code-barres inconnu

L'app cherche le code sur [Open Food Facts](https://fr.openfoodfacts.org/) et préremplit le nom, la
marque, la photo et le nombre de pots (« 2 x 200 g » veut dire un pack de 2). L'**âge recommandé** (« dès 8 mois ») est lu sur
Open Food Facts quand il y figure. La catégorie et le
créneau sont devinés d'après le nom (« canard », « du soir »…) : vérifie-les avant d'enregistrer.

- **Pot et pack d'un même produit.** Un pot et son pack ont en général des codes-barres qui ne
  diffèrent que d'un chiffre. Quand l'app reconnaît l'autre format déjà en stock, elle propose d'y
  rattacher le nouveau code : un produit, un stock.
- **Données manquantes.** Open Food Facts n'a parfois pas de nom pour un produit : recopie celui de
  l'étiquette. La contenance d'un pot (« 200 g ») est préremplie quand Open Food Facts la donne, et peut
  être saisie ou corrigée.
- **Base partagée.** Si tu as activé la [base partagée](/repas-bebe/fr/shared-data/), ses corrections
  passent en premier.

## Doublons

Si un même produit a été enregistré deux fois (avant la détection pot/pack par exemple), l'onglet
**Stock** l'affiche dans « Doublons probables » : fusionne-les (codes-barres et stock regroupés) ou
réponds « Pas le même » et la paire ne sera plus proposée.
