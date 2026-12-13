# Arbitrages du brief n° 4 (13 décembre 2026)

Livraison de Claude Design : [brief-4/](brief-4/README.md) (partager ses corrections depuis l'app,
explorateur de la base partagée). Les maquettes et les arbitrages ci-dessous font foi pour l'issue #41.

## Décisions du propriétaire

1. **Explorateur du site** : la présentation en cartes de la livraison (41a-c) est retenue pour le
   moment. Une **vue en tableau de toutes les modifications** (avant / après, ajout / modification) est
   demandée en plus, au brief n° 4 bis.
2. **Valeur « avant »** : quand une correction est acceptée, l'action GitHub enregistre aussi ce que disait
   Open Food Facts à ce moment (champ `off` du format v2). Le site reste statique ; il pourra signaler une
   correction devenue inutile si Open Food Facts a été corrigé depuis.
3. **Comparaison en arrière-plan** (40b) : elle continue sur le serveur si l'on quitte la page ; son état
   est enregistré, la liste attend sur tous les appareils.
4. **Incohérence du jeu de données** signalée par la livraison (C1 « nouvelle » dans l'app alors que le
   site la contient déjà) : propre aux maquettes, sans effet sur les règles.

## Propositions acceptées telles que livrées

- Réglages : « Partager mes corrections » (« Envoie au projet ce que tu as corrigé sur tes pots. Tu
  choisis quoi. ») et « Voir la base partagée ↗ » (vers l'explorateur). L'export existant **garde son
  libellé** « Exporter mes produits » : il exporte tous les produits, pas seulement les corrections.
- Texte de l'interrupteur : « Quand tu scannes un pot inconnu, l'app profite des corrections des autres
  familles. »
- Téléchargement « pour comparer » ponctuel, qui ne réactive pas le réglage (40c).
- Liste (40d) : puces de résumé, groupe « Différente de la base » signalé en alerte, « Déjà partagées »
  atténuées avec leur date, corrections identiques seulement comptées, bouton « Partager N corrections ».
- Détail (40e) : une carte par champ, lignes empilées Open Food Facts / Base partagée / Toi.
- Envoi (40f) : étapes, bandeau neutre « Il te faut un compte GitHub, gratuit », variante « lot trop
  long » (seul endroit où apparaît « JSON »).
- Retour (40g) : lot marqué partagé dès l'ouverture de GitHub, lien « Je ne l'ai pas envoyé » pour revenir
  en arrière.
- Explorateur : page « Explore the corrections » (pastille « New »), sans sommaire « On this page »,
  recherche, filtres catégorie / créneau / marque, confirmations en points.

## Brief n° 4 bis : vue tableau (13 décembre 2026)

Livraison : [brief-4bis/](brief-4bis/README.md). **Toutes les propositions sont acceptées** : bascule
« Cards / Table » (`?view=table`), une ligne par champ groupée par produit, avant (gris) → après (gras),
« Not on Open Food Facts », « guessed from the name », pastilles « + Added » / « ↻ Changed », filtre Type en
vue tableau (le filtre de créneau devient « All meals / Lunch / Dinner »), tableau de 58 rem avec en-tête
collé, mobile en lignes empilées avec tri par menu, tri par en-têtes cliquables, « No longer needed » avec
« Suggest removing it », 50 produits par page, pastille « New » retirée.

**« No longer needed »** : le build du site interroge Open Food Facts (avec pause entre les requêtes) et
ajoute l'information au fichier publié ; un build planifié chaque semaine la rafraîchit. Si Open Food Facts
ne répond pas, le site se publie sans ce marquage. Aucun commit automatique.
