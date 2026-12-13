---
title: File format
description: The structure of corrections.json and its validation rules.
---

The database is one JSON file, [`shared-data/corrections.json`](https://github.com/Devitek/repas-bebe/blob/main/shared-data/corrections.json).
It is published at <https://devitek.github.io/repas-bebe/data/corrections.json>.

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

## One entry per product

| Field | Required | Description |
| --- | --- | --- |
| `codes` | yes | The product's barcodes: the single jar, the pack… |
| `codes[].code` | yes | EAN-13 or EAN-8 barcode, with a valid check digit. |
| `codes[].units` | yes | Number of jars behind this barcode, 1 to 12. |
| `name` | no | Product name, as written on the jar. |
| `brand` | no | Brand. |
| `category` | no | Main protein: `vege`, `poisson`, `boeuf`, `veau`, `agneau`, `poulet`, `dinde`, `porc`, `canard`, `autre`. |
| `slot` | no | `midi` (lunch) or `soir` (dinner). |
| `unitSize` | no | Size of one jar, for example `200 g`. |
| `minAgeMonths` | no | Recommended age in months (« dès 8 mois »: `8`), 1 to 48. |

An entry only contains **what Open Food Facts gets wrong or misses**; absent fields leave the Open Food
Facts data untouched. Text fields are 1 to 120 characters.

## Rules

- `version` is `1`.
- A barcode appears in only one entry.
- A dinner jar (`slot: "soir"`) is vegetarian: its `category`, if present, is `vege`.
- An entry corrects something: at least one field, a number of jars other than 1, or a second barcode.
- Unknown fields are rejected.

## Tools

The repository has a small command-line tool, with no dependency:

```sh
node shared-data/cli.mjs validate               # check the file
node shared-data/cli.mjs format                 # sort and rewrite it
node shared-data/cli.mjs apply-issue issue.md   # add a proposal from a correction issue
```

The continuous integration validates the file on every pull request.
