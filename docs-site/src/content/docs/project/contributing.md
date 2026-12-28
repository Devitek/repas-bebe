---
title: Contributing
description: Run the project locally, the checks to pass and how to propose a change.
---

Contributions are welcome: bug reports, [corrections for the shared database](/repas-bebe/shared-data/),
documentation, code. The full guide lives in
[`CONTRIBUTING.md`](https://github.com/Devitek/repas-bebe/blob/main/CONTRIBUTING.md); here is the short
version.

## Run it locally

Requirements: Node.js 22.19 or later, [pnpm](https://pnpm.io/), Docker (for PostgreSQL).

```sh
docker run -d --name repas-bebe-pg -p 5432:5432 \
  -e POSTGRES_USER=repas -e POSTGRES_PASSWORD=repas -e POSTGRES_DB=repas_bebe postgres:17
cp .env.example .env
pnpm install
node --env-file=.env migrate.mjs
pnpm dev                 # http://localhost:3000
```

## Checks

The continuous integration runs, and a pull request must pass:

```sh
pnpm typecheck
node shared-data/cli.mjs validate
pnpm i18n:check
pnpm test
pnpm build
```

## Database changes

Edit `src/db/schema.ts`, then `pnpm db:generate` creates the SQL migration in `drizzle/`. Commit both.
`node --env-file=.env migrate.mjs` applies pending migrations.

## Pull requests

- One topic per pull request, on its own branch.
- Titles follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`,
  `docs:`…): they produce the changelog and the version numbers.
- Example data (tests, screenshots, documentation) is fictional: brands like "Acme Bébé", and
  barcodes like `3000000000014`.

## Good first contributions

- **Translate the app into another language**: the interface uses Lingui catalogs (`.po` files), see
  [`CONTRIBUTING.md`](https://github.com/Devitek/repas-bebe/blob/main/CONTRIBUTING.md#translations).
- Improve the guessing of categories from product names (`src/lib/suggest.ts`).
- Suggest corrections for jars you own.
