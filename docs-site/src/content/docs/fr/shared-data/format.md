---
title: Format du fichier
description: La structure de corrections.json et ses règles de validation.
---

La base est un seul fichier JSON,
[`shared-data/corrections.json`](https://github.com/Devitek/repas-bebe/blob/main/shared-data/corrections.json).
Le site le publie en deux versions :

- [`/data/corrections.json`](https://devitek.github.io/repas-bebe/data/corrections.json), en
  **version 1**, celle que téléchargent les apps (décrite ci-dessous). Cette adresse reste en version 1 :
  les apps installées refusent tout autre format.
- [`/data/corrections-v2.json`](https://devitek.github.io/repas-bebe/data/corrections-v2.json), le
  **fichier complet** (version 2), tel qu'il est dans le dépôt. L'[explorateur](/repas-bebe/fr/shared-data/explore/)
  est construit à partir de lui.

```json
{
  "version": 1,
  "products": [
    {
      "codes": [
        { "code": "3000000000014", "units": 1 },
        { "code": "3000000000021", "units": 2 }
      ],
      "name": "Carottes petits pois dinde",
      "brand": "Acme Bébé",
      "category": "dinde",
      "slot": "midi"
    }
  ]
}
```

## Une entrée par produit

| Champ | Obligatoire | Description |
| --- | --- | --- |
| `codes` | oui | Les codes-barres du produit : le pot, le pack… |
| `codes[].code` | oui | Code EAN-13 ou EAN-8, avec une clé de contrôle valide. |
| `codes[].units` | oui | Nombre de pots derrière ce code, de 1 à 12. |
| `name` | non | Nom du produit, tel qu'écrit sur le pot. |
| `brand` | non | Marque. |
| `category` | non | Protéine principale : `vege`, `poisson`, `boeuf`, `veau`, `agneau`, `poulet`, `dinde`, `porc`, `canard`, `autre`. |
| `slot` | non | `midi` ou `soir`. |
| `unitSize` | non | Contenance d'un pot, par exemple `200 g`. |
| `minAgeMonths` | non | Âge recommandé en mois (« dès 8 mois » : `8`), de 1 à 48. |

Une entrée ne contient **que ce qu'Open Food Facts a de faux ou de manquant** ; les champs absents
laissent les données d'Open Food Facts telles quelles. Les textes font de 1 à 120 caractères.

## Version 2 : confirmations et instantané d'Open Food Facts

Le fichier du dépôt est en version 2 : `"version": 2`, une date `updated` (`AAAA-MM-JJ`) et deux champs
de plus par entrée. La version 1 publiée les retire.

| Champ | Obligatoire | Description |
| --- | --- | --- |
| `confirmations` | oui | Nombre de foyers qui ont envoyé la même correction, au moins 1. |
| `off` | non | Ce que disait Open Food Facts quand la correction a été acceptée. |
| `off.<champ>` | non | Pour chaque champ corrigé (`name`, `brand`, `unitSize`…) : la valeur d'Open Food Facts, ou `null` s'il n'en avait pas. Pour `category` et `slot`, ce que l'app devinait d'après le nom. |
| `off.units` | non | `{ "<code-barres>": pots }`, seulement pour les codes où Open Food Facts donnait un autre nombre de pots. |
| `off.separate` | non | `true` : Open Food Facts voyait les codes-barres comme des produits séparés. |

Une entrée sans `off` n'a pas d'instantané : l'explorateur affiche ses valeurs « avant » comme inconnues.

```json
{
  "codes": [{ "code": "3000000000137", "units": 1 }],
  "category": "boeuf",
  "minAgeMonths": 12,
  "confirmations": 2,
  "off": { "category": "vege", "minAgeMonths": null }
}
```

## Règles

- `version` vaut `1` (fichier publié) ou `2` (fichier du dépôt).
- Un code-barres n'apparaît que dans une seule entrée.
- Un pot du soir (`slot: "soir"`) est végétarien : sa `category`, si elle est présente, vaut `vege`.
- Une entrée corrige quelque chose : au moins un champ, un nombre de pots différent de 1, ou un second
  code-barres.
- Les champs inconnus sont refusés.

## Outils

Le dépôt fournit un petit outil en ligne de commande, sans dépendance :

```sh
node shared-data/cli.mjs validate               # vérifie le fichier
node shared-data/cli.mjs format                 # le trie et le réécrit
node shared-data/cli.mjs apply-issue issue.md   # ajoute une proposition depuis une issue
```

L'intégration continue valide le fichier à chaque pull request.
