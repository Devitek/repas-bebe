# Arbitrages des briefs n° 2 et n° 3 (13 décembre 2026)

Livraisons de Claude Design : [brief-2/](brief-2/README.md) (profils, mire, réglages) et
[brief-3/](brief-3/README.md) (menu par enfant, repas hors de la maison, pot non servi, âge des pots).
Les maquettes et les arbitrages ci-dessous font foi pour les issues #33 (multi-profil), #34 (âge),
#35 (plannings) et #36 (pot non servi). Suivi de la demande : #39.

## Décisions qui précisent ou corrigent les livraisons

1. **Texte de la base partagée dans les Réglages : le texte de la livraison n'est pas retenu.** Il laisse
   croire que corriger un pot partage la correction. Or activer la base partagée ne fait que télécharger
   les corrections ; partager les siennes est un geste explicite (#41). Texte retenu : « Corrections
   d'Open Food Facts relues par la communauté (nom, catégorie, créneau, pots par pack). Désactivée,
   l'app ne contacte jamais le site qui la publie. » Un lien « Partager mes corrections » s'ajoutera avec
   #41.
2. **Titre de la mire** : « Qui mange ? », aide « Choisis l'enfant pour voir son menu. » (anglais :
   « Who's eating? »).
3. **Changer le planning d'une semaine commencée** : seuls aujourd'hui et les jours à venir changent, et
   leurs ajustements sont effacés. Les repas passés ne bougent jamais. Si le menu est validé, les pots
   ajoutés sont décomptés et les pots retirés remis en stock.
4. **Supprimer un profil** : ses menus, notes, plannings et autorisations d'âge sont effacés sur tous
   les appareils. Les pots déjà décomptés pour ses repas à venir (menu validé) reviennent dans le stock.
5. **Avatar obligatoire, même avec une photo** : c'est lui qui s'affiche sur les autres appareils, où la
   photo n'existe pas. Un avatar est choisi d'office, modifiable.
6. **Âge sur la fiche produit** : la fiche montre la situation de **chaque** enfant (trop jeune avec
   « Autoriser dans les menus de <prénom> », ou adapté), quel que soit l'enfant courant. Les notes
   « Il a aimé ? » et « Proposer dans les menus de <prénom> » restent celles de l'enfant courant, avec la
   puce avatar + prénom.

## Propositions acceptées telles que livrées

- **Mire** : vignettes carrées arrondies (120 px mobile, 160 px ordinateur) ; « Ajouter un enfant » en
  vignette pointillée ; « Gérer les profils » en lien en bas ; mode gestion avec pastilles crayon et
  « Terminé » ; note neutre « sur un autre appareil ».
- **Profil** : date de naissance facultative ; âge calculé en pastille ; mention « reste sur ce
  téléphone » ; planning « Tous les repas » créé par défaut avec chaque profil ; modèle brouillon de la
  fiche produit ; zone de danger ; textes d'erreur proposés.
- **En-tête** : pilule de l'enfant (avatar, prénom, âge, ▾) au-dessus du titre de semaine ; feuille
  « Pour qui ? » (menu déroulant sur ordinateur) ; avec un seul enfant, avatar et prénom sans fond et roue
  « Réglages ». L'aide « Touche un pot pour le changer » disparaît.
- **Réglages** : page de détail (« ‹ Menu »), accessible depuis le sélecteur ou la roue ; sections Enfants,
  Plannings de l'enfant courant, Langue (« Langue du navigateur », « Français », « English »), Base
  partagée (texte du point 1), À propos ; sommaire à gauche sur ordinateur.
- **Plannings** : grille jours en lignes × Midi / Soir ; raccourcis (puces « Tout à la maison »,
  « Midis lun. – ven. dehors », « Tous les soirs », bascule d'une colonne ou d'une ligne) ; nouveau
  planning coché 14/14 ; le planning par défaut ne peut pas être supprimé.
- **Avatars** : les 10 de [brief-2/avatars/](brief-2/avatars/) (renard, ours, lapin, chat, hibou,
  grenouille, baleine, pingouin, fraise, panda).
- **Menu** : case « Pas à la maison » avec sa cause ; case ajustée (« ↺ réintégré », ou « exclu cette
  semaine » en pointillés) ; étiquette « dès 12 mois · autorisé » ; case « Pas servi » (vignette atténuée,
  motif, note, pas de « Noter ») ; bandeau info « âge de <prénom> inconnu sur cet appareil » ; état vide
  d'une semaine sans repas à la maison.
- **Planning de la semaine** : choisi dans une pastille de l'en-tête (« ⌂ Semaine nounou · 1 ajustement »),
  feuille avec l'effet chiffré.
- **Feuille du repas** : actions « Pas servi » (repas passés et du jour) et « Pas à la maison » (aujourd'hui
  et à venir) au-dessus de « Remplacer par… » ; réintégrer un repas tire un pot automatiquement,
  remplaçable ensuite ; toast « Pot remis en stock · Annuler » ; « Finalement servi » et « Modifier le
  motif ou la note ».
- **Remplacer** : pots trop grands en bas (« Pas adaptés à <prénom> »), choisissables à la main ; « dispo »
  = stock moins les pots prévus pour les autres enfants.
- **Âge d'un pot** : carte « Âge recommandé » sur la fiche ; saisie par puces (4 à 24 mois) et compteur
  « Autre âge » ; champ prérempli au scan avec l'effet par enfant.
- **Ordinateur** : feuilles en panneau latéral de 400 px ; le bouton « Scanner » de la barre du haut passe
  en secondaire quand l'écran ou le panneau a déjà un bouton principal.
- **Tokens** : `tokens-profils.css` (tailles seulement) rejoint `src/styles/`. Pour l'accent, la
  référence est `src/styles/tokens.css` (`#c1523a`, `#b0482e`, ajustés pour le contraste AA) ; le
  `tokens.json` du handoff précédent, versionné tel quel, garde les anciennes valeurs.
