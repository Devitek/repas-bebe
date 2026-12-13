# Repas Bébé

Petite app web auto-hébergée pour gérer le stock de petits pots et générer les menus de la semaine (midi + soir) en variant végé / viandes / poisson.

**Stack** : TypeScript · TanStack Start (React) · Drizzle ORM · PostgreSQL

## Fonctionnalités

- **Scanner** : scan du code-barres (caméra du téléphone ou saisie manuelle).
  - Code connu → incrémente le stock automatiquement ; la caméra se fige après chaque lecture (« Scanner le pot suivant ») pour ne jamais compter deux fois le même pot.
  - Code inconnu → lookup Open Food Facts (nom, marque, photo, contenance pré-remplis), tu choisis la catégorie (végé, bœuf, poulet, dinde, canard, veau, porc, agneau, poisson) et le créneau (midi / soir).
  - Les **packs** (code-barres différent du pot unitaire) sont liés au produit existant avec une quantité (ex : ×2).
- **Menu** : génération d'un menu hebdo (lundi → dimanche), un pot midi + un pot soir.
  - Midi : rotation équilibrée (~3 viandes variées, 2 poissons, 2 végé), jamais deux jours consécutifs du même groupe, en fonction du stock réel.
  - Soir : uniquement les pots « spécial soir », en alternant les produits.
  - Jamais deux plats proches de suite (ex. bolognaise bœuf puis bolognaise végé), pots variés dans la semaine ; **Régénérer** tire un nouveau menu parmi les meilleurs.
  - **Remplacer un pot** : toucher un repas affiche les remplaçants classés (raisons : « proche de la veille », « déjà 2× cette semaine »…).
  - **Valider** le menu décompte le stock (un remplacement après validation corrige le stock).
  - **Navigation entre semaines** (‹ ›, semaine dans l'URL : `/?semaine=2026-11-23`) : on peut préparer la semaine suivante à l'avance. Les pots prévus dans un autre menu non validé sont déduits (bandeau « N pots déjà prévus »). Les semaines passées sont en lecture seule (la note reste possible).
- **Stock** : liste en cartes, recherche, filtres (Midi, Soir, À racheter), ajustement direct (+/−), doublons probables à fusionner ou refuser.
- **Inventaire** (Stock → « Inventaire ») : on scanne tout le placard pour vérifier le stock réel. Plusieurs pots identiques se comptent avec le compteur, les codes inconnus s'enregistrent sur place, les pots sans code-barres se comptent à la main. Le récapitulatif liste les écarts, les pots non trouvés (passés à 0 sauf si on les décoche) et les repas validés dont le pot n'est plus là. Nouveau stock = pots comptés − pots des repas validés à venir (déjà retirés du stock mais encore dans le placard). La session est gardée sur le téléphone jusqu'à la fin.
- **Fiche produit** (`/produit/:id`) : tout modifier (nom, marque, créneau, catégorie, stock, pots par code), gérer les codes-barres (modifier, rescanner, ajouter, retirer, déplacer depuis un autre produit), fusionner un doublon, voir où le pot est au menu, supprimer.

- **Il a aimé ?** : une note par pot (Adoré, Bof, Pas aimé), donnée depuis la pastille d'une case du menu, la carte qui s'affiche après le repas (13 h / 19 h 30, pot jamais noté) ou la fiche produit. Les pots « Adoré » sortent un peu plus souvent, les « Pas aimé » passent derrière ; un pot « retiré des menus » n'est plus tiré au sort mais reste proposé dans « Remplacer ».
- **Application installable** (Chrome Android : menu ⋮ → « Installer l'application ») avec **consultation hors ligne** : le menu, le stock et les fiches déjà ouverts restent lisibles sans réseau (dernière version enregistrée) ; les modifications demandent le réseau. Service worker : `public/sw.js` (réseau d'abord, copie locale en secours).

Design : voir `docs/design/design_handoff_repas_bebe/` (spécification, maquettes et tokens). Les composants
n'utilisent que les variables de `src/styles/tokens.css` (copie du handoff) et `src/styles/tokens-extra.css`.

## Installation (homelab, Node direct)

Prérequis : Node ≥ 20, pnpm, un PostgreSQL accessible.

```bash
# 1. Base de données
createdb repas_bebe   # ou via ton Postgres existant

# 2. Configuration
cp .env.example .env  # éditer DATABASE_URL

# 3. Dépendances + schéma
pnpm install
pnpm db:push

# 4. Build + lancement
pnpm build
pnpm start            # écoute sur le port 3000 (PORT=xxxx pour changer)
```

> ⚠️ **Caméra** : l'API caméra du navigateur nécessite un contexte sécurisé.
> Sur le homelab, sers l'app en **HTTPS** (reverse proxy Caddy/Traefik/nginx)
> sinon le scan caméra ne fonctionnera pas depuis le téléphone
> (la saisie manuelle du code reste possible).

## Docker (prod)

Une image est publiée sur GHCR par la CI à chaque push sur `main` (et tags `v*`) :

```bash
docker run -d --name repas-bebe \
  -p 3000:3000 \
  -e DATABASE_URL=postgres://user:pass@host:5432/repas_bebe \
  ghcr.io/caporaldead/repas-bebe:latest
```

**Migrations** : les migrations versionnées (`drizzle/`) sont embarquées dans
l'image. À exécuter avant le démarrage (init container K8s, même image) :

```bash
docker run --rm -e DATABASE_URL=... ghcr.io/caporaldead/repas-bebe:latest migrate.mjs
```

(l'`ENTRYPOINT` est `node` : les `args` remplacent la commande srvx)
Idempotent, exit ≠ 0 en cas d'échec. En dev : `pnpm db:push` reste possible.

**Sondes Kubernetes** :
- `GET /api/health` → 200 dès que le process sert (liveness, sans dépendance)
- `GET /api/ready` → `SELECT 1` sur la base, 503 si injoignable (readiness)

L'image tourne en non-root (`USER 1000:1000`, compatible `runAsNonRoot`).

**Releases** : release-please (Conventional Commits) ouvre une PR de release ;
à la fusion, l'image est aussi publiée en `X.Y.Z` / `vX.Y.Z`.

Build local : `docker build -t repas-bebe .`

## Développement

```bash
pnpm dev          # serveur de dev sur :3000
pnpm db:push      # applique le schéma à la DB
```

Un Postgres jetable pour tester :

```bash
docker run -d --name repas-bebe-pg \
  -e POSTGRES_USER=repas -e POSTGRES_PASSWORD=repas -e POSTGRES_DB=repas_bebe \
  -p 5432:5432 postgres:17-alpine
```

## Structure

```
src/
├── db/schema.ts          # tables : products, barcodes (→ produit + qté/pack), menus, menu_entries, dismissed_duplicates
├── server/
│   ├── products.ts       # server fns : scan, codes-barres, stock, fiche produit, doublons
│   ├── menu.ts           # server fns : génération / lecture / validation / remplacement du menu
│   └── menu-logic.ts     # algorithme pur de rotation (testable isolément)
├── lib/                  # catégories (libellés + couleurs), EAN, dates, détection auto, rapprochements
├── components/
│   ├── ui/               # composants de base (Button, Stepper, BottomSheet, Toast, BarcodeField…)
│   ├── menu/ scan/ product/ stock/   # composants propres à chaque écran
│   └── Nav.tsx           # onglets en bas (mobile) / barre du haut (ordinateur)
├── styles/               # tokens.css (handoff), tokens-extra.css, base, layout, un fichier par écran
└── routes/
    ├── index.tsx         # Menu de la semaine
    ├── scan.tsx          # Scanner (html5-qrcode + Open Food Facts)
    ├── stock.tsx         # Stock
    └── produit.$id.tsx   # Fiche produit
```
