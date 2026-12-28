# Contributing

Thanks for helping. Bug reports, [shared corrections](#shared-corrections), documentation and code
are all welcome. Issues and pull requests can be written in English or French.

*Une version française suit : [Contribuer](#contribuer).*

## Before you start

- **Open an issue first** for anything bigger than a typo, so we can agree on the change before you
  spend time on it. Small fixes can go straight to a pull request.
- **Security issues** are never reported in public issues: see [SECURITY.md](SECURITY.md).
- Be kind: this project follows a [code of conduct](CODE_OF_CONDUCT.md).

## Run it locally

Requirements: Node.js 22.19 or later, [pnpm](https://pnpm.io/) (the version is pinned in
`package.json`), Docker for PostgreSQL.

```sh
docker run -d --name repas-bebe-pg -p 5432:5432 \
  -e POSTGRES_USER=repas -e POSTGRES_PASSWORD=repas -e POSTGRES_DB=repas_bebe \
  postgres:17-alpine
cp .env.example .env
pnpm install
node --env-file=.env migrate.mjs
pnpm dev
```

The app answers on <http://localhost:3000>. The camera needs HTTPS, except on `localhost`.

## Checks

The CI runs these on every pull request; run them before pushing:

```sh
pnpm typecheck
node shared-data/cli.mjs validate
pnpm i18n:check
pnpm test
pnpm test:db # needs a throwaway database, see below
pnpm build
```

Logic that can be tested without a browser or a database (menu rotation, barcodes, matching) lives
in pure modules (`src/server/menu-logic.ts`, `src/lib/`) with tests next to them (`*.test.ts`).

Database writes live in `src/server/*-store.ts` and are tested on a real PostgreSQL database
(`*.db.test.ts`). **These tests erase the whole database** they run on: start one just for them, never
use the one of your instance. Its address only comes from `TEST_DATABASE_URL`.

```sh
docker run -d --rm --name repas-bebe-test -p 127.0.0.1:55432:5432 \
  -e POSTGRES_USER=test -e POSTGRES_PASSWORD=test -e POSTGRES_DB=test postgres:17-alpine
TEST_DATABASE_URL=postgres://test:test@localhost:55432/test pnpm test:db
docker stop repas-bebe-test
```

## Database changes

Edit `src/db/schema.ts`, then run `pnpm db:generate`: it writes a SQL migration in `drizzle/`.
Commit both. `node --env-file=.env migrate.mjs` applies pending migrations; the Docker image runs the same script.

## Pull requests

- One topic per pull request, on its own branch. Never push to `main`.
- The pull request title follows [Conventional Commits](https://www.conventionalcommits.org/):
  `feat:`, `fix:`, `docs:`, `chore:`, `ci:`… Pull requests are squash-merged, so the title becomes the
  commit that [release-please](https://github.com/googleapis/release-please) reads to write the
  changelog and pick the next version.
- Link the issue (`Closes #12`).
- For UI changes, add a screenshot (phone width).
- **Example data is fictional**: in tests, screenshots and docs, use brands like « Acme Bébé »,
  « Globex Kids », « Initech Baby » and barcodes like `3000000000014` (with a valid check digit).
  Never commit data from your own instance.

## Design

The interface follows the design handoff in `docs/design/design_handoff_repas_bebe/`. Components only
use the CSS variables of `src/styles/tokens.css` and `src/styles/tokens-extra.css`.

## Translations

The interface uses [Lingui](https://lingui.dev/). French is the source language: texts are written in
French in the code (`<Trans>`, `t`), then translated in `src/locales/<language>/messages.po`.

- After changing a text, run `pnpm i18n:extract` and commit `src/locales/`. Fill in the English
  translation of new messages; `pnpm i18n:check` (run by the CI) fails if a catalog is out of date or
  incomplete.
- Never use the global Lingui instance: in components, `useLingui()`; elsewhere, pass the `i18n`
  instance as a parameter; in server functions, `serverI18n()` (the language of the request).
- **Add a language**: add it to `locales` in `lingui.config.ts` and to `LOCALES` in `src/lib/i18n.ts`
  (with its catalog import), run `pnpm i18n:extract`, translate the new `.po` file, and open a pull
  request. Translators can edit the `.po` file with any PO editor. The documentation site (`docs-site/`) is in English and French; keep both in sync when you
change a page.

## Shared corrections

To fix the data of a baby food jar, use the
[correction form](https://github.com/Devitek/repas-bebe/issues/new?template=correction.yml) rather than
editing `shared-data/corrections.json` by hand: a maintainer accepts it and an action opens the pull
request. The file format is documented on the
[website](https://devitek.github.io/repas-bebe/shared-data/format/).

---

# Contribuer

Merci de ton aide. Signalements de bugs, [corrections pour la base partagée](#base-partagée),
documentation et code sont les bienvenus. Issues et pull requests peuvent être écrites en français ou
en anglais.

## Avant de commencer

- **Ouvre d'abord une issue** pour tout ce qui dépasse une coquille, pour qu'on se mette d'accord
  avant que tu y passes du temps. Les petites corrections peuvent aller directement en pull request.
- **Les failles de sécurité** ne se signalent jamais dans une issue publique : voir
  [SECURITY.md](SECURITY.md).
- Sois bienveillant·e : le projet suit un [code de conduite](CODE_OF_CONDUCT.md).

## Lancer en local

Prérequis : Node.js 22.19 ou plus récent, [pnpm](https://pnpm.io/) (version fixée dans `package.json`),
Docker pour PostgreSQL. Les commandes sont celles de [Run it locally](#run-it-locally) ; l'app répond
sur <http://localhost:3000>. La caméra demande le HTTPS, sauf sur `localhost`.

## Vérifications

La CI lance `pnpm typecheck`, `node shared-data/cli.mjs validate`, `pnpm i18n:check`, `pnpm test`,
`pnpm test:db` et `pnpm build` sur chaque pull request : lance-les avant de pousser. La logique
testable sans navigateur ni base (rotation des menus, codes-barres, rapprochements) vit dans des
modules purs (`src/server/menu-logic.ts`, `src/lib/`), avec leurs tests à côté (`*.test.ts`).

Les écritures en base vivent dans `src/server/*-store.ts` et sont testées sur une vraie base PostgreSQL
(`*.db.test.ts`). **Ces tests effacent toute la base** sur laquelle ils tournent : lances-en une rien que
pour eux (commandes dans [Checks](#checks)), jamais celle de ton instance. Son adresse vient seulement de
`TEST_DATABASE_URL`.

## Changer la base de données

Modifie `src/db/schema.ts`, puis `pnpm db:generate` écrit une migration SQL dans `drizzle/`. Commite
les deux. `node --env-file=.env migrate.mjs` applique les migrations en attente ; l'image Docker lance le même script.

## Pull requests

- Un sujet par pull request, sur sa propre branche. Jamais de push sur `main`.
- Le titre suit les [Conventional Commits](https://www.conventionalcommits.org/fr/) (`feat:`, `fix:`,
  `docs:`, `chore:`, `ci:`…). Les pull requests sont fusionnées en squash : le titre devient le commit
  que release-please lit pour écrire le changelog et choisir la version suivante.
- Lie l'issue (`Closes #12`).
- Pour un changement d'interface, ajoute une capture (largeur téléphone).
- **Les données d'exemple sont fictives** : dans les tests, captures et docs, utilise des marques comme
  « Acme Bébé », « Globex Kids », « Initech Baby » et des codes comme `3000000000014` (clé de contrôle
  valide). Ne commite jamais les données de ta propre instance.

## Design

L'interface suit le dossier de design `docs/design/design_handoff_repas_bebe/`. Les composants
n'utilisent que les variables CSS de `src/styles/tokens.css` et `src/styles/tokens-extra.css`.

## Traductions

L'interface utilise [Lingui](https://lingui.dev/). Le français est la langue source : les textes sont
écrits en français dans le code (`<Trans>`, `t`), puis traduits dans `src/locales/<langue>/messages.po`.
Après un changement de texte, lance `pnpm i18n:extract`, traduis les nouveaux messages en anglais et
commite `src/locales/` ; `pnpm i18n:check` (lancé par la CI) échoue si un catalogue n'est pas à jour ou
incomplet. Pour **ajouter une langue**, voir [Translations](#translations). Le site de documentation (`docs-site/`) est en anglais et en français : garde les deux
à jour quand tu modifies une page.

## Base partagée

Pour corriger les données d'un petit pot, utilise le
[formulaire de correction](https://github.com/Devitek/repas-bebe/issues/new?template=correction.yml)
plutôt que de modifier `shared-data/corrections.json` à la main : un mainteneur l'accepte et une action
ouvre la pull request. Le format est décrit sur le
[site](https://devitek.github.io/repas-bebe/fr/shared-data/format/).
