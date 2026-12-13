# Brief n° 4 · Partager ses corrections depuis l'app, et explorateur de la base partagée

Livraison du 13 décembre 2026, faite sur le jeu de données du brief : le foyer « Lou et Sacha » a 12 produits et 6 corrections, et la base publiée sur le site compte 8 produits. Les maquettes suivent le style des briefs n° 2 et n° 3 (Réglages 23a/23b, fiche produit 34a).

## Contenu

| Dossier | Contenu |
| --- | --- |
| `screens/` | 33 PNG nommés `<id>-<slug>-<largeur>.png`.<br>App : 1280 (@1x), 390 et 360 (@2x).<br>Site : 1280 (@1x) et 390 (@2x).<br>40d, 40g et 41a à 41c sont capturés en page entière. |
| `maquettes-html/` | Les maquettes HTML des captures. `index.html` est une galerie des briefs 2, 3 et 4, et `render.html?id=40d` affiche un écran. Ce n'est pas un prototype interactif. |

Écrans livrés :
- **App** : 40a, 40b, 40c, 40d, 40e, 40f (deux variantes : GitHub et lot trop long), 40g, 40h.
- **Site** : 41a, 41b, 41c.

Sur ordinateur, les feuilles de l'app deviennent un panneau latéral de 400 px, et la barre collée en bas devient une rangée d'actions alignée à droite.

> **Incohérence dans le jeu de données, à arbitrer.** Sur le site, la base corrige déjà « Poulet, petits pois et riz » (nom, pack de 2, 3 confirmations). Or, dans l'app, la même correction (C1) est classée **« Nouvelle »**. D'après le modèle (point 6), elle devrait plutôt être « identique » (non listée) ou « différente de la base ». J'ai gardé les deux jeux tels qu'ils sont écrits. Il suffira de retirer le Poulet de l'un des deux, ou de changer la valeur côté site.

---

## Décisions par écran — app

### 40a · Entrée dans les Réglages
La section « Base partagée » contient quatre lignes, dans cet ordre :
1. l'interrupteur « Utiliser la base partagée » (actif ici) ;
2. **« Partager mes corrections »** : icône partage sur `--accent-doux`, phrase « Envoie au projet ce que tu as corrigé sur tes pots. Tu choisis quoi. » et chevron vers la page de détail. — **Proposition, à arbitrer**
3. l'export existant, appelé ici « Exporter mes corrections » (voir la remarque ci-dessous) ;
4. « Voir la base partagée ↗ » vers l'explorateur (41a). — **Proposition, à arbitrer**

Sous la liste, une aide redit que seules les données des pots sont partagées.

La capture actuelle s'arrête avant la section, je n'ai donc pas vu le libellé réel de l'export. J'ai mis « Exporter mes corrections · Un fichier, pour les garder », pour éviter le mot « JSON » (contrainte du brief). À remplacer par le libellé existant.

Sur ordinateur, on reprend la mise en page de 23b, avec « Base partagée » active dans le sommaire.

### 40b · Comparaison en cours
- Le chiffre en grand, « **7** sur 14 codes comparés », sert de compteur. Dessous, une barre de progression en `--succes` (pas d'aplat accent) et « Environ une minute encore. ».
- Trois étapes, chacune avec son état :
  - « Base partagée récupérée · Version du 12 décembre » (faite) ;
  - « Open Food Facts, code par code » (en cours), avec « Il demande d'y aller doucement : ça prend une minute, c'est normal. » ;
  - « Préparer ta liste » (à venir).
- On peut partir : le bandeau info dit « **Tu peux quitter cette page.** La comparaison continue sur ton serveur, et ta liste t'attendra ici, sur ce téléphone comme sur les autres. ». Le seul bouton est un bouton secondaire, « Revenir aux Réglages ». Pas de bouton « Annuler » : la comparaison n'envoie rien, il n'y a rien à annuler. — **Proposition, à arbitrer**
- Rappel en bas : « **Rien n'est envoyé pendant la comparaison.** ».

### 40c · Base partagée désactivée
- Une carte avec une illustration (emplacement rayé) et le titre « D'abord, récupérer la base partagée ». Le texte reprend celui du brief, avec la précision « un petit fichier de quelques kilo-octets ».
- Deux garanties cochées :
  - « **Rien n'est envoyé** à ce stade : on télécharge, c'est tout. » ;
  - « Le réglage « Utiliser la base partagée » reste désactivé : le fichier sert seulement à comparer. ».
- Le téléchargement est ponctuel et **ne réactive pas le réglage**. — **Proposition, à arbitrer**
- L'interrupteur reste visible sous la carte, désactivé, avec « l'app ne contacte jamais le site qui la publie ».
- Bouton collé en bas : « ↓ Télécharger pour comparer ».

### 40d · Liste des corrections
- Sous-titre : « 6 corrections trouvées sur tes 12 produits. Décoche ce que tu préfères garder pour toi. ». Juste dessous, le rappel de confidentialité (bandeau sable avec un cadenas).
- **Une ligne par produit**, de gauche à droite :
  - une case à cocher, avec une zone de toucher de 44 px ;
  - une vignette ;
  - le nom et la marque ;
  - les puces de résumé ;
  - un chevron, qui ouvre le détail (40e).
  - Toucher la case coche ou décoche. Toucher le reste de la ligne ouvre le détail.
- **Puces** : des mots courts en minuscules. — **Proposition, à arbitrer**
  - champs texte : « nom », « marque » ;
  - créneau : « midi » / « soir » (badge soir) ;
  - catégorie : son nom, dans la couleur de la catégorie (« poisson ») ;
  - âge : « dès 15 mois » ;
  - codes : « pack de 2 », ou « pot + pack de 2 » quand l'app a regroupé deux codes ;
  - contenance : « 200 g ».
- Les trois groupes :
  1. **Nouvelles · 3** : C1 et C2 cochées, C4 décochée par le parent.
  2. **Différente de la base · 1** — **Proposition, à arbitrer** :
     - signalée par une pastille « ! » `--alerte-texte` dans le titre du groupe ;
     - une aide : « La base partagée dit autre chose. Un mainteneur comparera avec l'étiquette et tranchera. » ;
     - sur la ligne, une puce alerte qui donne la valeur de la base : « ≠ la base dit dès 12 mois ».
  3. **Déjà partagées · 1** : C5 sur fond `--sable-2`, atténuée, décochée, avec l'étiquette « partagée le 2 nov. ». L'aide dit « Par ton foyer, depuis n'importe quel appareil. Recoche-les si tu les as changées depuis. ».
- Les corrections identiques à la base sont seulement comptées en bas de liste : « ✓ 1 correction est déjà dans la base partagée, à l'identique. ».
- Barre collée en bas : « Partager 3 corrections ». Le nombre suit les cases cochées. À zéro, le bouton est désactivé (« rien de coché »).

### 40e · Détail d'une correction (C3)
- Feuille du bas sur mobile, panneau sur ordinateur. Surtitre « Globex Kids · différente de la base », titre « Lasagnes bolognaise ».
- Bandeau alerte : « **La base partagée dit autre chose.** Si tu l'envoies, un mainteneur comparera avec l'étiquette et tranchera. ».
- **Une carte par champ**, avec trois lignes empilées : Open Food Facts, Base partagée, puis **Toi** en gras. — **Proposition, à arbitrer**
  - J'ai préféré des lignes empilées à un tableau à 4 colonnes, illisible à 360 px.
  - Un champ identique à la base tient sur une ligne, avec la puce « pareil que la base » (ici, la catégorie Bœuf).
- « Code-barres concerné » : 3000000000137 · 1 pot.
- Case « Inclure dans l'envoi » (cochée).

### 40f · Avant d'ouvrir GitHub
- Feuille « Partager 3 corrections · Dernière étape, sur GitHub ».
- Trois étapes numérotées :
  1. GitHub s'ouvre avec un formulaire déjà rempli ;
  2. tu le relis, puis tu l'envoies ;
  3. un mainteneur relit.
- **Le compte GitHub**, dit sans effrayer — **Proposition, à arbitrer** :
  - un bandeau neutre (sable), pas d'alerte : « **Il te faut un compte GitHub**, gratuit. C'est là que vit le projet : chaque correction y est relue en public. » ;
  - un lien « Créer un compte ».
  - On le dit avant le bouton, sans le présenter comme un obstacle.
- Bouton : « Ouvrir GitHub ↗ ».
- **Variante « lot trop long »** (`40f-envoi-lot-trop-long`) :
  - bandeau succès : « **Le lot est copié.** Il était trop long pour passer dans le lien : colle-le dans le formulaire qui s'ouvre (c'est un texte JSON qui commence par « { »). » C'est le seul endroit où apparaît le mot « JSON » ;
  - l'étape 1 devient « GitHub s'ouvre avec un formulaire vide · Colle le lot dans la grande case… » ;
  - boutons « Recopier » (secondaire) et « Ouvrir le formulaire ↗ ».

### 40g · Retour dans l'app
- Une carte succès sous le titre : « Merci ! 3 corrections partagées » et « Un mainteneur va les relire. Elles arriveront dans la base partagée une fois validées. ». Elle porte le lien « Voir la base partagée ↗ ».
- C1, C2 et C3 passent dans « Déjà partagées · 4 » avec « partagée le 13 déc. ». « Nouvelles » ne garde que C4 (décochée), et le bouton du bas devient « Partager · rien de coché », désactivé.
- **« Je ne l'ai pas envoyé »** : un lien discret qui remet les 3 corrections dans leurs groupes. L'app ne peut pas savoir si l'issue a vraiment été créée. Elle marque donc le lot comme partagé dès l'ouverture de GitHub, et ce lien permet de revenir en arrière. — **Proposition, à arbitrer**

### 40h · Rien à partager
- État vide : titre « Tout ce que tu as corrigé est déjà dans la base partagée. Merci ! », puis « 8 corrections de tes pots y sont déjà, dont 3 que ton foyer a partagées. ».
- Bouton secondaire « Voir la base partagée ↗ ». Aide : « Corrige un pot (nom, marque, âge…) et il apparaîtra ici. ».
- Les chiffres 8 et 3 sont inventés pour l'exemple : le brief ne les fixe pas.

## Décisions par écran — site

### 41a · Explorateur
- La page s'ajoute dans la barre latérale Starlight, section « Shared corrections », entre « Overview » et « File format », sous le titre **« Explore the corrections »**. Elle porte une pastille « New » pendant quelques versions. — **Proposition, à arbitrer**
- **Pas de sommaire « On this page »** (`tableOfContents: false`) : la page n'a pas de sous-titres et la liste profite de la largeur. Sur mobile, la barre « On this page » disparaît donc aussi. — **Proposition, à arbitrer**
- Intro d'une phrase, puis un grand champ de recherche (52 px, « Name, brand or barcode »).
- Filtres : deux menus déroulants en pilule (« Category · All », « Brand · All ») et un sélecteur segmenté « All / Lunch / Dinner ». Les trois tiennent sur une ligne en 1280 et passent sur deux lignes en 390.
- Une ligne de compte : « **8** products » à gauche, « Updated December 12, 2026 » à droite.
- **Présentation en cartes, pas en tableau** — **Proposition, à arbitrer**. Chaque carte montre :
  - le nom et la marque ;
  - « Corrects » suivi des puces (catégories et dîner dans les couleurs de l'app) ;
  - les codes-barres en police mono, avec « × 2 jars » pour un pack ;
  - le lien « Details ⌄ ».
  - Un tableau ne tiendrait pas en 390 px, et les cartes reprennent le style des cartes Starlight.
- **Confirmations** : 5 points (verts jusqu'au nombre, 5 au maximum) suivis de « 3 confirmations », en haut à droite de la carte. Sur mobile, ils passent sous le nom. — **Proposition, à arbitrer**

### 41b · Produit déplié
La carte de « Poulet, petits pois et riz » s'ouvre (« Hide details ⌃ ») et montre :
- « What the shared database corrects » : un tableau Field / Corrected value (Name, Jar and pack) ;
- « Barcodes » : un tableau Barcode / Jars (1 jar, Pack of 2 jars), avec une phrase sur le pot et le pack liés ;
- « Confirmations » : « **3 households** sent the same correction. The more confirmations, the more reliable the value. » ;
- deux liens en pilule : « Open Food Facts ↗ » et « Report a mistake ↗ » (en accent, formulaire GitHub prérempli).

### 41c · Aucun résultat (« brioche »)
- Le champ est actif avec « brioche » et « × Clear », et la page affiche « **0** products ».
- Encadré en pointillés : titre « No product matches “brioche” » et la phrase « The shared database only lists products that someone has corrected. If Open Food Facts gets this jar wrong, suggest a correction: it helps every family. ».
- Liens « Suggest a correction ↗ » et « Clear the search ». Aide : « Search looks in names, brands and barcodes. ».

Les exemples « lentilles » (1 résultat) et « filtre Dinner » (1 résultat) ne sont pas dessinés : ils utilisent la même liste, avec un compte « 1 product ».

---

## Textes proposés — app (français)

| Où | Texte |
| --- | --- |
| Réglages · nouvelle ligne | Partager mes corrections · Envoie au projet ce que tu as corrigé sur tes pots. Tu choisis quoi. |
| Réglages · autres lignes | Utiliser la base partagée · Quand tu scannes un pot inconnu, l'app profite des corrections des autres familles. · Exporter mes corrections · Un fichier, pour les garder · Voir la base partagée |
| Réglages · aide | Seules les données des pots sont partagées : jamais le stock, les notes, les menus ni les enfants. |
| Titre de la page | Partager mes corrections |
| Progression | On cherche ce que tu as corrigé à la main sur tes 12 produits. · 7 sur 14 codes comparés · Environ une minute encore. |
| Progression · étapes | Base partagée récupérée · Version du 12 décembre · Open Food Facts, code par code · Il demande d'y aller doucement : ça prend une minute, c'est normal. · Préparer ta liste |
| Progression · bandeaux | **Tu peux quitter cette page.** La comparaison continue sur ton serveur, et ta liste t'attendra ici, sur ce téléphone comme sur les autres. · **Rien n'est envoyé pendant la comparaison.** L'app lit seulement Open Food Facts et la base partagée. · Revenir aux Réglages |
| Base désactivée | D'abord, récupérer la base partagée · Pour ne te proposer que les nouveautés, l'app doit télécharger la base partagée une fois. C'est un petit fichier de quelques kilo-octets. |
| Base désactivée · garanties | **Rien n'est envoyé** à ce stade : on télécharge, c'est tout. · Le réglage « Utiliser la base partagée » reste désactivé : le fichier sert seulement à comparer. · Désactivé : l'app ne contacte jamais le site qui la publie. · Télécharger pour comparer |
| Liste · sous-titre | 6 corrections trouvées sur tes 12 produits. Décoche ce que tu préfères garder pour toi. |
| Rappel de confidentialité | **Seules les données des pots partent :** jamais le stock, les notes, les menus ni les enfants. |
| Groupes | Nouvelles · Différente de la base · Déjà partagées |
| Groupes · aides | La base partagée dit autre chose. Un mainteneur comparera avec l'étiquette et tranchera. · Par ton foyer, depuis n'importe quel appareil. Recoche-les si tu les as changées depuis. |
| Puces | nom · marque · midi · soir · poisson (nom de la catégorie) · dès 15 mois · pack de 2 · pot + pack de 2 · 200 g · ≠ la base dit dès 12 mois · partagée le 2 nov. |
| Liste · pied | 1 correction est déjà dans la base partagée, à l'identique. · Partager 3 corrections · Partager · rien de coché |
| Détail | Âge recommandé · Open Food Facts · Base partagée · Toi · non renseigné · pareil que la base · Code-barres concerné · 1 pot · Inclure dans l'envoi |
| Détail · bandeau | **La base partagée dit autre chose.** Si tu l'envoies, un mainteneur comparera avec l'étiquette et tranchera. |
| GitHub · titre | Partager 3 corrections · Dernière étape, sur GitHub |
| GitHub · étapes | GitHub s'ouvre avec un formulaire déjà rempli · Tes 3 corrections y sont, rien d'autre. · Tu le relis, puis tu l'envoies · Un clic sur « Submit new issue ». · Un mainteneur relit · Les corrections rejoignent la base une fois validées. |
| GitHub · compte | **Il te faut un compte GitHub**, gratuit. C'est là que vit le projet : chaque correction y est relue en public. · Créer un compte · Ouvrir GitHub |
| Lot trop long | **Le lot est copié.** Il était trop long pour passer dans le lien : colle-le dans le formulaire qui s'ouvre (c'est un texte JSON qui commence par « { »). · GitHub s'ouvre avec un formulaire vide · Colle le lot dans la grande case, puis vérifie qu'il y est en entier. · Recopier · Ouvrir le formulaire |
| Retour | Merci ! 3 corrections partagées · Un mainteneur va les relire. Elles arriveront dans la base partagée une fois validées. · Voir la base partagée · Je ne l'ai pas envoyé · partagée le 13 déc. |
| Rien à partager | Tout ce que tu as corrigé est déjà dans la base partagée. Merci ! · 8 corrections de tes pots y sont déjà, dont 3 que ton foyer a partagées. · Voir la base partagée · Corrige un pot (nom, marque, âge…) et il apparaîtra ici. |

## Textes proposés — site (anglais)

| Où | Text |
| --- | --- |
| Sidebar · title | Explore the corrections · New |
| Intro | Every product the shared database corrects, with what it fixes on Open Food Facts. The app downloads the same data when the setting is on. |
| Search and filters | Name, brand or barcode · Clear · Category · Brand · All · Lunch · Dinner |
| Count | 8 products · 1 product · 0 products · Updated December 12, 2026 |
| Card | Corrects · Name · Pack of 2 · From 12 months · Beef · Dinner · Vegetarian · Pork / ham · 200 g jar · × 2 jars · 3 confirmations · 1 confirmation · Details · Hide details |
| Detail | What the shared database corrects · Field · Corrected value · (missing on Open Food Facts) · Jar and pack · Linked as one product, pack of 2 · Barcodes · Barcode · Jars · 1 jar · Pack of 2 jars |
| Detail · sentences | The jar and its pack are one product: scanning either adds to the same stock. · Confirmations · **3 households** sent the same correction. The more confirmations, the more reliable the value. |
| Detail · links | Open Food Facts · Report a mistake |
| No result | No product matches “brioche” · The shared database only lists products that someone has corrected. If Open Food Facts gets this jar wrong, suggest a correction: it helps every family. · Suggest a correction · Clear the search · Search looks in names, brands and barcodes. |

**Version française du site** (même maquette) : Explorer les corrections · Nom, marque ou code-barres · Catégorie · Marque · Tout · Midi · Soir · 8 produits · Corrige · 3 confirmations · Détails · Signaler une erreur · Aucun produit ne correspond à « brioche ».

**Anglais dans l'app (+30 %)** :
- les puces sont courtes et passent à la ligne ;
- le bouton « Partager 3 corrections » (« Share 3 corrections ») tient à 360 px ;
- les étapes et bandeaux sont en texte libre, sans hauteur fixe.

---

## Écarts au design system

1. **Ligne de liste avec case à cocher** (40d) : nouvelle combinaison de composants existants, soit case à cocher (`.check`), vignette 44, puces, chevron. Les lignes « déjà partagées » sont sur `--sable-2`, à 72 % d'opacité, avec la vignette à 50 % (comme « Rupture »).
2. **Puce « différente de la base »** : badge `--alerte-doux` / `--alerte-texte`. Le titre de groupe porte une pastille « ! » `--alerte-texte`.
3. **Barre de progression** (40b) : piste `--sable`, remplissage `--succes`, rayon `--r-pill`. Elle n'existait pas encore. Pas d'accent : le seul aplat accent de l'écran reste réservé à une action.
4. **Puce d'étiquette « partagée le … »** : étiquette de remarque existante (`--remarque-bord`).
5. **Site** :
   - je n'ai ajouté **aucune variable à site-theme.css** : tout vient de `--sl-color-*` et `--rb-radius` (16 px) ;
   - les puces de catégorie et de dîner reprennent les couples `--cat-*-bg` / `--cat-*` et `--soir-bg` / `--soir` de l'app. Comme le thème du site ne les déclare pas, ils sont écrits en dur dans la maquette (`site.css`) ;
   - les points de confirmation utilisent `--succes` (#2a6a33).
   - À ajouter au thème du site si la proposition est retenue.
6. **Zones sûres** : `tokens-profils.css` ne contient plus `--sb-h` ni `--safe-b` (il y a maintenant `env(safe-area-inset-*)`). Les maquettes simulent encore la barre d'état (12:40) et l'indicateur d'accueil pour montrer la zone sûre, mais ces deux variables n'existent que dans le kit de maquette.
7. **Ordinateur** : comme aux briefs n° 2 et n° 3, le bouton « Scanner » de la barre du haut passe en secondaire quand l'écran a déjà un bouton principal.

## Tokens utilisés

**App**
- **Surfaces** : `--fond`, `--carte`, `--sable`, `--sable-2`, `--bord`, `--bord-doux`, `--voile`, `--tabbar-bord`, `--remarque-bord`, `--poignee`, `--raye-1`, `--raye-2`.
- **Texte** : `--texte`, `--texte-2`, `--texte-3`, `--blanc`.
- **Accent** : `--accent`, `--accent-texte`, `--accent-doux`.
- **Retours** : `--succes`, `--succes-doux`, `--succes-texte`, `--alerte-doux`, `--alerte-texte`, `--info-doux`, `--info-texte`, `--desactive-bg`, `--desactive-texte`.
- **Catégories** : `--cat-poisson*`, `--cat-rouge*`.
- **Typo** : `--font`, `--font-code`, `--t-ecran`, `--t-feuille`, `--t-carte`, `--t-corps`, `--t-aide`, `--t-badge`, `--fs-11` à `--fs-30`.
- **Rayons** : `--r-xs`, `--r-s`, `--r-m`, `--r-l`, `--r-sheet`, `--r-pill`, `--r-bandeau`, `--r-carte`, `--r-vide`.
- **Ombres** : `--ombre-1`, `--ombre-2`, `--ombre-sheet`.
- **Tailles** : `--cible`, `--btn-h`, `--btn-h-xl`, `--vignette`, `--nav-h`, `--contenu-max`, `--panneau-l`.
- **Espacements** : `--e-1` à `--e-6`.

**Site** : `--sl-font`, `--sl-font-mono`, `--sl-content-width` (46rem), `--rb-radius`, `--sl-color-accent-low`, `--sl-color-accent`, `--sl-color-accent-high`, `--sl-color-white`, `--sl-color-gray-1` à `--sl-color-gray-7`, `--sl-color-black`.
