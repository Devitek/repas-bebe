# Prompt pour Claude Design — refonte de « Repas Bébé »

> Joindre à ce prompt les captures de la version actuelle (liste conseillée en fin de document).

---

## 1. Contexte

Je veux retravailler le design de **Repas Bébé**, une petite application web personnelle, auto-hébergée, qui sert à :

1. **Gérer un stock de petits pots pour bébé** en scannant leur code-barres avec la caméra du téléphone ;
2. **Générer le menu de la semaine** : un pot le midi et un pot le soir, chaque jour du lundi au dimanche, en variant les repas.

Les captures jointes montrent la version actuelle : elle est fonctionnelle mais brute (design « fait par un développeur »). Je veux une interface **plus claire, plus chaleureuse et plus agréable sur téléphone**, sans perdre aucune fonctionnalité. Je veux aussi une **nouvelle page « Fiche produit »** (section 6).

**Utilisateurs** : un couple de jeunes parents, souvent avec le bébé dans un bras.
- Le **scan** se fait **sur téléphone**, debout dans la cuisine, un pot à la main, parfois d'une seule main.
- Le **menu** se consulte sur téléphone (« qu'est-ce qu'il mange ce midi ? ») et se prépare parfois sur ordinateur.
- Il n'y a **pas de compte ni de connexion** : l'app est privée, sur le réseau de la maison.

**Langue** : tout en français, ton simple, chaleureux et direct (tutoiement, comme aujourd'hui). Pas de jargon technique : on dit « code-barres », pas « EAN ».

---

## 2. Contraintes de design

- **Mobile d'abord** (largeur de référence 390 px), puis une version ordinateur (1280 px) pour le menu et le stock.
- **Zones tactiles d'au moins 44 × 44 px**, actions principales accessibles au pouce (bas de l'écran sur mobile).
- **Contrastes accessibles (WCAG AA)**. La couleur ne doit jamais être le seul porteur d'information : les catégories ont aussi un libellé (et éventuellement une icône).
- **Implémentation** : React + CSS simple (pas de bibliothèque de composants lourde). Le design doit se traduire facilement en composants et en variables CSS (couleurs, rayons, espacements).
- **Ambiance** : douce, rassurante, « cuisine / bébé » sans être infantile. La palette actuelle (fond crème, accent corail) peut évoluer.
  - Palette actuelle : fond `#faf7f2`, cartes `#ffffff`, texte `#3a3330`, accent `#e8927c` (survol `#d4765e`), vert succès `#7cb342`, texte secondaire `#9b918c`, bordures `#eee5dc`.
- **Mode sombre** : facultatif. Propose-le si c'est simple, sinon ignore.

---

## 3. Vocabulaire et règles métier (à respecter dans le design)

- **Produit** : une recette de petit pot (ex. « Pâtes bolognaises végétales », marque Babybio). Il a un **stock** en nombre de pots.
- **Code-barres** : un même produit peut avoir **plusieurs codes-barres**. Typiquement, le **pot unitaire** a son code et le **pack de 2** a un autre code. Chaque code indique **combien de pots il ajoute au stock** (pot unitaire = 1, pack = 2, parfois 3 ou plus, maximum 12).
- **Créneau** : chaque produit est un pot du **midi** ou du **soir**.
  - **Les pots du soir sont toujours végétariens** : la catégorie est imposée et non modifiable.
- **Catégories** (la catégorie principale du pot) : Végétarien, Bœuf, Poulet, Dinde, Canard, Veau, Porc / Jambon, Agneau, Poisson, Autre. Couleurs actuelles des badges :
  - Végétarien `#7cb342` · Poisson `#4a90d9` · Bœuf / Veau / Agneau `#c0564a` · Poulet / Dinde `#e0a030` · Porc `#d4769e` · Canard `#8d6e63` · Autre `#9b918c` · (badge « soir » `#5c6bc0`).
  - **Aujourd'hui les badges affichent des codes internes (« boeuf », « vege ») : afficher les vrais libellés** (« Bœuf », « Végétarien »).
- **Rotation du midi** : sur la semaine, environ 3 viandes (variées), 2 poissons et 2 végétariens. Jamais deux jours de suite du même type, ni deux plats proches (ex. bolognaise bœuf puis bolognaise végétarienne).
- **Repli du soir** : s'il n'y a plus de pots du soir en stock, un **pot végétarien du midi** peut être servi le soir. Il est alors **signalé par un avertissement**.
- **Menu brouillon / validé** :
  - un menu **brouillon** peut être régénéré entièrement ou modifié pot par pot ;
  - **valider** le menu retire ses 14 pots du stock ;
  - un menu **validé** ne peut plus être régénéré, mais on peut encore **remplacer** un pot (le stock est alors corrigé automatiquement).
- **Doublons** : l'app détecte quand deux produits enregistrés sont probablement le même (pot unitaire et pack enregistrés séparément). On peut **fusionner** (codes-barres regroupés, stocks additionnés) ou **refuser** (« Pas le même produit » : ce n'est plus jamais proposé).
- **Open Food Facts** : base de données publique interrogée au scan pour récupérer le nom, la marque, la photo et la contenance (« 2 x 200 g »). Les données y sont parfois **incomplètes** (pas de nom, pas de photo) ou le produit est **inconnu**.

---

## 4. Navigation

Aujourd'hui : une barre en haut avec 3 onglets, **🍽️ Menu**, **📷 Scanner** et **📦 Stock**, l'onglet actif en pastille corail.

- Propose la navigation la plus adaptée au mobile (par exemple une barre d'onglets en bas), avec **Scanner** très accessible : c'est l'action la plus fréquente avec les mains prises.
- La nouvelle **Fiche produit** est une page de détail (retour vers la page précédente).
- **À ne pas concevoir maintenant, mais à prévoir dans l'en-tête du menu** : une navigation entre les semaines (‹ semaine précédente / suivante ›, titre « Semaine du 9 au 15 novembre »). Laisse-lui de la place.

---

## 5. Écrans existants : tout ce qui s'affiche, état par état

### 5.1 Menu de la semaine (écran d'accueil)

**En-tête**
- Titre « Menu de la semaine » (future plage de dates, voir 4).
- Actions selon l'état :
  - **aucun menu** : bouton principal « ✨ Générer le menu » ;
  - **brouillon** : « 🔄 Régénérer » (nouveau menu tiré au sort) et « ✅ Valider (décompte du stock) » ;
  - **validé** : pas de bouton, mention « Menu validé — stock décompté ».
- Aide discrète : « Touche un pot pour le remplacer. »

**Bandeaux d'information (cumulables, au-dessus du menu)**
- **Erreur** (ex. échec réseau, action refusée) : bandeau orangé « ⚠️ … ».
- **Variété limitée** (brouillon uniquement) : « ⚠️ Variété limitée : aucun pot **poisson** en stock pour le midi — certains pots reviennent forcément plusieurs fois. » Il peut lister plusieurs types (viande, poisson, végétarien).
- **Repli du soir** : « ⚠️ Plus assez de pots « spécial soir » en stock : des pots **végétariens du midi** ont été utilisés pour certains soirs. Pense à racheter des pots du soir ! »

**Aucun menu** : carte vide « Pas encore de menu pour cette semaine. Scanne quelques pots puis génère un menu ! » (illustration bienvenue).

**Liste des 7 jours** (lundi → dimanche), chaque jour présente :
- le **jour** (« Lundi 2 ») ; il serait bien de **mettre en évidence aujourd'hui** ;
- la case **Midi** et la case **Soir**, chacune avec :
  - le **nom du pot** (parfois long, sur 2 lignes : « Ecrasé de pomme de terre du Centre-Val de Loire ») ;
  - le **badge de catégorie** ;
  - facultatif, la **photo** du pot (disponible pour la plupart) ;
  - variante **repli du soir** : marque « ⚠️ pot du midi » ;
  - variante **case vide** : « — pas de pot dispo — » quand le stock ne suffit pas ;
  - état **sélectionnée** quand son panneau de remplacement est ouvert.

**Panneau « Remplacer un pot »** (ouvert en touchant une case ; sur mobile, une feuille qui monte du bas serait idéale) :
- Titre : « Remplacer le midi (« Légumes et pâtes façon bolognaise ») » et un bouton fermer.
- Si le menu est validé : « Menu validé : le stock sera corrigé (ancien pot remis, nouveau décompté). »
- États : **chargement**, **aucune alternative** (« Aucun autre pot disponible pour ce créneau. »).
- **Liste des remplaçants**, classés du plus adapté au moins adapté :
  - le **premier est la suggestion** (⭐) ;
  - chaque ligne montre le nom, le badge de catégorie, le **nombre de pots disponibles** (« 2 dispo ») et des **remarques** expliquant pourquoi il est moins bien placé, à afficher comme des étiquettes discrètes : « proche de la veille », « proche du lendemain », « proche du soir » / « proche du midi », « même type que la veille ou le lendemain », « déjà 2× cette semaine », « pot du midi » (pour un repli du soir) ;
  - 5 lignes visibles, puis « Voir les N pots disponibles ».
- Toucher une ligne remplace le pot et ferme le panneau.

**Cas limites à montrer** : semaine complète et variée ; semaine avec plusieurs bandeaux et cases vides ; menu validé ; noms très longs.

### 5.2 Scanner

**Zone caméra**
- **Au repos** : bouton « 📷 Démarrer la caméra ».
- **Caméra active** : flux vidéo avec un cadre de visée pour le code-barres, et un bouton « ⏹ Arrêter ».
- **En pause après une lecture** : la caméra se fige dès qu'un code est lu, pour éviter de compter le même pot plusieurs fois. Bouton principal « 📷 Scanner le pot suivant » (très visible, au pouce) et « ⏹ Arrêter ».
- **Saisie manuelle** toujours disponible : champ numérique « …ou saisir le code-barres » et bouton « OK ».
- Prévoir l'état **caméra refusée / indisponible** (l'app doit être en HTTPS pour la caméra), avec un renvoi vers la saisie manuelle.

**Résultat A — pot déjà connu** (cas le plus fréquent, doit être ultra lisible) :
- Succès : « ✅ +2 « Pâtes bolognaises végétales » → stock : 5 » (+1 pour un pot unitaire, +2 pour un pack…).
- Carte de **correction rapide** juste dessous : « Classé : [🌞 Midi / 🌙 Soir] [catégorie] ». Changer une valeur enregistre immédiatement et affiche « ✓ corrigé ». Si Soir : catégorie bloquée sur Végétarien, avec « Pot du soir → végétarien d'office. »
- **Nouveau** : lien « Voir la fiche produit ».

**Résultat B — code inconnu** : formulaire « Nouveau code-barres : 3288131510606 »
- **Aperçu Open Food Facts** : photo, nom, contenance (« 2 x 200 g »). Variantes :
  - produit **introuvable** : « Produit introuvable sur Open Food Facts — saisie manuelle. » ;
  - produit connu **sans nom** : « ⚠️ Open Food Facts connaît ce code mais sans nom de produit — saisis le nom depuis l'étiquette. »
- **Bandeau de rapprochement** (vert), quand l'app pense que c'est le même produit qu'un pot déjà en stock : « 🔗 **Même produit que « Pâtes bolo végé » ?** — code-barres voisin de 3288130510607 et nom proche. Ce code sera rattaché à ce produit : **un seul stock**, pas de doublon. »
- **Choix** « Ce code correspond à… » :
  - **« Un produit déjà en stock (pot unitaire ou pack) »** (présélectionné s'il y a un rapprochement) : liste des produits, les suggestions en tête avec ★ ;
  - **« Un nouveau produit »** : champs Nom (prérempli si connu), Marque, Catégorie, Créneau (Midi / Soir — pot spécial soir).
    - La catégorie est bloquée sur Végétarien si Soir.
    - Note de **détection automatique** : « Détection auto : midi / canard (« canard ») — vérifie avant d'enregistrer. »
    - Si un rapprochement était proposé : « Rapprochement avec « X » refusé : la fusion ne sera plus proposée. »
- **Nombre de pots dans ce code-barres** : compteur **[−] 2 [+]** (de 1 à 12, grands boutons ; pas de clavier). Indications possibles :
  - « pack de 2 détecté (2 x 200 g) » ;
  - « probablement le pack du pot unitaire 3288130510607 — vérifie le nombre ».
- Bouton « Enregistrer et ajouter au stock », désactivé tant que le nom (nouveau produit) ou le produit existant n'est pas renseigné.
- Après l'enregistrement : message de succès comme pour un pot connu, puis « Scanner le pot suivant ».

### 5.3 Stock

- **Bandeau « 🔗 Doublons probables »** (s'il y en a), avec l'explication : « Même produit enregistré deux fois (ex. pot unitaire et pack avec des codes-barres différents). La fusion regroupe les codes-barres et additionne le stock. Si ce ne sont pas les mêmes, refuse : la paire ne sera plus proposée. »
  - Une ligne par paire : « « Pâtes bolognaises végétales » → « Pâtes bolo végé » (codes-barres voisins (3288130510607 ⇄ 3288131510606)) », avec les boutons **Fusionner** et **Pas le même produit**.
- Sous le bandeau : « 2 rapprochement(s) refusé(s). [Reproposer] » (annule tous les refus, après confirmation).
- **Deux sections** : « 🌞 Pots du midi » et « 🌙 Pots du soir ». Chaque produit montre :
  - photo (ou pictogramme de pot si pas de photo), nom, marque ;
  - catégorie (modifiable ; bloquée sur Végétarien pour le soir) et créneau (modifiable) ;
  - **stock** avec boutons − / + ;
  - suppression (avec confirmation « Supprimer « X » ? »).
- **Aujourd'hui c'est un tableau, peu lisible sur mobile** : propose des **cartes ou une liste**, avec une recherche ou un filtre si pertinent. Toucher un produit ouvre sa **Fiche produit** (nouveau). Les modifications rapides (stock ±) peuvent rester dans la liste.
- Mettre en évidence les produits **en rupture (stock 0)** et le **stock bas**.
- **Stock vide** : « Aucun produit. Va sur la page Scanner pour ajouter des pots ! » (avec un appel à l'action vers Scanner).

---

## 6. Nouvelle page : Fiche produit (à concevoir entièrement)

Objectif : **pouvoir tout modifier sur un produit** et **voir tout ce qui lui est rattaché**.

**Accès** : depuis la liste du Stock (toucher un produit), depuis le résultat d'un scan (« Voir la fiche produit ») et, idéalement, depuis une case du menu.

**Contenu**

1. **En-tête** : photo du pot (ou pictogramme), **nom** et **marque**, tous deux **modifiables**.
2. **Classement** : **créneau** (Midi / Soir) et **catégorie** (bloquée sur Végétarien si Soir, avec l'explication).
3. **Stock** : quantité en stock (nombre de pots), modifiable avec un compteur − / + **et** par saisie directe (ex. après un inventaire). Afficher la contenance d'un pot si elle est connue (« 200 g »).
4. **Codes-barres** : liste de tous les codes rattachés à ce produit, chacun présenté de façon parlante (« Pot unitaire · ×1 », « Pack de 2 · ×2 ») avec :
   - le code (lisible, facile à comparer avec l'étiquette) ;
   - **le nombre de pots** qu'il ajoute (compteur 1–12) ;
   - **modifier le code à la main** ;
   - **rescanner** pour remplacer le code (ouvre la caméra dans la page ou dans une feuille) ;
   - **retirer** ce code du produit, avec un avertissement si c'est le dernier : le produit ne pourra plus être scanné.
   - **« Ajouter un code-barres »** (scan ou saisie), par exemple pour rattacher le code du pack.
   - États d'erreur à prévoir :
     - **code invalide** (le chiffre de contrôle ne correspond pas) ;
     - **code déjà utilisé par un autre produit** : « Ce code appartient à « X ». Le déplacer ici ou fusionner les deux produits ? ».
5. **Produits liés** : les autres produits que l'app pense être le même (codes voisins, nom proche), avec la raison et les actions **Fusionner** / **Pas le même produit**. Si rien n'est détecté, un état vide discret.
6. **Dans le menu** (facultatif, bienvenu) : où ce pot apparaît dans le menu de la semaine (« Jeudi midi, Samedi soir »).
7. **Zone de danger** : « Supprimer le produit », avec une confirmation qui explique les conséquences (codes-barres supprimés, cases du menu vidées).

**Enregistrement** : propose un modèle cohérent et explique ton choix :
- soit chaque champ s'enregistre immédiatement, avec un retour « ✓ enregistré » ;
- soit des modifications groupées avec « Enregistrer » / « Annuler » et une alerte si l'on quitte avec des changements non enregistrés.

Les actions sensibles (retirer un code, fusionner, supprimer) demandent **toujours** une confirmation.

**Cas à montrer** : produit simple (1 code) ; produit avec pot unitaire et pack ; produit du soir ; produit sans photo et sans nom Open Food Facts ; produit avec un doublon probable ; erreur « code déjà utilisé ».

---

## 7. États transverses

- **Chargement** (actions réseau, génération du menu ≈ 0,2 s, recherche Open Food Facts ≈ 1 s) : indicateurs discrets, boutons désactivés pendant l'action.
- **Succès** : confirmations courtes (toast ou message en place), en particulier après un scan.
- **Erreurs** : réseau, action refusée (ex. régénérer un menu validé), Open Food Facts indisponible (le scan doit continuer à fonctionner en saisie manuelle).
- **Confirmations** : suppression, fusion, retrait d'un code, réactivation des refus.

---

## 8. Ce que j'attends de toi

1. Une **direction visuelle** : palette (avec les couleurs de catégories revues si besoin, accessibles), typographie, rayons, ombres, iconographie.
2. Les **écrans mobiles (390 px)** pour **chaque état listé** dans les sections 5 et 6, et les versions **ordinateur (1280 px)** du Menu, du Stock et de la Fiche produit.
3. Une **planche de composants** : boutons (principal, secondaire, petit, danger), badges de catégorie, compteur [−] N [+], bandeaux (info, avertissement, succès, rapprochement), cartes produit, case de repas, ligne de remplaçant, champ code-barres, feuille du bas, toast, état vide.
4. Des **libellés** retravaillés si tu trouves mieux, en gardant un ton simple et en français.

Hors périmètre : comptes et connexion, navigation entre semaines (seulement la place à prévoir), statistiques.

---

## Captures à joindre (conseillé)

- Menu : brouillon complet ; menu avec bandeaux « variété limitée » et « repli du soir » ; panneau de remplacement ouvert ; menu validé ; aucun menu.
- Scanner : au repos ; caméra active ; résultat « pot connu » avec la carte de correction ; formulaire « nouveau code » avec bandeau de rapprochement ; formulaire « nouveau produit » (détection auto + compteur de pots) ; produit sans nom sur Open Food Facts.
- Stock : avec bandeau de doublons ; listes midi et soir ; stock vide.
