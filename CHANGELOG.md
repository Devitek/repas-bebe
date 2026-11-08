# Changelog

## [1.3.0](https://github.com/CaporalDead/repas-bebe/compare/v1.2.0...v1.3.0) (2026-11-08)


### Features

* **menu:** remplacer un pot du menu en un tap ([2af1283](https://github.com/CaporalDead/repas-bebe/commit/2af12838c1cbd6f97fd6433d532b4633a37c0cb6))
* **stock:** refuser une fusion proposée, définitivement ([547a123](https://github.com/CaporalDead/repas-bebe/commit/547a1232f8746cf72657b78ef723d565a8b44713))


### Bug Fixes

* **menu:** « Régénérer » propose vraiment un autre menu, sans plats proches enchaînés ([7a2841c](https://github.com/CaporalDead/repas-bebe/commit/7a2841ce276eb0940550df2195eef8ae3f2281fd))

## [1.2.0](https://github.com/CaporalDead/repas-bebe/compare/v1.1.0...v1.2.0) (2026-11-08)


### Features

* **scan:** rattacher pot unitaire et pack d'un même produit (un seul stock) ([89c6708](https://github.com/CaporalDead/repas-bebe/commit/89c67085bf4f2050236ffa663955889d3e6054ba))

## [1.1.0](https://github.com/CaporalDead/repas-bebe/compare/v1.0.0...v1.1.0) (2026-11-08)


### Features

* **scan:** correction du créneau/catégorie directement après le scan d'un pot connu ([5582116](https://github.com/CaporalDead/repas-bebe/commit/5582116b171f48bf70965510445113290e00abde))
* **scan:** packs auto-détectés, stepper d'unités, anti-rafale et nom manquant ([6daa144](https://github.com/CaporalDead/repas-bebe/commit/6daa1444f67a16355e1ac06dbf952effb6f463bd))

## 1.0.0 (2026-11-08)


### Features

* **health:** endpoints /api/health (liveness) et /api/ready (readiness, SELECT 1) ([4077168](https://github.com/CaporalDead/repas-bebe/commit/4077168b786991455072469dd46190e992332655)), closes [#4](https://github.com/CaporalDead/repas-bebe/issues/4)
* **menu:** fallback végétarien du midi pour le soir avec avertissement ([474de05](https://github.com/CaporalDead/repas-bebe/commit/474de05f3292276ff01de0f9cb4c3e6fb8c0d423))
* **migrations:** migrations versionnées embarquées + script migrate.mjs ([597b9d0](https://github.com/CaporalDead/repas-bebe/commit/597b9d093d0278eeb7775263b79f4e886dd1f8cb)), closes [#1](https://github.com/CaporalDead/repas-bebe/issues/1)
* **scan:** détection auto catégorie/créneau depuis le nom du produit ([bde8254](https://github.com/CaporalDead/repas-bebe/commit/bde825421e698170fda3f95b025307ae42da80bb))
