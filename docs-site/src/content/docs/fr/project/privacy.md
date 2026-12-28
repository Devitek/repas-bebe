---
title: Vie privée
description: Les données que garde Repas Bébé et ce qui quitte ton serveur.
---

Repas Bébé est conçu pour que les données d'une famille restent à la maison.

## Ce qui est enregistré

Tout est dans **ta** base PostgreSQL : produits et codes-barres, ce qu'en dit Open Food Facts, stock,
prénoms et avatars des enfants, menus, plannings, notes, le mot que tu peux ajouter à un repas pas servi, et
réglages de l'app. Pas de compte, pas de statistiques, pas de publicité ni de pistage. Le projet n'a aucun serveur
qui collecte quoi que ce soit.

## Ce qui quitte ton serveur

| Requête | Quand | Ce qui est envoyé |
| --- | --- | --- |
| API Open Food Facts | Un code-barres inconnu est scanné ; tu compares tes corrections dans « Partager mes corrections » (chaque code-barres de tes produits, une fois) | Le code-barres |
| Base partagée | Si elle est activée, au plus une fois par jour ; ou quand tu demandes à la télécharger pour comparer tes corrections | Rien d'autre que la requête |
| Photos des produits | Quand une page affiche une photo (par le navigateur) | L'adresse de l'image |
| GitHub | Tu cliques sur « Proposer une correction » | Ce que tu choisis d'envoyer |

## Sur le téléphone

La **photo et la date de naissance** de chaque enfant ne sont gardées que sur le téléphone (stockage
local du navigateur), jamais sur le serveur ; seul l'âge en mois est envoyé, pour choisir des pots adaptés
(générer un menu, remplacer un pot, changer le planning d'une semaine ou réintégrer un repas), et il n'est pas
gardé. L'app installée garde aussi une copie des pages ouvertes,
pour le hors ligne, et un inventaire en cours.
Désinstaller l'app ou effacer les données du site les supprime.

## Sécurité

L'app n'a pas d'authentification : toute personne qui peut l'atteindre peut modifier les données.
Garde-la sur le réseau de la maison ou derrière un proxy avec connexion. Pour signaler une faille, voir
la [politique de sécurité](https://github.com/Devitek/repas-bebe/security/policy).
