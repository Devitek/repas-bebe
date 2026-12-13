---
title: Inventaire
description: Scanner tout le placard pour vérifier que le stock est juste.
---

<div class="rb-shots">

![Comptage](../../../../assets/shots/inventory.png)
![Récapitulatif](../../../../assets/shots/inventory-recap.png)

</div>

Des pots sont échangés, mangés hors menu, donnés… L'inventaire compare ce qu'il y a **réellement** dans
le placard avec l'app. Ouvre-le depuis **Stock → Inventaire**.

## Compter

Scanne chaque pot du placard, **y compris ceux prévus au menu**. Pour des pots identiques, scannes-en
un et ajuste le nombre avec − et +. Un pack compte tous ses pots. Un code-barres inconnu ouvre le
formulaire d'enregistrement sur place ; un pot sans code-barres se compte depuis la liste des produits
(« Compter un pot sans code-barres »).

La session est gardée sur le téléphone : tu peux verrouiller l'écran, recharger la page ou revenir plus
tard (« Reprendre l'inventaire »). « Abandonner » oublie le comptage sans rien changer.

## Vérifier et appliquer

Rien ne change tant que tu n'as pas appliqué. Le récapitulatif montre :

- **les écarts** : le stock actuel et le nouveau, pour chaque produit compté ;
- **les pots non trouvés** : en stock dans l'app mais pas scannés, cochés pour passer à 0 ; décoche ceux
  que tu as oublié de scanner ;
- **les repas prévus sans leur pot**, avec un lien vers le menu pour les remplacer ;
- **les repas d'aujourd'hui** : déjà servis ou non (après 13 h et 19 h 30 par défaut).

## Le calcul du nouveau stock

Un menu validé retire ses pots du stock tout de suite, alors qu'ils restent dans le placard jusqu'au
repas. Le nouveau stock vaut donc **les pots comptés moins ceux des repas validés encore à venir**. Les
repas passés qui n'ont pas été mangés (pot échangé contre un autre) sont rattrapés automatiquement, et
les repas marqués **Pas servi** ne comptent pas comme à venir.
