# Handoff : refonte de « Repas Bébé »

## Overview
Refonte complète de Repas Bébé, une web app privée et auto-hébergée qui gère un stock de petits pots (scan de code-barres) et génère le menu de la semaine (un pot le midi et un pot le soir, du lundi au dimanche). Le périmètre couvre quatre écrans, toutes leurs variantes d'état, un système de composants et des tokens :
- Menu (accueil)
- Scanner
- Stock
- **Fiche produit** (nouvelle page)

Le design est pensé d'abord pour mobile (390 px), puis décliné pour ordinateur (1280 px).

## About the Design Files
Les fichiers de `designs/` sont des **références de design en HTML** : des maquettes qui montrent l'apparence et le comportement attendus. **Ce n'est pas du code de production.** Il faut **recréer ces écrans dans le code existant** (React + CSS simple, sans bibliothèque de composants lourde), avec ses conventions. Ouvre chaque `.dc.html` dans un navigateur, en gardant `support.js` à côté : chaque fichier est une planche qui montre plusieurs écrans côte à côte. Les captures sont dans `screenshots/`.

## Fidelity
**Haute fidélité.** Les couleurs, la typographie, les rayons, les tailles et les libellés sont définitifs. Il faut les reproduire fidèlement en s'appuyant sur `tokens.css`. Seules les photos et illustrations sont des emplacements rayés provisoires (voir Assets).

---

## Navigation (global)
- **Mobile (< 900 px)** : barre d'onglets fixe en bas, `84px` (zone sûre incluse), fond `--carte`, `border-top: 1px solid #eee3d8`. Elle a trois colonnes égales : **Menu · Scanner · Stock**.
  - **Scanner** est un rond de `64px` au centre, remonté de `-26px` : fond `--accent`, `border: 4px solid --fond`, ombre `--ombre-scan`, icône viseur blanche.
  - **Onglet actif** : pastille `52×30` en `--accent-doux` derrière l'icône, libellé en `--accent-texte` graisse 800. Onglet inactif : `--texte-2` graisse 600. Libellés en 12 px.
  - Sur Scanner actif, le rond garde son fond et reçoit en plus un halo `0 0 0 3px --accent-doux`.
- **Ordinateur (≥ 900 px)** : barre du haut de `64px`.
  - À gauche, « Repas Bébé » en 18/800 couleur `--accent-texte`.
  - Ensuite, les onglets Menu / Stock en pilules de `40px` (actif : `--accent-doux` + `--accent-texte`).
  - À droite, le bouton « Scanner » en accent, `44px`.
- **Pages de détail** (Fiche produit) : pas de barre d'onglets sur mobile. En haut, un bouton retour « ‹ {page précédente} » de `44px`, en `--accent-texte` 15/700.
- **Navigation entre semaines** (à ne pas développer maintenant, la place est prévue) : l'en-tête du Menu a des flèches ‹ › de `44×44` (grisées `#cfc3b8` pour l'instant) de part et d'autre d'un bloc centré :
  - « Semaine du 9 au 15 novembre » (12/600 `--texte-3`) ;
  - « Menu de la semaine » (22/800).

## Écrans

### 1. Menu de la semaine — `designs/Menu.dc.html` (M1–M6, M-D)
**En-tête** : flèches semaine + titre (voir Navigation). En dessous, une pastille d'état et l'aide « Touche un pot pour le changer » en 13 px `--texte-3`.
- **Brouillon** : pastille « Brouillon », fond blanc, `1px dashed #d4c3b4`.
- **Validé** : pastille « ✓ Validé — stock décompté », fond `--succes-doux`, texte `#2a6a33`.
- **Aucun menu** : pas de pastille.

**Bandeaux** (cumulables, `gap 8px`, marges latérales `16px`) : rayon 14, `padding 10px 12px`, texte 13/1.4, avec à gauche une pastille ronde de `20px` « ! » de la couleur du texte. Le début du message est en gras.
- **Erreur** : `--erreur-doux` / `--erreur`, ex. « **Pas de connexion.** Le menu n'a pas pu être régénéré, réessaie dans un instant. »
- **Variété limitée** (brouillon uniquement) : `--alerte-doux` / `--alerte-texte`, ex. « **Variété limitée :** aucun pot poisson ni viande rouge en stock pour le midi. Certains pots reviennent plusieurs fois. »
- **Repli du soir** : mêmes couleurs, « **Plus assez de pots du soir :** des pots végétariens du midi les remplacent mercredi et jeudi. Pense à en racheter ! »

**Carte jour** (liste verticale, `gap 10px`) : fond blanc, rayon 18, `padding 12px 12px 6px`, ombre `--ombre-1`.
- Titre « Lundi 9 » en 15/800.
- **Aujourd'hui** : pastille « Aujourd'hui » (11/800, blanc sur `--accent`, pilule) et anneau `0 0 0 2.5px --accent` autour de la carte.
- Deux **cases repas** (Midi, Soir), chacune en ligne `min-height 56px`, `gap 10px`, `padding 6px`, rayon 14 :
  1. Libellé créneau de `36px` de large, « MIDI » / « SOIR », style `--t-creneau`, uppercase, couleur `--texte-3`.
  2. **Vignette** de `48×48`, rayon 12, avec un petit rond blanc « + » de 18 px en bas à droite qui signale qu'on peut agrandir. **Toucher la vignette ouvre la photo en grand.**
  3. Texte : nom du pot (14/600, retour à la ligne libre, `text-wrap: pretty`), puis une ligne avec la **marque** (12/500 `--texte-3`), le badge de catégorie et éventuellement la marque « ! pot du midi ».
  4. **Toucher le reste de la case ouvre la feuille « Remplacer ».**
- Variantes de case :
  - **Sélectionnée** : fond `--accent-doux` + `inset 0 0 0 2px --accent`.
  - **Repli du soir** : badge supplémentaire « ! pot du midi », `--alerte-doux` / `--alerte-texte`.
  - **Vide** : boîte `min-height 48`, `1.5px dashed #dccbbd`, rayon 12, texte « Aucun pot disponible » 13.5 `--texte-3`.

**Actions en bas** (au pouce, au-dessus de la barre d'onglets) : conteneur avec un dégradé du transparent vers `--fond`, `padding 20px 16px 12px`, `gap 10px`.
- **Brouillon** : bouton secondaire « ↻ Régénérer » (`52px`, blanc, bord `1.5px --bord`, rayon 16) et bouton principal flexible « Valider · retirer 14 pots ».
- **Aucun menu** : bouton principal « Générer le menu » de `56px` sur toute la largeur.
- **Validé** : aucune action.
- La liste garde un `padding-bottom` d'environ 180 px pour ne jamais passer sous ces boutons.

**État vide** (aucun menu) : carte blanche, rayon 22, `padding 32/22`, centrée.
- Illustration de 180×140.
- Titre « Pas encore de menu cette semaine » (19/800).
- Texte « Il y a 23 pots en stock. Génère un menu : 14 pots, midi et soir, du lundi au dimanche. »
- Lien « Ou scanner d'abord des pots ».

**Feuille « Remplacer »** (M3, M5) : voile `--voile`. La feuille monte du bas : `--fond`, rayon `26px 26px 0 0`, `padding 8px 16px 28px`, poignée de 40×5.
- **En-tête** : surtitre « JEUDI · MIDI » (12/700 uppercase `--texte-3`), titre « Remplacer « {nom} » » (18/800), bouton fermer rond de `44px`.
- **Si le menu est validé** : note `--info-doux` « Menu validé : l'ancien pot sera remis en stock et le nouveau décompté. »
- **Liste** : carte blanche rayon 18. Chaque ligne fait au moins `60px`, vignette 44, séparateur `--bord-doux`.
  - Première ligne : la **suggestion**, fond `#fff7f3` + pastille « ★ Suggestion » (blanc sur accent).
  - À droite du nom : « N dispo » (12/700).
  - Puis le badge catégorie et les **remarques** en étiquettes discrètes : `1px solid #e3d7cb`, rayon 6, 11.5 px `--texte-2`. Les remarques possibles : « proche de la veille », « proche du lendemain », « proche du soir », « proche du midi », « même type que la veille ou le lendemain », « déjà 2× cette semaine », « pot du midi ».
  - 5 lignes, puis un pied de liste « Voir les N pots disponibles ».
- **Aucune alternative** : bloc blanc centré, « Aucun autre pot disponible pour ce créneau » + « Scanne de nouveaux pots du soir pour avoir le choix. »
- **Chargement** : 3 lignes squelettes (voir Composants).
- Toucher une ligne remplace le pot, ferme la feuille et affiche le toast « Pot remplacé · Annuler ».

**Photo en grand** (M4) : voile `--voile-photo`, bouton fermer rond de 48.
- Photo de 350×350, rayon 24.
- Surtitre « MERCREDI · MIDI » (`#f0c6b8`), nom en 22/800 blanc, puis « {marque} · {contenance} · {N} en stock ».
- Deux boutons de 52 px : « Voir la fiche produit » (blanc) et « Remplacer » (contour blanc à 50 %).

**Ordinateur (M-D)** : contenu à gauche, panneau de remplacement à droite (400 px, `border-left`).
- En-tête sur une ligne : ‹ › + titre 26/800 + pastille d'état ; actions à droite en 44 px.
- Le menu est une grille `130px 1fr 1fr` : en-têtes « ☀ Midi » / « ☾ Soir », puis 7 lignes. La ligne du jour a un fond `--accent-tres-doux` et une barre gauche `inset 4px 0 0 --accent`.
- Les noms longs restent lisibles en largeur.

### 2. Scanner — `designs/Scanner.dc.html` (S1–S10)
- **S1, au repos** : titre « Scanner un pot » + « Vise le code-barres, le pot est ajouté tout seul. »
  - Zone sombre de 300 px (`#3a3230`, rayon 24) avec le cadre de visée en pointillés.
  - Bouton « Démarrer la caméra » de `56px`.
  - Dessous, saisie manuelle « …ou taper le code-barres » : champ `52px` en police code + bouton « OK » de 64×52 (fond `--texte`).
- **S2, caméra active** : flux sur 560 px. Cadre de 260×130, `3px` blanc, rayon 16, avec le reste de l'image assombri (`box-shadow 0 0 0 2000px rgb(0 0 0/.35)`) et une ligne laser `#ff8f73`. Consigne « Place le code-barres dans le cadre ». Bouton « Arrêter ».
- **S3, caméra refusée** : carte blanche bordée `#f3cfc2`.
  - Titre « La caméra n'est pas accessible ».
  - Texte : « Le navigateur l'a refusée, ou la page n'est pas ouverte en **https://**… »
  - Bouton « Réessayer ».
  - Le champ manuel est mis en avant avec un bord accent de 2px.
- **Après une lecture, la caméra se fige** : image figée de 260 px avec l'étiquette « en pause · image figée ». La carte de résultat chevauche l'image de `-36px`, avec l'ombre `--ombre-2`. En bas, toujours « Arrêter » + « Scanner le pot suivant » (`56px`, 16/800).
- **A, pot connu (S4)** : pastille ronde verte de 60 px « +2 » (24/800).
  - « Ajouté au stock » (13/800 `--succes`), le nom (17/700), puis « Babybio · pack de 2 · stock : 5 ».
  - Séparateur, puis « Bien classé ? » : contrôle segmenté Midi/Soir (piste `--sable`, rayon 14, segments de 44 px, segment actif blanc ombré) et sélecteur de catégorie de 48 px qui affiche le badge.
  - Lien « Voir la fiche produit › » (44 px).
  - Changer une valeur l'**enregistre immédiatement** (sur cet écran uniquement) et affiche « ✓ corrigé » en vert à droite.
- **S5, corrigé en Soir** : la catégorie est verrouillée (fond `--sable-2`, suffixe « verrouillé »), avec l'aide « Pot du soir → toujours végétarien. »
- **B, code inconnu (S6–S9)** : carte formulaire avec le surtitre « Nouveau code-barres » (accent) et le code en 18 px police code.
  - **Aperçu Open Food Facts** :
    - trouvé : bloc `--sable-2` avec photo de 64, « Trouvé sur Open Food Facts », nom, « marque · 2 × 200 g » ;
    - connu sans nom : bloc `--alerte-doux`, « **Open Food Facts connaît ce code, mais sans nom.** Recopie le nom depuis l'étiquette. » ;
    - introuvable : bloc `--sable`, « **Inconnu d'Open Food Facts.** Pas grave : remplis les infos à la main. »
  - **Rapprochement** : bloc `--succes-doux` / `--succes-texte`. « **Même produit que « Pâtes bolo végé » ?** Code-barres voisin de 3288130510607 et nom proche. Ce code sera rattaché à ce produit : un seul stock, pas de doublon. »
  - **« Ce code-barres correspond à… »** : deux options radio de 52 px, rayon 14. L'option choisie a un bord accent de 2px et un point radio `6px solid accent`.
    - « Un produit déjà en stock (l'autre format : pot ou pack) » ouvre une liste : suggestions en tête marquées ★, ligne choisie sur fond `#fdf1ec` avec ✓, puis « Chercher parmi les N produits… ».
    - « Un nouveau produit » ouvre les champs Nom, Marque, Créneau (segmenté, avec « pot spécial soir » sous Soir) et Catégorie. Si Soir est choisi, la catégorie est verrouillée sur Végétarien.
      - Détection automatique : note `--info-doux`, « Devinés d'après le nom (« canard ») : **midi · Canard**. Vérifie avant d'enregistrer. »
      - Si un rapprochement proposé a été refusé : « Rapprochement avec « X » refusé : il ne sera plus proposé. »
  - **« Combien de pots avec ce code ? »** : compteur XL (boutons − / + de 56×56, chiffre au centre en 30/800, « pot(s) » dessous), bornes 1 à 12, **sans clavier**. Indice possible en `--info-texte` : « Pack de 2 détecté (2 × 200 g) » ou « Sans doute le pack du pot unitaire … — vérifie ».
  - **Bouton fixe en bas** : « Enregistrer et ajouter {N} », avec un sous-libellé de 11.5 px (« rattaché à « … » » / « nouveau produit » / « il manque le nom »). Il est désactivé (`--desactive-*`) tant que le nom est vide (nouveau produit) ou qu'aucun produit n'est choisi (produit existant).
- **S10, après l'enregistrement** : toast vert en haut, « ✓ Ajouté — tu peux scanner le suivant ». Carte « Nouveau produit enregistré » + lien vers la fiche. Puis « Scanner le pot suivant ».

### 3. Stock — `designs/Stock.dc.html` (K1–K3, K-D)
- **En-tête** : « Stock » (24/800) et « 47 pots · 24 produits ».
- **Recherche** : champ de 48 px, « Chercher un pot, une marque… ».
- **Filtres** : pilules de 36 px « Tous » (actif : fond `--texte`, texte blanc), « ☀ Midi 17 », « ☾ Soir 7 » et « À racheter 4 » (texte `--erreur` ; regroupe les ruptures et les stocks bas).
- **Doublons probables** : carte bordée `--succes-bord`.
  - En-tête vert : « 2 doublons probables » + explication courte.
  - Par paire : « « A » et « B » » (14/700), la raison (12 px), puis les boutons « Fusionner » (vert, 44) et « Pas le même » (contour).
  - Pied : « 2 rapprochements refusés · Reproposer » (confirmation avant d'agir).
- **Sections** « ☀ Pots du midi » et « ☾ Pots du soir », avec un sous-titre « N produits · N pots » (« · toujours végétariens » pour le soir). Chaque section est une carte blanche rayon 18 qui contient des lignes de 72 px :
  - vignette 52 (pictogramme de pot si pas de photo) ;
  - nom 14.5/600, puis « marque · badge » ;
  - compteur compact − N + de 44 px.
  - **Toucher la ligne (hors compteur) ouvre la Fiche produit.**
- **Rupture (0)** : badge « Rupture » (`--erreur-doux` / `--erreur`), vignette à 50 % d'opacité, fond `#fffaf8`, chiffre en rouge, bouton − grisé.
- **Stock bas (1)** : badge « Plus qu'un » (`--alerte-*`).
- **K2, fusion** : feuille du bas avec les deux produits (code, ×N, stock de chacun) et un encadré vert du résultat : « Résultat : **un seul produit**, 2 codes-barres, **5 pots** en stock. Le nom gardé : … ». Boutons « Annuler » / « Fusionner ».
- **K3, stock vide** : « Aucun pot pour l'instant », « Scanne les pots en les rangeant : chacun s'ajoute tout seul au stock. », bouton principal « Scanner mes pots ».
- **Ordinateur** :
  - les doublons sur une ligne en grille `300px 1fr 1fr` ;
  - en dessous, les sections Midi et Soir côte à côte (grille 2 colonnes) ;
  - chaque ligne se termine par un chevron ›.
- Le créneau, la catégorie et la suppression ne sont plus dans la liste, mais dans la Fiche produit.

### 4. Fiche produit — `designs/Fiche produit.dc.html` (F1–F8, F-D)
**Modèle d'enregistrement : brouillon + Enregistrer / Annuler.**
- Tout champ modifié affiche « ● modifié » (11.5/800 accent) à droite de son libellé, et un bord accent de 2px. Pour le stock, le libellé indique aussi la valeur d'avant : « ● modifié · avant : 2 ».
- Dès la première modification, une barre fixe monte du bas : fond blanc, ombre vers le haut. Elle contient « N modifications non enregistrées » (ou « Le nom est obligatoire »), puis « Annuler » et « Enregistrer » (52 px).
- Quitter avec des changements ouvre une confirmation (F8) : « Enregistrer avant de partir ? », boutons « Quitter sans enregistrer » / « Enregistrer ». Prévoir aussi `beforeunload`.
- **Exception** : retirer ou remplacer un code, fusionner et supprimer ne passent pas par le brouillon. Chacun a sa propre confirmation et s'applique immédiatement.

**Contenu de haut en bas** (gap 12, cartes blanches rayon 18, padding 14) :
1. **En-tête** :
   - Vignette de 104×104, rayon 20. Un « + » blanc ouvre la photo en grand ; sans photo, pictogramme de pot sur `--sable`.
   - Champ « Nom » (16/700, hauteur min. 48) et champ « Marque » (44).
   - Erreur si le nom est vide : bord `--erreur` + « Open Food Facts n'a pas de nom : recopie celui de l'étiquette. »
2. **Classement** : segmenté Midi/Soir + sélecteur de catégorie. Si Soir : catégorie verrouillée, avec « Les pots du soir sont toujours végétariens : la catégorie suit le créneau. »
3. **En stock** : − [N pots] +. Les boutons font 56×56 ; le nombre au centre (28/800) est un champ numérique que l'on peut toucher pour taper une valeur. Dessous : « 1 pot = 200 g. » (ou « Contenance inconnue. ») suivi de « Touche le nombre pour le taper (après un inventaire). »
4. **Codes-barres** : sous-titre à droite « 2 codes · 1 produit ». Par code :
   - type « Pot unitaire » / « Pack de N » (14/700) ;
   - code en 17 px police code, groupé `3 288130 510607` (1-6-6) ;
   - compteur ×N compact (1 à 12) ;
   - actions texte de 44 px : « Modifier », « Rescanner » et « Retirer » (rouge, aligné à droite).
   - En pied : « + Ajouter un code-barres (ex. celui du pack) ».
5. **Même produit ailleurs ?** :
   - doublon probable : bloc vert avec vignette, nom, « marque · N en stock · raison », boutons « Fusionner » / « Pas le même » ;
   - sinon : « Aucun doublon repéré. » en `--texte-3`.
6. **Dans le menu de la semaine** : pilules « Jeudi midi », « Samedi soir » (36 px, `--sable-2`). Bloc masqué si le pot n'apparaît pas dans le menu.
7. **Zone de danger** : carte bordée `--erreur-bord`, bouton contour rouge « Supprimer le produit », puis « Supprime aussi ses codes-barres. »

**Feuilles et confirmations** :
- **F4, ajouter un code** :
  - Caméra intégrée sur 120 px + champ code.
  - Erreur « code déjà utilisé » : « Ce code appartient déjà à « X ». Tu veux le déplacer ici, ou fusionner les deux produits ? »
  - Boutons « Déplacer le code ici » (accent), « Fusionner les deux produits » (vert) et « Annuler ».
- **F5, code invalide** (chiffre de contrôle EAN-13 / EAN-8) : « Ce code ne semble pas valide : le dernier chiffre ne correspond pas. Compare avec l'étiquette. » Le bouton « Enregistrer le code » reste désactivé.
- **F6, retirer le dernier code** : « Sans code-barres, « X » ne pourra plus être scanné. Son stock et sa place dans le menu restent. » Boutons « Garder » / « Retirer le code » (rouge).
- **F7, supprimer** : « Ses 2 codes-barres et ses 5 pots en stock seront effacés. La case Jeudi midi du menu sera vidée. C'est définitif. »
- **Ordinateur** :
  - grille `420px 1fr` : photo de 240 px, nom/marque et classement à gauche ; stock, menu et codes à droite ;
  - chaque code tient sur une ligne en grille `160px 1fr 140px auto` ;
  - la barre d'enregistrement est **en haut**, sous la nav (60 px, fond `--texte`), avec « ‹ Stock », « N modifications non enregistrées », Annuler et Enregistrer.

### 5. Note des pots — `designs/Avis.dc.html` (A1–A6)
**Principe : une note par produit** (et non par repas servi), modifiable à tout moment. Données : `rating: 'adore'|'bof'|'pas_aime'|null` et `inMenus: boolean` (défaut `true`).

Chaque niveau a un libellé, un symbole et une couleur :
- ♥ **Adoré** : `--succes-doux` / `--succes-texte` ;
- ~ **Bof** : `--alerte-doux` / `--alerte-texte` ;
- ✕ **Pas aimé** : `--erreur-doux` / `--erreur`.

- **Menu (A1, A3)** : chaque case pleine reçoit à droite une pastille de 44 px, pilule, 12.5/800.
  - Pot noté : la pastille affiche « ♥ Adoré », « ~ Bof » ou « ✕ Pas aimé ».
  - Pot sans note : « Noter », avec un contour `1.5px dashed #d4c3b4`.
  - Un même pot présent deux fois dans la semaine affiche la même note dans ses deux cases.
  - Toucher la pastille ouvre la feuille de notation (A2) ; toucher le reste de la case ouvre toujours « Remplacer ».
  - Noter enregistre **immédiatement** et affiche le toast « Noté **Bof** : {nom}… · Annuler ».
- **Carte « Il a aimé ? »** (A1) : en haut du menu, après 13 h (midi) ou 19 h 30 (soir), **uniquement si le pot servi n'a jamais été noté**.
  - Fond blanc, anneau `2px --accent`.
  - Surtitre « Nouveau pot · il a aimé ? », vignette de 52, nom + marque.
  - Trois boutons de 56 px en grille 3 colonnes.
  - La carte disparaît une fois le pot noté.
- **Feuille « Il a aimé ? »** (A2) :
  - Surtitre « Note du pot ».
  - Trois boutons pleine largeur de 60 px (rayon 16), chacun avec un rond blanc de 32 px pour le symbole, le libellé en 16/800 et une précision à droite (« il en redemandait », « mangé sans enthousiasme », « refusé, recraché »).
  - Note actuelle : `inset 0 0 0 2px ink`.
  - Pied : « Note actuelle : Bof — elle vaut pour ce pot partout » + lien « Effacer la note ».
- **Fiche produit (A4)** : nouvelle carte « Il a aimé ? » sous Classement.
  - Grille de 3 boutons de 56 px : non choisis en `--sable`, choisi en couleur pleine + anneau.
  - Elle suit le **modèle brouillon** (« ● modifié », « Avant : Bof »).
  - Passer en « Pas aimé » fait apparaître un bandeau `--erreur-doux` : « **Il n'aime pas ce pot.** Le retirer des prochains menus ? Il reste en stock… », boutons « Ne plus le proposer » (plein `--erreur`) / « Le garder ».
  - Interrupteur « Proposer dans les menus » (52×32, accent quand activé) : « Désactivé : jamais tiré au sort, mais toujours disponible en remplacement. »
- **Stock et Remplacer (A5)** : petite pastille de note (11.5/800) à côté de la marque ou de la catégorie. Pour un pot retiré, pastille « retiré des menus » (`--cat-autre`).
- **Génération et classement des remplaçants** :
  - `adore` est légèrement favorisé, `pas_aime` passe derrière ;
  - `inMenus=false` n'est jamais tiré au sort, mais reste listé dans Remplacer ;
  - un pot n'est jamais retiré automatiquement.

## Composants — `designs/Composants.dc.html`
- **Bouton** :
  - principal : `--accent`, blanc, rayon 16, 52 px (56 px pour les actions au pouce), 15–16/700–800 ;
  - secondaire : blanc, `1.5px --bord` ;
  - confirmer : `--succes` ;
  - petit : 44 px, rayon 12 ;
  - lien : texte `--accent-texte` ;
  - danger : contour `--erreur` ou plein `--erreur` ;
  - désactivé : `--desactive-*` ;
  - chargement : opacité .75 + spinner de 16 px, libellé au participe (« Génération… »), clic bloqué.
- **Badge de catégorie** : pilule, `padding 1px 8px`, 11.5/700, fond `-bg` + texte `ink` + pastille de 6 px en `ink`. Toujours afficher le **libellé** : on n'affiche jamais les codes internes (`boeuf`, `vege`).
  - Badges d'état : « ☾ Soir », « ! pot du midi », « Rupture », « Plus qu'un », « ★ Suggestion ».
  - Remarques : étiquettes rayon 6 avec contour.
- **Compteur** :
  - XL : 56/56/56, chiffre 30/800 + unité ;
  - compact : bloc de 44 px au contour `--bord`, boutons de 36–40 px. À 0, le − est grisé `#cdbfb3` et le chiffre est en `--erreur`.
- **Bandeau** : info, alerte, succès, rapprochement ou erreur (couleurs dans les tokens). Rayon 14, pastille d'icône de 20 px.
- **Case de repas** : normale, repli du soir, sélectionnée, vide (voir Menu).
- **Ligne produit** (Stock) et **ligne de remplaçant** (feuille).
- **Champ code-barres** :
  - au repos : contour `--bord` ;
  - focus : `2px --accent` + `--focus` ;
  - erreur : `2px --erreur` + message 12.5/600.
  - `inputmode="numeric"`, espaces ajoutés à l'affichage uniquement.
- **Feuille du bas** : voile, rayon 26 en haut, poignée de 40×5, titre 17–19/800, fermer rond de 40–44. Squelettes de chargement : barres `#efe6dc` / `#f4ede5`.
- **Toasts** : affichés **en haut** sur mobile, 48 px, rayon 14, 3 s. Variantes : succès (vert), neutre avec action « Annuler » (fond `--texte`), erreur avec « Réessayer » (`--erreur`).
- **État vide** : illustration, titre court, une phrase, une seule action.

## Interactions & Behavior
- **Feuille du bas** : monte en 240 ms, `cubic-bezier(.2,.8,.2,1)`. Le voile apparaît en fondu (180 ms). On ferme en balayant vers le bas, en touchant le voile ou avec ✕ (Échap au clavier). Sur ordinateur, la feuille devient un panneau latéral.
- **Toast** : glisse depuis le haut (200 ms) puis disparaît après 3 s.
- **Scan** : dès qu'un code est lu, la caméra se fige et vibre (`navigator.vibrate(30)` si disponible). Elle ne reprend qu'avec « Scanner le pot suivant », pour éviter les comptages en double.
- **Chargements** : génération du menu (≈ 0,2 s) via le spinner du bouton ; Open Food Facts (≈ 1 s) via la ligne « Recherche sur Open Food Facts… ». Tous les boutons concernés sont désactivés pendant l'action.
- **Open Food Facts indisponible** : traiter comme « Inconnu d'Open Food Facts » ; la saisie manuelle fonctionne toujours.
- **Validation d'un code** : 8 ou 13 chiffres et chiffre de contrôle EAN correct. Unicité vérifiée côté serveur (sinon erreur « déjà utilisé »).
- **Pots du soir** : passer en Soir force la catégorie Végétarien et la verrouille.
- **Hover (ordinateur)** :
  - bouton principal : `#b04a32`, l'équivalent de l'ancien `#d4765e` en plus contrasté ;
  - lignes cliquables : fond `#fdf8f4` ;
  - liens : `#8f3722`.
- **Focus visible** : `--focus` partout.
- **Accessibilité** : cibles de 44 px minimum, actions principales de 56 px au pouce. La couleur est toujours doublée d'un libellé. La vignette et la case sont deux boutons distincts, avec `aria-label` « Agrandir la photo de … » et « Remplacer le midi de jeudi ».

## State Management
- **Menu** : `menu: { status: 'none'|'draft'|'validated', days[7]: { midi, soir: Slot } }`, avec `Slot = { productId|null, fallback: boolean }`. S'y ajoutent `banners[]` (error / variety / fallback), `sheet: { day, slot, loading, alternatives[] }` et `lightbox: productId|null`.
- **Scanner** : `camera: 'idle'|'live'|'paused'|'denied'`, `result: null | { kind: 'known', product, added, stock } | { kind: 'new', code, off: 'loading'|'found'|'noname'|'notfound', match?, choice: 'existing'|'new', form, count }`.
- **Stock** : `query`, `filter: 'all'|'midi'|'soir'|'restock'`, `duplicates[]`, `refusedCount`.
- **Fiche** : `original` et `draft` (diff → `dirtyFields`), `sheet: 'addCode'|'editCode'|'removeCode'|'delete'|'leave'|null`, `codeError: 'invalid'|'taken'|null` (+ `takenBy`).

## Design Tokens
Voir **`tokens.css`** (variables CSS prêtes à importer) et **`tokens.json`**.
- Police : **Figtree** 400 à 800 pour l'interface, **JetBrains Mono** 500/600 pour les codes-barres.
- Rayons : 6 / 12 / 16 / 20 / 26 / pilule.
- Espacements : 4 / 8 / 12 / 16 / 24 / 32.

## Assets
- **Photos des pots** : celles d'Open Food Facts (`image_front_small_url` pour les vignettes, `image_front_url` pour l'affichage en grand), affichées en `object-fit: cover` sur fond `--sable`.
- **Pictogramme « pot sans photo »** : un rectangle arrondi de 20×24 au contour `#b9aa9d`, plus épais en haut (le couvercle). À faire en CSS ou en SVG simple.
- **Illustrations des états vides** (menu vide, placard vide) : à fournir. Ce sont des emplacements rayés dans les maquettes.
- **Icônes** : dessins simples en contour de 2.5 px (menu, viseur de scan, stock). Les symboles texte ☀ ☾ ↻ ✓ ✕ ★ ‹ › sont acceptés. **Pas d'émoji dans l'interface**, contrairement à la version actuelle.

## Files
- `designs/Menu.dc.html` — M1 à M6 + M-D
- `designs/Scanner.dc.html` — S1 à S10
- `designs/Stock.dc.html` — K1 à K3 + K-D
- `designs/Fiche produit.dc.html` — F1 à F8 + F-D
- `designs/Avis.dc.html` — A1 à A6 (note des pots)
- `designs/Composants.dc.html` — tokens, composants, tableau des libellés
- `designs/support.js` — runtime nécessaire pour ouvrir les fichiers `.dc.html` (ne pas intégrer au projet)
- `tokens.css`, `tokens.json`
- `PROMPT.md` — prompt prêt à coller dans Claude Code
- `screenshots/` — une capture par planche
