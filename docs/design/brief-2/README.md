# Brief n° 2 · Profils enfants, mire de sélection et réglages

Livraison du 13 décembre 2026. Données : le jeu commun du brief (aujourd'hui mercredi 16 décembre 2026, 12 h 40 ; Lou, 9 mois ; Sacha, 2 ans ; Noé pour la création). La livraison du brief n° 3 utilise les mêmes données et le même en-tête (22a), et les deux concordent.

## Contenu

| Dossier | Contenu |
| --- | --- |
| `screens/` | 54 PNG : `<id>-<slug>-<1280\|390\|360>.png`. Mobile en @2x (390 × 844 et 360 × 740 de viewport), ordinateur en @1x (1280 × 800). Les écrans longs (21b, 23, 24b, 24c, 25) sont capturés en page entière. |
| `avatars/` | 10 avatars SVG, carrés 120 × 120, fond inclus. |
| `maquettes-html/` | Les maquettes HTML qui ont servi aux captures. `index.html` est une galerie (choix du brief et de la largeur) ; `render.html?id=20a` affiche un écran. Ce n'est pas un prototype interactif. |

Écrans livrés : 20a, 20b, 20c, **20d** (ajouté : trois enfants à 360 px, pour vérifier qu'on n'a pas à défiler), 21a (vide, remplie, **erreurs**), 21b, 21c, 21d, 22a (deux enfants, **un seul enfant**), 22b, 23a (390 et 360), 23b (1280), 24a, 24b, 24c, 25.

Convention reprise du handoff : la **photo** de Lou est un emplacement rayé marqué « photo ».

---

## Décisions par écran

### 20 · Mire de sélection
- **Titre « Qui mange ? »**, avec le sous-titre « Choisis l'enfant pour voir son menu. » — **Proposition, à arbitrer** (autre option : « Pour qui ? »). En anglais : « Who's eating? ».
- **Vignettes en carré arrondi** de 120 px sur mobile (rayon 28) et 160 px sur ordinateur (rayon 36), prénom en dessous (17/800). Une photo occupe toute la vignette, un avatar aussi (avec son fond). — **Proposition, à arbitrer**.
- **« Ajouter un enfant »** est une vignette en pointillés (`--case-vide-bord`) avec un « + » accent, placée en dernier.
- **« Gérer les profils »** est un bouton lien (crayon + libellé, 44 px) en bas de l'écran, dans la zone du pouce. — **Proposition, à arbitrer**.
- **20b, sur un autre appareil** : la vignette de Lou montre son avatar renard. Dessous, une note neutre (`--sable-2`, icône téléphone, pas de couleur d'alerte) : « Ici, Lou apparaît avec son avatar. Sa photo et sa date de naissance restent sur le téléphone où tu les as ajoutées. »
- **20c, mode gestion** : chaque vignette porte une pastille crayon de 44 px en bas à droite. Titre « Gérer les profils », aide « Touche un profil pour le modifier. ». Un bouton principal « Terminé » ramène à la mire. J'ai gardé les vignettes nettes plutôt qu'un voile sombre façon Netflix : avec le voile, l'avatar devenait illisible.
- **Mobile** : deux colonnes, 120 px, écarts de 20 × 28 px. Avec trois enfants plus « Ajouter », on a une grille 2 × 2 qui tient à 360 × 740 sans défiler (20d).
- Toucher une vignette ouvre le Menu de l'enfant (22a). « Ajouter un enfant » ouvre 21a. Toucher une vignette en mode gestion ouvre 21b.

### 21 · Créer ou modifier un profil
- Page de détail **sans barre d'onglets**, avec un retour « ‹ Annuler » (création) ou « ‹ Réglages » (modification).
- Ordre : avatar ou photo (120 px, pastille crayon ou appareil photo), **Prénom**, **Date de naissance**, puis une note sur le planning créé.
- **Date de naissance** : champ `type="date"` qui ouvre le **sélecteur natif** du téléphone. L'affichage suit la locale (jj/mm/aaaa en français). L'âge calculé s'affiche dessous dans une pastille verte : « 3 mois aujourd'hui ».
- Date marquée **« facultatif »** à la création : sans elle, l'app fonctionne sans filtre d'âge (bandeau du brief n° 3). — **Proposition, à arbitrer**.
- **Vie privée** : une seule ligne sous le champ date, avec un cadenas : « Reste sur ce téléphone, jamais envoyée. Elle sert à proposer des pots adaptés à son âge. ». En modification (21b), on ajoute une pastille « photo sur ce téléphone » sous la photo et un encadré neutre (voir les textes). — **Proposition, à arbitrer**.
- Une création crée aussi le planning **« Tous les repas »**, défini par défaut (14/14). — **Proposition, à arbitrer**.
- Bouton « Créer le profil de Noé » collé en bas (56 px, zone sûre). Il est désactivé tant que le prénom est vide, avec le sous-libellé « il manque le prénom » (même mécanique que « Enregistrer et ajouter » au scan).
- **21b, modification de Lou** : on suit le modèle brouillon de la fiche produit (la barre « Enregistrer / Annuler » n'apparaît qu'après une modification ; elle n'est pas montrée ici). On y trouve un lien vers les plannings de Lou et une zone de danger « Supprimer le profil de Lou ».
- **21c, choix de l'avatar** : feuille du bas (panneau latéral sur ordinateur). En haut, le bouton secondaire « Prendre ou choisir une photo » et la note « La photo reste sur ce téléphone. Ailleurs, on verra l'avatar choisi ci-dessous. ». Dessous, la grille 4 colonnes des 10 avatars, l'avatar choisi est entouré d'un anneau accent avec une coche. Bouton « Choisir le lapin ».
  - Avec une photo, il faut **quand même un avatar** : c'est lui qui s'affiche sur les autres appareils. — **Proposition, à arbitrer**.
- **21d, suppression** : on liste ce qui est effacé, sur tous les appareils : menus, notes, plannings et autorisations d'âge. Un bandeau succès rassure sur le stock.
  - Je propose que les pots déjà décomptés pour ses repas **à venir** reviennent dans le stock (même logique que « Pas servi »). — **Proposition, à arbitrer**.
  - Boutons « Garder » / « Supprimer Lou » (plein `--erreur`).
- **Erreurs** (21a-erreurs) : bord `--erreur` de 2 px et message 12.5/600 sous le champ.

### 22 · Enfant courant dans l'en-tête
- **Mobile** : nouvelle rangée au-dessus du titre de semaine. On y trouve une pilule blanche de 44 px : avatar rond de 32 px, prénom en 15/800, âge en `--texte-3`, chevron ▾. — **Proposition, à arbitrer**.
- **Ordinateur** : la même pilule (bordée) dans la barre du haut, à gauche du bouton « Scanner ».
- **22b, sélecteur ouvert** : sur mobile, une feuille « Pour qui ? » avec une ligne par enfant (avatar 44, prénom, « âge · planning », coche sur l'enfant courant), puis « Gérer les profils » et « Réglages ». Sur ordinateur, un menu déroulant sous la pilule.
- **Un seul enfant** (22a-un-seul-enfant) : avatar et prénom sans fond, sans âge et sans chevron. Une roue « Réglages » de 44 px s'affiche à droite. Toucher le prénom ouvre directement le profil. — **Proposition, à arbitrer**.
- Sur l'autre appareil, l'âge disparaît de la pilule (date inconnue).

### 23 · Réglages
- **Accès** : depuis le sélecteur de l'en-tête (22b), ou depuis la roue quand il n'y a qu'un enfant. Les Réglages sont une page de détail avec retour « ‹ Menu ». La barre d'onglets garde Menu · Scanner · Stock. — **Proposition, à arbitrer**.
- Sections, en titres de section 13/800 en capitales :
  1. **Enfants** : Lou, Sacha (« 9 mois · planning « Semaine nounou » »), « + Ajouter un enfant ».
  2. **Plannings de Lou** (l'enfant courant) : un mini-aperçu 7 × 2 par planning, le badge « Par défaut », « 9 repas à la maison sur 14 », « + Nouveau planning ». Une aide explique comment voir ceux de Sacha.
  3. **Langue** : trois choix radio, « Langue du navigateur (Français) », « Français », « English ». L'aide indique « Choix mémorisé sur cet appareil. ».
  4. **Base partagée** : l'interrupteur, **désactivé** par défaut, avec une phrase d'explication et « En savoir plus ↗ ».
  5. **À propos** : Version, Documentation ↗, Code source ↗.
- Aucune mention de compte, de mot de passe ni d'abonnement.
- **Ordinateur (23b)** : un sommaire collant à gauche (220 px, l'entrée active sur `--accent-doux`) et une colonne de 680 px.

### 24 · Plannings
- **24a** : une carte par planning (mini-grille, nom, badge « Par défaut », compte de repas à la maison) et le bouton secondaire « Nouveau planning ».
- **24b, édition** : champ Nom, carte « Repas à la maison » (compteur « 9 sur 14 »), interrupteur « Utiliser par défaut », barre « Annuler / Enregistrer ».
- **Grille** : **jours en lignes, Midi / Soir en colonnes**, comme le menu. Cela tient à 360 px avec des cases de 48 px de haut et d'environ 135 px de large, et laisse de la place à l'anglais.
  - Case à la maison : `--succes-doux` avec « À la maison ».
  - Case hors de la maison : `--sable-2` en pointillés avec « Pas à la maison ».
  - Toucher une case la bascule.
- **Raccourcis** — **Proposition, à arbitrer** :
  - des puces « Tout à la maison », « Midis lun. – ven. dehors » et « Tous les soirs » ;
  - toucher l'en-tête « Midi » ou « Soir » bascule la colonne ;
  - toucher un jour bascule sa ligne.
- Le planning par défaut ne peut pas être supprimé (l'aide le dit).
- **24c, création** : nom vide (placeholder « Ex. Semaine crèche »), **grille cochée à 14/14** au départ, interrupteur « par défaut » désactivé, bouton « Créer le planning » désactivé (« il manque le nom »). — **Proposition, à arbitrer** (autre option : grille vide).

### 25 · Série d'avatars
- 10 avatars : **renard, ours** (imposés), lapin, chat, hibou, grenouille, baleine, pingouin, fraise, panda. — **Proposition, à arbitrer** (au-delà du renard et de l'ours).
- Formes pleines et simples, yeux ronds, aucun visage humain. Chaque avatar a un fond clair et un dessin foncé tirés des couples de tokens : accent, catégories (bœuf, poisson, volaille, porc, canard, autre), soir et info. Ils restent lisibles à 32 px (gros volumes, yeux de 5 à 7 unités sur 120).
- Usage : rond de 32 px dans l'en-tête, rond de 44 à 48 px dans les listes, carré arrondi de 120 à 160 px dans la mire et le profil.
- Noé a pris le **lapin** dans les maquettes.

---

## Textes proposés

| Où | Texte |
| --- | --- |
| Mire · titre / aide | Qui mange ? · Choisis l'enfant pour voir son menu. |
| Mire · actions | Ajouter un enfant · Gérer les profils |
| Mire · gestion | Gérer les profils · Touche un profil pour le modifier. · Terminé |
| Mire · autre appareil | Ici, Lou apparaît avec son avatar. Sa photo et sa date de naissance restent sur le téléphone où tu les as ajoutées. |
| Profil · titres | Nouvel enfant · Profil de Lou |
| Profil · champs | Prénom (Ex. Noé) · Date de naissance · facultatif (jj/mm/aaaa) |
| Profil · âge calculé | 3 mois aujourd'hui · 9 mois aujourd'hui · 2 ans aujourd'hui |
| Profil · date privée | Reste sur ce téléphone, jamais envoyée. Elle sert à proposer des pots adaptés à son âge. |
| Profil · encadré (modification) | **La photo et la date de naissance restent sur ce téléphone.** Elles ne sont jamais envoyées. Sur tes autres appareils, Lou apparaît avec son avatar. |
| Profil · pastille | photo sur ce téléphone |
| Profil · planning créé | Son planning « Tous les repas » est créé avec le profil. Tu pourras en ajouter dans les réglages. |
| Erreur · prénom vide | Indique un prénom (ou un surnom). |
| Erreur · date future | Cette date est dans le futur. Vérifie l'année ? |
| Bouton désactivé | Créer le profil · il manque le prénom |
| Avatar · feuille | Avatar ou photo · Prendre ou choisir une photo · La photo reste sur ce téléphone. Ailleurs, on verra l'avatar choisi ci-dessous. · Ou un avatar · Choisir le lapin |
| Suppression · titre | Supprimer le profil de Lou ? |
| Suppression · corps | Sur tous les appareils, on efface : ses menus, passés et à venir · ses notes « Adoré », « Bof », « Pas aimé » · ses plannings et ses autorisations d'âge |
| Suppression · rassurance | **Le stock ne bouge pas.** Les pots de ses repas à venir déjà décomptés reviennent dans le placard. |
| Suppression · boutons | Garder · Supprimer Lou |
| Zone de danger | Supprimer le profil de Lou · Supprime ses menus, ses notes et ses plannings. Le stock reste. |
| Sélecteur | Pour qui ? · Gérer les profils · Réglages |
| Réglages · sections | Enfants · Plannings de Lou · Langue · Base partagée · À propos |
| Réglages · plannings | Chaque enfant a ses plannings. Pour Sacha, change d'enfant en haut du menu. Le planning de la semaine se choisit dans le menu. |
| Réglages · langue | Langue du navigateur (Français) · Français · English · Choix mémorisé sur cet appareil. |
| Réglages · base partagée | Utiliser la base partagée · Quand tu corriges un pot (nom, créneau, âge…), ta correction aide les autres familles, et tu profites des leurs. Rien sur tes enfants n'est partagé. · En savoir plus |
| Réglages · à propos | Version · Documentation · Code source · Open source, auto-hébergé |
| Plannings · intro | Un planning dit quels repas Lou prend à la maison. Le menu ne prévoit un pot que pour ceux-là. Choisis le planning de chaque semaine dans le menu. |
| Plannings · ligne | 9 repas à la maison sur 14 · Par défaut · Nouveau planning |
| Planning · édition | Modifier le planning · Nouveau planning · Nom du planning (Ex. Semaine crèche) · Repas à la maison · 9 sur 14 |
| Planning · cases | À la maison · Pas à la maison |
| Planning · raccourcis | Tout à la maison · Midis lun. – ven. dehors · Tous les soirs · Touche « Midi » ou « Soir » pour basculer toute la colonne, ou un jour pour basculer sa ligne. |
| Planning · par défaut | Utiliser par défaut · Chaque nouvelle semaine de Lou suit ce planning. · Le planning par défaut ne peut pas être supprimé. |
| Planning · bouton désactivé | Créer le planning · il manque le nom |

**Anglais** : les mises en page tiennent avec un texte 30 % plus long. Les boutons passent à la ligne au lieu de déborder, les cases de la grille acceptent deux lignes (« Not at home »), et les vignettes de la mire coupent les prénoms longs (`overflow-wrap`). Les mots de la langue restent dans leur propre langue (« English »).

---

## Écarts au design system

1. **`tokens-profils.css`** (fourni) ajoute des **tailles**, aucune couleur :
   - `--sb-h` 44 et `--safe-b` 34 : zones sûres ;
   - `--tile` 120 / 160 et `--r-tile` 28 / 36 : vignettes de la mire ;
   - `--r-avatar` 24 % : avatars carrés ;
   - `--avatar-entete` 32 ;
   - `--pg-day` 58 : colonne des jours de la grille de planning.
2. **Avatars SVG** : les couleurs y sont écrites en hexadécimal, car un SVG autonome ne lit pas les variables CSS. Ce sont exactement les valeurs des tokens (`--accent`, `--cat-*-bg` et `--cat-*`, `--soir`, `--info-doux`, `--texte`…), et la correspondance est commentée dans `maquettes-html/avatars.js`.
3. **Accent** : `tokens.json` contient encore `#c4553b` et `#b2492f`. J'ai utilisé les valeurs ajustées de `tokens.css` (`#c1523a` et `#b0482e`, conformes AA). À aligner dans `tokens.json`.
4. **Un seul aplat accent par écran, ordinateur** : sur les pages qui ont déjà un bouton principal (formulaires, plannings, réglages), le bouton « Scanner » de la barre du haut passe en secondaire.
5. **Nouveaux usages de composants existants** :
   - pastille « Par défaut » en `--accent-doux` / `--accent-texte` ;
   - cases de la grille de planning en `--succes-doux` + `--succes-bord` et `--sable-2` + `--case-vide-bord` ;
   - la pastille de note du menu reste inchangée.
6. **En-tête du Menu mobile** : une rangée de 52 px s'ajoute au-dessus des flèches de semaine. L'aide « Touche un pot pour le changer » disparaît : la place sert à la pastille de planning du brief n° 3.
7. **Barre d'état** : elle affiche 12:40, l'heure du jeu de données.

## Tokens utilisés

- **Surfaces** : `--fond`, `--carte`, `--sable`, `--sable-2`, `--bord`, `--bord-doux`, `--voile`, `--tabbar-bord`, `--case-vide-bord`, `--poignee`.
- **Texte** : `--texte`, `--texte-2`, `--texte-3`, `--placeholder`, `--blanc`.
- **Accent** : `--accent`, `--accent-texte`, `--accent-doux`, `--accent-tres-doux`, `--focus`.
- **Retours** : `--succes`, `--succes-doux`, `--succes-texte`, `--succes-bord`, `--erreur`, `--erreur-doux`, `--erreur-bord`, `--info-doux`, `--info-texte`, `--desactive-bg`, `--desactive-texte`.
- **Rayés** : `--raye-1`, `--raye-2`.
- **Catégories et soir** : `--cat-*` et `--soir-*` (avatars, badges).
- **Typo** : `--font`, `--font-code`, `--t-ecran`, `--t-titre`, `--t-feuille`, `--t-carte`, `--t-nom`, `--t-corps`, `--t-aide`, `--t-meta`, `--t-badge`, `--t-creneau`, `--fs-11` à `--fs-30`.
- **Rayons** : `--r-xs`, `--r-s`, `--r-m`, `--r-l`, `--r-sheet`, `--r-pill`, `--r-bandeau`, `--r-carte`, `--r-vide`.
- **Espacements** : `--e-1` à `--e-6`.
- **Ombres** : `--ombre-1`, `--ombre-2`, `--ombre-sheet`, `--ombre-scan`, `--anneau-aujourdhui`, `--anneau-selection`.
- **Tailles** : `--cible`, `--btn-h`, `--btn-h-xl`, `--tabbar-h`, `--scan-fab`, `--vignette`, `--nav-h`, `--contenu-max`, `--panneau-l`.
- Plus les tokens de `tokens-profils.css` ci-dessus.
