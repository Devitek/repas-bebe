# Brief n° 4 bis · Explorateur de la base partagée : toutes les modifications en tableau

Livraison du 13 décembre 2026. La vue tableau s'ajoute à la page « Explore the corrections » livrée au brief n° 4 (vue en cartes, retenue). Elle reprend la même recherche, les mêmes filtres, le thème Starlight et les styles de `site-maquettes.css`. Jeu de données : 8 produits, 12 modifications, base mise à jour le 12 décembre 2026.

## Contenu

| Dossier | Contenu |
| --- | --- |
| `screens/` | 10 PNG, 1280 px (@1x) et 390 px (@2x), en page entière. |
| `maquettes-html/` | Les maquettes HTML des captures. `index.html` est la galerie, `render.html?id=42a` affiche un écran. La feuille `site.css` reprend `site-maquettes.css` et y ajoute la vue tableau (section « Brief 4 bis »). |

Écrans livrés :

| Id | 1280 | 390 | Contenu |
| --- | --- | --- | --- |
| 42a | ✓ | — | Vue tableau, 12 lignes. Sur mobile, ce même état est l'écran 42b. |
| 42b | — | ✓ | Le tableau sur mobile. |
| 42c | ✓ | ✓ | Filtre de type « Added », 4 lignes. |
| 42d | ✓ | ✓ | Recherche « saumon » : la correction devenue inutile. |
| 42e | ✓ | ✓ | Tri par confirmations, du plus grand au plus petit. |
| 42f | ✓ | ✓ | *Ajout* : recherche « lasagnes », 2 lignes. |

---

## Décisions

### 42a · Bascule et vue tableau
- **Bascule « Cards / Table »** : un groupe de deux boutons segmentés, avec une icône et un libellé chacun, à droite de la ligne de compte (« 12 changes in 8 products »). — **Proposition, à arbitrer**
  - En HTML, ce sont de vrais `<button>` avec `aria-pressed`. On y accède à la touche Tab et on bascule avec Entrée ou Espace.
  - Le choix est gardé dans l'adresse (`?view=table`), pour qu'on puisse partager un lien.
  - J'ai écarté les onglets : il s'agit de deux vues des mêmes résultats, pas de deux contenus.
- **Une ligne par champ, groupées par produit**, comme le recommande le projet :
  - chaque produit ouvre son groupe par une ligne d'en-tête (`<th scope="rowgroup">`) qui porte le nom, la marque, les codes-barres et les confirmations ;
  - chaque champ a ensuite sa ligne, avec le nom du champ en `<th scope="row">`.
  - Le code-barres concerné apparaît sous le champ quand il s'agit du nombre de pots (« Jars per barcode »).
- **Colonnes** : « Product · field », « Before (Open Food Facts) », « After (shared database) », « Type », « Confirmations ».
- **Avant → après** — **Proposition, à arbitrer** :
  - la valeur « avant » est en gris ;
  - la valeur « après » est en gras, précédée d'une flèche « → » (décorative, `aria-hidden`) ;
  - une absence s'écrit en italique : « Not on Open Food Facts » ;
  - pour la catégorie et le créneau, que l'app déduit du nom, la valeur « avant » porte la mention « guessed from the name ».
  - Pas de texte barré : il gênait la lecture des valeurs.
- **Type** — **Proposition, à arbitrer** :
  - pastille verte « + Added » (`--succes-doux` / `--succes-texte`) ;
  - pastille bleue « ↻ Changed » (`--info-doux` / `--info-texte`).
  - Le type se lit à la fois par le symbole, le mot et la couleur.
- **Confirmations** : sur la ligne du produit, 5 points (comme dans les cartes) et le nombre. Le jeu de données donne le même nombre pour toutes les lignes d'un produit, d'où un seul affichage par groupe. Le libellé « confirmations » reste lisible par les lecteurs d'écran.
- **Largeur** : en vue tableau, le contenu passe de 46 rem à 58 rem (le titre suit). Il n'y a toujours pas de sommaire « On this page ». — **Proposition, à arbitrer**
- **En-tête de tableau collé** en haut au défilement (`position: sticky` sous l'en-tête du site).

### 42b · Mobile
- **Lignes empilées**, sans défilement horizontal. — **Proposition, à arbitrer**
  - Chaque produit devient un bloc arrondi : nom, marque, codes et confirmations (points, nombre et mot).
  - Chaque champ devient une petite grille : le nom du champ en capitales et la pastille de type à droite, puis deux lignes « Before » et « After ».
- C'est **le même `<table>`** que sur ordinateur, remis en page par CSS (`display: block`, libellés tirés de `data-label`). Les lecteurs d'écran gardent la sémantique de tableau, à vérifier sur VoiceOver iOS. On peut aussi ajouter `role="table"` / `role="row"` si Safari la perd.
- Les en-têtes de colonnes sont masqués visuellement. Le **tri** passe donc par une pilule « Sort · Product ⌄ » (un `<select>` natif), placée à côté de la bascule.

### 42c · Filtre de type
- Le filtre **« Type · All / Added / Changed »** (segmenté, comme le créneau) rejoint la ligne de filtres. Il n'apparaît qu'en vue tableau, car les cartes ne montrent pas de type par champ. — **Proposition, à arbitrer**
- Avec « Added », on a 4 lignes dans 4 produits. Un produit sans ligne correspondante disparaît entièrement : pas d'en-tête de groupe vide.
- Pour éviter qu'on confonde les deux filtres segmentés, le filtre de créneau s'appelle maintenant « All meals / Lunch / Dinner ».

### 42d · Correction devenue inutile
La ligne reste visible, comme le prévoit le modèle, mais elle est marquée de trois façons :
1. un fond plus doux (`--sl-color-gray-7`) et une valeur « après » sans gras ;
2. une deuxième pastille **« No longer needed »** (`--alerte-doux` / `--alerte-texte`) sous « Added » ;
3. une note sous la ligne, sur toute la largeur : « **Open Food Facts now says “From 12 months” too**, so this correction no longer changes anything. It stays listed until a maintainer removes it. **Suggest removing it ↗** ».

Le lien ouvre le formulaire GitHub « Report a mistake », prérempli avec le code-barres et le motif « no longer needed ». — **Proposition, à arbitrer**

Le site compare la base à Open Food Facts **au moment de la publication** (l'action qui fusionne les lots peut remplir un champ du fichier). Le visiteur n'interroge donc pas Open Food Facts depuis sa page. — **Proposition, à arbitrer**

### 42e · Tri
- **En-têtes cliquables** sur ordinateur : « Product · field », « Type » et « Confirmations » sont des `<button>` dans les `<th>`, avec `aria-sort` sur la colonne active. — **Proposition, à arbitrer**
  - Une flèche ↑ ou ↓ en accent marque le sens du tri ; ↕ en gris signale une colonne triable.
  - Un message `role="status"` annonce le résultat : « Sorted by confirmations, most first. ».
  - Sur mobile, la même liste se choisit dans le `<select>` « Sort ».
- **Par produit** (par défaut) : ordre alphabétique des produits.
- **Par confirmations** : on trie les groupes (5, 4, 3, 2, 2, 1, 1, 1). Les lignes restent regroupées par produit.
- **Par type** : les groupes restent, et les produits qui ont au moins un « Added » passent en premier. À l'intérieur d'un produit, les lignes « Added » passent avant les « Changed ». Pas dessiné. — **Proposition, à arbitrer**

### Quelques centaines de lignes
- La page charge le fichier de la base une seule fois. Elle affiche **50 produits** puis un bouton « Show 50 more products », et indique « Showing 50 of 312 products ». Avec 8 produits, on voit « All 8 products shown. ». — **Proposition, à arbitrer**
- Le regroupement par produit rend la longue liste parcourable, et l'en-tête de tableau collé garde les colonnes visibles.
- La recherche et les filtres travaillent sur toute la base, pas seulement sur les lignes affichées.

---

## Textes proposés (anglais → français)

| Où | Anglais | Français |
| --- | --- | --- |
| Intro (ajout) | Last update: December 12, 2026. | Dernière mise à jour : 12 décembre 2026. |
| Bascule | View · Cards · Table | Affichage · Cartes · Tableau |
| Compte | 12 changes in 8 products · 1 change in 1 product | 12 modifications dans 8 produits · 1 modification dans 1 produit |
| Filtres | Type · All · Added · Changed · All meals · Lunch · Dinner | Type · Tout · Ajout · Modification · Tous les repas · Midi · Soir |
| Tri (mobile) | Sort · Product · Type · Most confirmations | Trier · Produit · Type · Plus de confirmations |
| Colonnes | Product · field · Before (Open Food Facts) · After (shared database) · Type · Confirmations | Produit · champ · Avant (Open Food Facts) · Après (base partagée) · Type · Confirmations |
| Libellés mobiles | Before · After | Avant · Après |
| Champs | Name · Brand · Category · Meal · Jar size · Recommended age · Jars per barcode · Jar and pack | Nom · Marque · Catégorie · Repas · Contenance · Âge recommandé · Pots par code-barres · Pot et pack |
| Valeurs | Not on Open Food Facts · guessed from the name · 1 jar · Pack of 2 jars · Two separate products · One product · From 12 months | Absent d'Open Food Facts · deviné d'après le nom · 1 pot · Pack de 2 pots · Deux produits séparés · Un seul produit · Dès 12 mois |
| Types | + Added · ↻ Changed · No longer needed | + Ajout · ↻ Modification · Plus nécessaire |
| Correction inutile | **Open Food Facts now says “From 12 months” too**, so this correction no longer changes anything. It stays listed until a maintainer removes it. · Suggest removing it ↗ | **Open Food Facts dit désormais « Dès 12 mois » lui aussi** : cette correction ne change plus rien. Elle reste listée jusqu'à ce qu'un mainteneur la retire. · Proposer de la retirer ↗ |
| Tri (annonce) | Sorted by confirmations, most first. · Sorted by product. · Sorted by type, additions first. | Trié par confirmations, du plus grand nombre au plus petit. · Trié par produit. · Trié par type, ajouts d'abord. |
| Pied de liste | All 8 products shown. · Showing 50 of 312 products · Show 50 more products | Les 8 produits sont affichés. · 50 produits affichés sur 312 · Afficher 50 produits de plus |
| Légende (lecteurs d'écran) | Changes made by the shared database, grouped by product | Modifications apportées par la base partagée, groupées par produit |

---

## Écarts et remarques

1. **Couleurs** : je n'ai ajouté aucune variable au thème du site. Les pastilles reprennent les valeurs de `tokens.css` de l'app, comme les puces de catégorie au brief n° 4 :
   - Added : `--succes-doux` #e2f1df et `--succes-texte` #1f5227 ;
   - Changed : `--info-doux` #eef0fa et `--info-texte` #33407f ;
   - No longer needed : `--alerte-doux` #fdf0d8 et `--alerte-texte` #6e4a07.
   - Toutes passent AA (≥ 7:1). Les textes gris restent au moins `--sl-color-gray-3` (#7a6e68) sur blanc, soit 4,9:1.
2. **Largeur de contenu** : 58 rem en vue tableau, au lieu des 46 rem de `--sl-content-width`. On le règle dans le style de l'île, sans toucher au thème.
3. **Filtre de créneau** : « All » devient « All meals », pour ne pas confondre ce filtre avec celui du type.
4. **Le fichier de la base** doit garder, pour chaque champ, la valeur d'Open Food Facts au moment de l'acceptation (l'instantané du point 2 du modèle). La mention « guessed from the name » suppose de savoir que l'instantané vient de la déduction de l'app : un indicateur du type `"source": "guessed"`. À prévoir dans le format v2.
5. **Pastille « New »** de la barre latérale (brief n° 4) : je l'ai retirée de ces maquettes, la page n'étant plus nouvelle au moment où ce chantier sortira.
