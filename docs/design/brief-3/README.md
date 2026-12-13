# Brief n° 3 · Menu par enfant : repas hors de la maison, pot non servi, âge des pots

Livraison du 13 décembre 2026, faite sur le jeu de données commun (aujourd'hui mercredi 16 décembre 2026, 12 h 40). L'en-tête avec l'enfant courant reprend la proposition 22a du brief n° 2, livré en même temps. Les deux livraisons concordent : mêmes prénoms, mêmes avatars (renard, ours), mêmes plannings et mêmes stocks.

## Contenu

| Dossier | Contenu |
| --- | --- |
| `screens/` | 45 PNG nommés `<id>-<slug>-<1280\|390\|360>.png`. Mobile en @2x (viewports 390 × 844 et 360 × 740), ordinateur en @1x (1280 × 800). 30a, 30b, 34a, 34b et 35a sont capturés en page entière. |
| `maquettes-html/` | Les maquettes HTML des captures. `index.html` est une galerie et `render.html?id=30a` affiche un écran. Ce n'est pas un prototype interactif. |

Écrans livrés : 30a, 30b, 30c, 30d, 31a, 31b, 32a, 32b, 32c, 32d, 33a, 34a, 34b, 34c, 35a.

Sur ordinateur, chaque feuille du bas devient un **panneau latéral de 400 px**, comme le prévoit le design system.

---

## Décisions par écran

### 30 · Menu de la semaine
- **En-tête** :
  - pilule de l'enfant (avatar, prénom, âge, ▾) ;
  - flèches de semaine et titre ;
  - pastille d'état (« ✓ Validé — stock décompté » ou « Brouillon ») ;
  - **pastille du planning de la semaine** : « ⌂ Semaine nounou · 1 ajustement ▾ ».
- **Repas hors de la maison** : la case garde son libellé « MIDI ». À la place de la vignette et du nom, un bloc calme (`--sable-2`, 44 px minimum) affiche une maison barrée, **« Pas à la maison »** et, dessous, la cause : « planning « Semaine nounou » ». Pas de pastille de note. — **Proposition, à arbitrer**.
- **Case ajustée** — **Proposition, à arbitrer** :
  - **réintégrée** (mercredi midi de Lou) : case normale avec une étiquette de remarque au contour accent, « ↺ réintégré » ;
  - **exclue cette semaine** : le bloc « Pas à la maison » passe en pointillés accent avec la ligne « exclu cette semaine ».
  - Le compteur de la pastille de planning (« · 1 ajustement ») résume les deux.
- **Pot autorisé malgré l'âge** (P7, dimanche) : étiquette discrète « dès 12 mois · autorisé ». Elle explique pourquoi un pot « trop grand » est dans le menu.
- **Repas non servi** (lundi soir de Lou) — **Proposition, à arbitrer** :
  - vignette à 50 % d'opacité ;
  - nom en `--texte-2` ;
  - pastille neutre « ⊘ Pas servi » (`--sable`) ;
  - ligne « Autre chose donné · « purée maison » » ;
  - pas de pastille « Noter ».
- **30a, Lou (validé)** : 10 repas à la maison, 4 midis « Pas à la maison », aucune action en bas.
- **30b, Sacha (brouillon)** : 14 repas, pastille « ⌂ Tous les repas », boutons « ↻ Régénérer » et « Valider · retirer 14 pots ».
  - Le menu de Lou étant validé, le bandeau « 10 pots déjà prévus pour Lou » n'apparaît pas.
- **30c, date de naissance inconnue sur cet appareil** — **Proposition, à arbitrer** :
  - bandeau **info** (bleu, discret, pas d'alerte) sous l'en-tête : « **Âge de Lou inconnu sur cet appareil.** Les pots ne sont pas filtrés selon son âge. Ajouter sa date de naissance » ;
  - le lien ouvre le profil (21b du brief n° 2) ;
  - la pilule de l'en-tête montre l'avatar renard, sans âge.
- **30d, semaine entière hors de la maison** : état vide du design system. Titre « Aucun repas à la maison cette semaine », une phrase, l'action principale « Changer le planning » et le lien « Réintégrer un repas ». Pas de bouton « Générer ». — **Proposition, à arbitrer**.
  - Données ajoutées pour l'exemple : semaine du 21 au 27 décembre, « Semaine nounou » avec 9 ajustements (Noël en famille).
- **Ordinateur** : la grille actuelle `130px 1fr 1fr` est conservée. Les cases « Pas à la maison » occupent toute la cellule.

### 31 · Planning de la semaine
- **Où vit le choix** : dans la **pastille de planning de l'en-tête**, à côté de la pastille d'état. La toucher ouvre une feuille. — **Proposition, à arbitrer**.
- **31a** : feuille « Planning de la semaine ».
  - Deux options radio : « Semaine nounou » (par défaut, en cours avec 1 ajustement) et « Vacances » (sélectionnée dans la maquette).
  - Un bandeau info chiffre l'effet.
  - Une ligne « Modifier les plannings › » ouvre les réglages (24a du brief n° 2).
  - Le bouton « Passer à « Vacances » » applique le choix.
  - **Règle proposée** : changer de planning ne touche **qu'aujourd'hui et les jours à venir**, et efface les ajustements de ces jours-là. Les repas passés ne bougent pas. Si le menu est validé, les pots ajoutés sont décomptés et ceux retirés remis en stock. — **Proposition, à arbitrer**.
- **31b, toucher un repas exclu** (jeudi 17 midi) : feuille « Pas à la maison » qui donne la cause (« D'après le planning « Semaine nounou »… »), avec un bandeau info sur le stock et le bouton principal « ↺ Réintégrer ce repas ».
  - Le choix du pot est automatique (même tirage que la génération), et on peut le remplacer ensuite.
- **Toucher un repas à la maison** : l'action **« Pas à la maison »** apparaît en haut de la feuille du repas (voir 32a), avant la liste « Remplacer par… ». Elle est proposée pour aujourd'hui et les jours à venir.

### 32 · Feuille d'un repas et « Pas servi »
- **32a** : la feuille « Remplacer » devient la **feuille du repas**.
  - En-tête : vignette, surtitre « MERCREDI 16 · MIDI · AUJOURD'HUI », nom du pot.
  - Deux actions de 60 px côte à côte : **« Pas servi »** (repas passés et du jour uniquement) et **« Pas à la maison »** (aujourd'hui et à venir).
  - Puis la liste « Remplacer par… » existante, avec la note « Menu validé ».
  - Pour un jour à venir, seule « Pas à la maison » reste, à pleine largeur.
- **32b** : feuille « Pas servi ».
  - Question « Que s'est-il passé ? », deux options radio : « Repas sauté » et « Autre chose donné ».
  - Champ « Note · facultatif » (placeholder « Ex. purée maison, resto avec mamie… »).
  - Bandeau succès : « **Le pot revient dans le stock** (menu validé). ».
  - Bouton collé en bas : « Valider · remettre le pot en stock ». En brouillon, le libellé devient « Valider ».
- **32c** : toast neutre en haut, « Pot remis en stock — Poulet, petits pois et riz · 7 en stock », avec l'action « Annuler ». La case passe aussitôt en « Pas servi ».
- **32d** : la case de lundi soir est sélectionnée, sa feuille est ouverte. Elle rappelle le motif, la note et « Pot remis en stock lundi soir. », propose « Modifier le motif ou la note », et le bouton principal **« Finalement servi »** (« le pot est de nouveau retiré du stock »).
  - Après « Finalement servi », la pastille « Noter » revient.
- Un repas non servi ne déclenche plus la carte « Il a aimé ? » et sort du décompte de l'inventaire (spec).

### 33 · Remplacer avec l'âge
- La liste montre d'abord les pots adaptés à Lou : la suggestion, puis les autres, et « Voir les 5 pots adaptés ».
- En bas, une séparation **« Pas adaptés à Lou · 9 mois »** : « Jamais tirés au sort. Tu peux quand même les choisir ici, ou les autoriser sur leur fiche. ». Dessous, P11 et P5 en atténué, avec une étiquette `--alerte-texte` **« dès 10 mois »** et **« dès 15 mois »**.
- Les pots trop grands restent sélectionnables à la main. — **Proposition, à arbitrer**.
- P7 est le pot actuel (autorisé) : il n'apparaît pas dans la liste.
- **« N dispo » = stock moins les pots réservés par le brouillon de Sacha** (spec multi-profil). C'est écrit sous la liste.
  - Conséquence visible : P9 (1 en stock, prévu samedi pour Sacha) n'est pas proposé à Lou.
  - Chiffres affichés : P10 2, P4 2, P1 3, P11 2, P5 3.

### 34 · Fiche produit avec l'âge
- Nouvelle carte **« Âge recommandé »** sous Classement, avec un sélecteur « Dès 12 mois » et la source (« Lu sur Open Food Facts. Touche pour corriger. »).
- Elle liste ensuite **chaque enfant** — **Proposition, à arbitrer** :
  - Lou, 9 mois : « Trop jeune pour ce pot… », puis la case **« Autoriser dans les menus de Lou »** (cochée sur 34a) ;
  - Sacha, 2 ans : « Adapté à son âge, rien à autoriser. » et une coche verte.
  - La fiche montre ainsi les deux enfants d'un coup, quel que soit l'enfant courant.
- **34b, âge inconnu** : sélecteur en pointillés « Âge inconnu », bandeau alerte (« ce pot est proposé à tous les enfants… ») et bouton secondaire « Renseigner l'âge ».
- **34c, saisie de l'âge** : feuille « À partir de quel âge ? » — **Proposition, à arbitrer**.
  - 8 puces de 52 px (4, 6, 8, 10, 12, 15, 18, 24 mois), puis un compteur « Autre âge » (− 8 mois +) pour une valeur libre, sans clavier.
  - Bandeau d'effet par enfant : « Dès 8 mois : adapté à Lou (9 mois) et à Sacha (2 ans). ».
  - Lien « Je ne sais pas (âge inconnu) » et bouton « Valider · dès 8 mois ».
  - La valeur rejoint le brouillon de la fiche (« ● modifié »).
- **Notes et « Proposer » propres à l'enfant courant** — **Proposition, à arbitrer** :
  - la carte « Il a aimé ? » porte à droite une puce **avatar + « Lou »** ;
  - l'aide dit « Note de Lou. Sacha : pas encore noté. Change d'enfant en haut pour noter pour lui. » ;
  - l'interrupteur devient **« Proposer dans les menus de Lou »**.
- « Dans les menus de la semaine » préfixe chaque pilule par l'enfant (« Lou · dimanche midi »).

### 35 · Scan d'un nouveau pot avec l'âge
- On reprend le formulaire « Nouveau code-barres » du handoff (S6–S9) : aperçu Open Food Facts trouvé, « Un nouveau produit » choisi, Nom, Marque, Créneau Midi, Catégorie Porc / Jambon.
- On ajoute le champ **« Âge recommandé »**, prérempli « Dès 12 mois », avec la puce « lu sur Open Food Facts » et deux lignes d'effet :
  - Lou, 9 mois : trop jeune, pas proposé dans ses menus (autorisable sur la fiche) ;
  - Sacha : adapté.
- La note de détection devient « Devinés d'après Open Food Facts : **midi · Porc / Jambon · dès 12 mois**. Vérifie avant d'enregistrer. ».
- Compteur « 1 pot », bouton « Enregistrer et ajouter 1 · nouveau produit ».
- L'interrupteur « Utiliser la base partagée » a quitté cet écran pour les Réglages (brief n° 2).

---

## Textes proposés

| Où | Texte |
| --- | --- |
| Case hors de la maison | Pas à la maison · planning « Semaine nounou » · exclu cette semaine |
| Case ajustée | ↺ réintégré |
| Pot autorisé | dès 12 mois · autorisé |
| Pastille de planning | Semaine nounou · 1 ajustement · Tous les repas |
| Case non servie | Pas servi · Autre chose donné · « purée maison » · Repas sauté |
| Bandeau date inconnue | **Âge de Lou inconnu sur cet appareil.** Les pots ne sont pas filtrés selon son âge. Ajouter sa date de naissance |
| Semaine vide · titre et corps | Aucun repas à la maison cette semaine · Les 14 repas de Lou sont marqués « Pas à la maison ». Aucun pot n'est prévu, rien n'est retiré du stock. |
| Semaine vide · actions | Changer le planning · Réintégrer un repas |
| Feuille planning | Planning de la semaine · 9 repas à la maison sur 14 · en cours, avec 1 ajustement · Modifier les plannings · Passer à « Vacances » |
| Feuille planning · effet | **Seuls aujourd'hui et les jours à venir changent.** Jeudi et vendredi midi passent à la maison : 2 pots seront choisis et retirés du stock. |
| Réintégrer | Pas à la maison · D'après le planning « Semaine nounou », Lou ne mange pas à la maison ce midi-là. · **Menu validé :** en réintégrant ce repas, un pot adapté à Lou est choisi et retiré du stock. Tu pourras le remplacer. · Réintégrer ce repas |
| Feuille repas · actions | Pas servi (repas sauté, autre chose…) · Pas à la maison (pas de pot ce jour-là) · Remplacer par… |
| Pas servi | Pas servi · Que s'est-il passé ? · Repas sauté (Lou n'a rien mangé à ce repas.) · Autre chose donné (Fait maison, repas dehors, autre pot…) · Note · facultatif |
| Pas servi · stock | **Le pot revient dans le stock** (menu validé). Il ne demandera pas « Il a aimé ? ». · Valider · remettre le pot en stock |
| Toast | Pot remis en stock · Poulet, petits pois et riz · 7 en stock · Annuler |
| Case non servie · feuille | Note : « purée maison » · Pot remis en stock lundi soir. · Modifier le motif ou la note · Finalement servi · le pot est de nouveau retiré du stock |
| Remplacer · âge | Pas adaptés à Lou · 9 mois · Jamais tirés au sort. Tu peux quand même les choisir ici, ou les autoriser sur leur fiche. · dès 10 mois · dès 15 mois |
| Remplacer · pied | « dispo » : en stock, moins les pots prévus pour Sacha cette semaine. · Voir les 5 pots adaptés |
| Fiche · âge | Âge recommandé · Dès 12 mois · Lu sur Open Food Facts. Touche pour corriger. |
| Fiche · enfants | Lou · 9 mois · Trop jeune pour ce pot : pas tiré au sort, sauf si tu l'autorises. · Autoriser dans les menus de Lou · Il pourra être tiré au sort malgré son âge. · Sacha · 2 ans · Adapté à son âge, rien à autoriser. |
| Fiche · âge inconnu | Âge inconnu · **Âge inconnu :** ce pot est proposé à tous les enfants. Recopie l'âge de l'étiquette (« dès 8 mois »…). · Renseigner l'âge |
| Saisie de l'âge | À partir de quel âge ? · Recopie l'âge de l'étiquette : « dès 8 mois », « 8 m+ »… · Autre âge · **Dès 8 mois :** adapté à Lou (9 mois) et à Sacha (2 ans). · Je ne sais pas (âge inconnu) · Valider · dès 8 mois |
| Fiche · enfant courant | Il a aimé ? [Lou] · Note de Lou. Sacha : pas encore noté. Change d'enfant en haut pour noter pour lui. · Proposer dans les menus de Lou · Désactivé : jamais tiré au sort pour Lou, mais toujours disponible en remplacement. |
| Scan · âge | Âge recommandé · lu sur Open Food Facts · **Lou, 9 mois :** trop jeune, il ne sera pas proposé dans ses menus (autorisable sur la fiche). · **Sacha, 2 ans :** adapté. |
| Scan · détection | Devinés d'après Open Food Facts : **midi · Porc / Jambon · dès 12 mois**. Vérifie avant d'enregistrer. |

**Anglais** : la pastille de planning et la pastille d'état passent à la ligne sans casser l'en-tête, comme sur 30a à 360 px. Les actions de la feuille repas acceptent deux lignes, et les étiquettes (« not at home », « from 15 months ») restent sur une ligne grâce à leur petite taille.

---

## Écarts au design system

1. **`tokens-profils.css`** (fichier commun au brief n° 2) ajoute uniquement des tailles : zones sûres `--sb-h` et `--safe-b`, plus les tailles d'avatar.
2. **Nouvelles variantes de composants existants** :
   - **case « Pas à la maison »** : bloc `--sable-2` à la place de la vignette et du nom ;
   - **case ajustée** : étiquette de remarque au contour `--accent-texte`, ou bloc en pointillés `--accent-texte` ;
   - **badge neutre « Pas servi »** (`--sable` / `--texte`) et vignette à 50 % (repris de « Rupture ») ;
   - **étiquette d'âge** au contour `--alerte-texte` ;
   - **feuille du repas** : la feuille « Remplacer » reçoit deux boutons d'action de 60 px (contour `--bord`) au-dessus de la liste.
3. **En-tête du Menu** : l'aide « Touche un pot pour le changer » disparaît au profit de la pastille de planning. La rangée de l'enfant courant s'ajoute au-dessus (brief n° 2).
4. **Un seul aplat accent sur ordinateur** : quand un panneau a un bouton principal, ou qu'on est sur l'écran Scanner, le bouton « Scanner » de la barre du haut passe en secondaire.
5. **Accent** : j'ai suivi les valeurs ajustées de `tokens.css`. `tokens.json` contient encore l'ancien `#c4553b`.
6. **Barre d'état** : elle affiche 12:40, l'heure du jeu de données.

## Tokens utilisés

- **Surfaces** : `--fond`, `--carte`, `--sable`, `--sable-2`, `--bord`, `--bord-doux`, `--voile`, `--tabbar-bord`, `--case-vide-bord`, `--brouillon-bord`, `--remarque-bord`, `--suggestion-bg`, `--poignee`, `--raye-1`, `--raye-2`.
- **Texte** : `--texte`, `--texte-2`, `--texte-3`, `--placeholder`, `--blanc`, `--fleche-inactive`.
- **Accent** : `--accent`, `--accent-texte`, `--accent-doux`, `--accent-tres-doux`.
- **Retours** : `--succes`, `--succes-doux`, `--succes-texte`, `--succes-bord`, `--alerte-doux`, `--alerte-texte`, `--erreur`, `--erreur-doux`, `--erreur-bord`, `--info-doux`, `--info-texte`, `--desactive-bg`, `--desactive-texte`.
- **Catégories et soir** : `--cat-vege*`, `--cat-poisson*`, `--cat-rouge*`, `--cat-volaille*`, `--cat-porc*`, `--soir*`.
- **Scanner** : `--camera-bg`, `--contour-photo`, `--assombri`, `--compteur-inactif`, `--toast-action`, `--pot-contour`.
- **Typo** : `--font`, `--font-code`, `--t-ecran`, `--t-titre`, `--t-feuille`, `--t-carte`, `--t-nom`, `--t-corps`, `--t-aide`, `--t-meta`, `--t-badge`, `--t-creneau`, `--fs-11` à `--fs-30`.
- **Rayons** : `--r-xs`, `--r-s`, `--r-m`, `--r-l`, `--r-sheet`, `--r-pill`, `--r-bandeau`, `--r-carte`, `--r-vide`, `--r-photo`.
- **Ombres** : `--ombre-1`, `--ombre-2`, `--ombre-sheet`, `--ombre-scan`, `--anneau-aujourdhui`, `--anneau-selection`, `--focus`.
- **Tailles** : `--cible`, `--btn-h`, `--btn-h-xl`, `--tabbar-h`, `--scan-fab`, `--vignette`, `--nav-h`, `--contenu-max`, `--panneau-l`.
- **Espacements** : `--e-1` à `--e-6`.
