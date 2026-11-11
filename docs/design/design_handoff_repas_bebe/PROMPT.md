# Prompt pour Claude Code — appliquer la refonte de « Repas Bébé »

Copie ce dossier `design_handoff_repas_bebe/` à la racine du dépôt, puis colle le texte ci-dessous dans Claude Code.

---

Tu vas appliquer la refonte visuelle de Repas Bébé décrite dans `design_handoff_repas_bebe/`.

**À lire d'abord**
- `design_handoff_repas_bebe/README.md` : la spécification complète. Elle fait foi.
- `design_handoff_repas_bebe/screenshots/*.png` : les captures des planches.
- `design_handoff_repas_bebe/designs/*.dc.html` : les maquettes HTML de référence. Ouvre-les dans un navigateur si besoin. Ne les copie pas dans l'app.

**Règles**
1. Stack : **React + CSS simple**. Pas de nouvelle bibliothèque de composants. Garde l'architecture, les appels d'API et la logique métier existants : c'est une refonte d'interface, l'API ne change pas, sauf pour les besoins de la nouvelle Fiche produit (voir étape 6).
2. Importe `tokens.css` une fois à la racine et n'utilise **que ces variables** : aucune couleur, aucun rayon ni aucune taille de police en dur dans les composants.
3. Mobile d'abord (390 px). À partir de 900 px, passe à la mise en page ordinateur décrite dans le README (barre du haut, panneau latéral, grilles).
4. Cibles tactiles de 44 px minimum. Couleur toujours doublée d'un libellé. **Retire les émojis de l'interface** et utilise les libellés du README, mot pour mot.
5. Les badges affichent les **libellés** (« Bœuf », « Végétarien »), jamais les codes internes. Centralise la correspondance code → `{label, bg, ink}` dans un seul module, en t'appuyant sur `tokens.json` → `category`.

**Étapes (un commit par étape, et vérifie que l'app tourne entre chaque)**
1. **Fondations** : `tokens.css`, polices Figtree et JetBrains Mono, styles de base (body, `a`, focus visible).
2. **Composants de base** dans `src/components/ui/` :
   - `Button` (principal, secondaire, confirmer, petit, lien, danger, désactivé, chargement) ;
   - `CategoryBadge`, `StatusBadge`, `RemarkTag` ;
   - `Stepper` (XL et compact, bornes min/max) ;
   - `Banner` (info, alerte, succès, rapprochement, erreur) ;
   - `Segmented` (Midi/Soir) ;
   - `CategorySelect` (prop `locked`) ;
   - `BarcodeField` (affichage groupé 1-6-6, `inputmode="numeric"`, validation du chiffre de contrôle EAN-8/13) ;
   - `BottomSheet` (voile, poignée, balayage vers le bas, Échap ; panneau latéral à partir de 900 px) ;
   - `Toast` (file d'attente, en haut sur mobile, 3 s, action facultative) ;
   - `EmptyState` ;
   - `Thumb` (photo Open Food Facts ou pictogramme de pot ; prop `onZoom`).
3. **Navigation** : barre d'onglets en bas sur mobile (Menu · Scanner central en rond de 64 px · Stock), barre du haut sur ordinateur. Laisse dans l'en-tête du Menu la place des flèches de semaine, désactivées pour l'instant.
4. **Menu** :
   - cartes jour, avec « Aujourd'hui » mis en évidence ;
   - cases repas avec **la marque sous le nom**, et deux cibles distinctes : la vignette agrandit la photo, la case ouvre le remplacement ;
   - bandeaux cumulables ;
   - feuille « Remplacer » (suggestion ★, « N dispo », remarques en étiquettes, 5 lignes puis « Voir les N… », états chargement et vide, note si le menu est validé) ;
   - photo en grand avec « Voir la fiche produit » et « Remplacer » ;
   - actions brouillon / validé / aucun menu en bas d'écran.
5. **Scanner** :
   - états caméra repos / active / en pause / refusée, saisie manuelle toujours visible ;
   - résultat « pot connu » avec la correction rapide (enregistrement immédiat + « ✓ corrigé ») ;
   - formulaire « nouveau code » : aperçu Open Food Facts (trouvé, sans nom, introuvable, chargement), rapprochement, choix existant / nouveau, détection automatique, compteur 1 à 12 sans clavier, bouton désactivé tant que le formulaire est incomplet ;
   - toast + « Scanner le pot suivant ».
6. **Fiche produit** (nouvelle route `/produit/:id`, accessible depuis le Stock, le résultat de scan et la photo agrandie du menu) :
   - modèle brouillon + barre « Annuler / Enregistrer », marques « ● modifié », garde de sortie (routeur + `beforeunload`) ;
   - sections Classement, Stock (compteur + saisie directe), Codes-barres (modifier, rescanner, retirer, ajouter ; erreurs « invalide » et « déjà utilisé » avec Déplacer / Fusionner), Même produit ailleurs ?, Dans le menu, Zone de danger ;
   - confirmations F4 à F8.
   - Si l'API manque des routes (modifier ou supprimer un code, déplacer un code vers un autre produit, savoir où le produit apparaît dans le menu), **ajoute-les côté serveur** en restant cohérent avec l'existant, puis liste-les dans ton résumé.
7. **Stock** :
   - liste en cartes remplaçant le tableau, avec recherche et filtres (Tous, Midi, Soir, À racheter = stock ≤ 1) ;
   - badges Rupture et Plus qu'un ;
   - carte des doublons + confirmation de fusion avec le résultat ;
   - « Reproposer » avec confirmation ;
   - état vide avec action vers le Scanner ;
   - toucher une ligne ouvre la Fiche.
8. **Note des pots** (« Il a aimé ? », voir README § 5 et `screenshots/6-avis.png`) :
   - champ `rating: 'adore' | 'bof' | 'pas_aime' | null` et booléen `inMenus` (défaut `true`) sur le **produit** : migration + API ;
   - composants `RatingPill` (Adoré / Bof / Pas aimé / Noter, 44 px), `RatingSheet` (3 boutons de 60 px + « Effacer la note ») et `RatingTag` (petite pastille pour le Stock et Remplacer) ;
   - Menu : pastille à droite de chaque case, enregistrement immédiat + toast « Annuler ». Carte « Il a aimé ? » en haut du menu après 13 h / 19 h 30 si le pot servi n'a jamais été noté ;
   - Fiche produit : section « Il a aimé ? » dans le brouillon ; passer en « Pas aimé » propose « Ne plus le proposer » / « Le garder » ; interrupteur « Proposer dans les menus » ;
   - Génération et remplacement : `adore` légèrement favorisé, `pas_aime` pénalisé, `inMenus=false` jamais tiré au sort (mais proposé dans Remplacer).
9. **Finitions** : hover et focus, chargements (boutons désactivés pendant les appels), toasts d'erreur réseau avec « Réessayer », vérification des contrastes et des cibles à 390 px et 1280 px.

**À la fin**, donne :
- la liste des fichiers créés ou modifiés ;
- les routes d'API ajoutées ;
- les écarts éventuels avec la maquette, et pourquoi.
