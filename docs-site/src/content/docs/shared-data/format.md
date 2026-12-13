---
title: File format
description: The structure of corrections.json and its validation rules.
---

The database is one JSON file, [`shared-data/corrections.json`](https://github.com/Devitek/repas-bebe/blob/main/shared-data/corrections.json).
The site publishes it in two versions:

- [`/data/corrections.json`](https://devitek.github.io/repas-bebe/data/corrections.json), **version 1**,
  the one the apps download (described below). This address stays in version 1: installed apps
  reject any other format.
- [`/data/corrections-v2.json`](https://devitek.github.io/repas-bebe/data/corrections-v2.json), the
  **complete file** (version 2), as stored in the repository. The
  [explorer](/repas-bebe/shared-data/explore/) is built from it.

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

## Version 2: confirmations and Open Food Facts snapshot

The file in the repository is in version 2: `"version": 2`, an `updated` date (`YYYY-MM-DD`), and two
more fields per entry. The published version 1 drops them.

| Field | Required | Description |
| --- | --- | --- |
| `confirmations` | yes | Number of households that sent the same correction, at least 1. |
| `off` | no | What Open Food Facts said when the correction was accepted. |
| `off.<field>` | no | For each corrected field (`name`, `brand`, `unitSize`…): the Open Food Facts value, or `null` when it had none. For `category` and `slot`, what the app guessed from the name. |
| `off.units` | no | `{ "<barcode>": jars }`, only for barcodes where Open Food Facts gave another number of jars. |
| `off.separate` | no | `true`: Open Food Facts saw the barcodes as separate products. |

An entry without `off` has no snapshot: the explorer shows its “before” values as unknown.

```json
{
  "codes": [{ "code": "3000000000137", "units": 1 }],
  "category": "boeuf",
  "minAgeMonths": 12,
  "confirmations": 2,
  "off": { "category": "vege", "minAgeMonths": null }
}
```

## Rules

- `version` is `1` (published file) or `2` (repository file).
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
