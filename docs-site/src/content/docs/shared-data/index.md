---
title: Shared corrections
sidebar:
  label: Overview
description: An optional, community-maintained database that fixes Open Food Facts data for baby food jars.
---

[Open Food Facts](https://world.openfoodfacts.org/) is a wonderful open database, but baby food jars
are often incomplete there: a missing name, a pack seen as a single jar, a jar and its pack recorded
as two unrelated products. Each Repas Bébé instance fixes these by hand; the **shared corrections**
let everyone benefit from a fix made once.

## Use it

In the app, **Scanner → « Utiliser la base partagée »** (use the shared database). It is **off by
default**: while it is off, your server never contacts the site that publishes the database.

Once enabled, the server downloads
[`corrections.json`](https://devitek.github.io/repas-bebe/data/corrections.json) (a few kilobytes),
keeps it in memory for 24 hours, and uses it when an **unknown barcode** is scanned:

1. the corrections fill in, or replace, what Open Food Facts says;
2. a correction listing a jar and its pack together links them to the same product.

Corrections never change products already in your stock. The database only contains product
information (barcodes, names, brands, categories): nothing is sent from your instance.

## Suggest a correction

- From a **product page** in the app: « Proposer une correction » opens a prefilled GitHub issue.
- Or directly with the
  [correction form](https://github.com/Devitek/repas-bebe/issues/new?template=correction.yml).

Only fill in what is wrong or missing on Open Food Facts, copied **from the jar's label**. A GitHub
account is required.

You can also fix the product on Open Food Facts itself: it helps every app that uses it.

## How a correction gets in

1. A maintainer checks the issue and adds the `correction-acceptée` label.
2. A GitHub Action validates it and opens a pull request that adds it to
   [`shared-data/corrections.json`](https://github.com/Devitek/repas-bebe/blob/main/shared-data/corrections.json).
   If the proposal is invalid, the action explains why in the issue.
3. A maintainer reviews and merges the pull request; the documentation site publishes the new file.

Every change is a reviewed commit: the history of the database is the history of that file.

## Host your own copy

Set `SHARED_CORRECTIONS_URL` to any URL serving a file in the [same format](/repas-bebe/shared-data/format/),
for instance a fork you review before updating.
