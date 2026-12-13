<!--
Title: Conventional Commits, e.g. "fix(menu): ..." — it becomes the squashed commit and the changelog line.
Titre : Conventional Commits, par ex. « fix(menu): ... » — il devient le commit et la ligne du changelog.
-->

## What and why / Quoi et pourquoi

Closes #

## How it was tested / Comment c'est testé

-

## Checklist

- [ ] `pnpm typecheck`, `pnpm test` and `pnpm build` pass
- [ ] Database change: migration generated with `pnpm db:generate` and committed
- [ ] UI change: screenshot at phone width
- [ ] Docs updated in English and French (`docs-site/`), if behaviour changed
- [ ] Example data is fictional (no data from a real instance)
