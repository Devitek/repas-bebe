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

To see what it contains, [explore the corrections](/repas-bebe/shared-data/explore/): search by name,
brand or barcode, and compare what Open Food Facts said with what the database fixes.

## Use it

In the app, **Settings → Use the shared database**. It is **off by
default**: while it is off, your server only contacts the site that publishes the database if you ask
to download it, to compare your own corrections.

Once enabled, the server downloads
[`corrections.json`](https://devitek.github.io/repas-bebe/data/corrections.json) (a few kilobytes),
keeps it in memory for 24 hours, and uses it when an **unknown barcode** is scanned:

1. the corrections fill in, or replace, what Open Food Facts says;
2. a correction listing a jar and its pack together links them to the same product.

Corrections never change products already in your stock. The database only contains product
information (barcodes, names, brands, categories): nothing is sent from your instance.

## Share all your corrections

In the app, **Settings → Share my corrections** finds everything you corrected by hand: for each
product, what differs from Open Food Facts and from the shared database. The comparison reads Open
Food Facts code by code, which takes a minute; it goes on on your server if you leave the page. If the
shared database is off, the app asks before downloading it once to compare (the setting stays off).

The corrections are listed in three groups: **New**, **Different from the database** (a maintainer
will decide) and **Already shared** by your household, from any device. Untick what you'd rather keep,
then **Share**: GitHub opens with a prefilled batch, you review it and send it. Only product data is
sent: never the stock, ratings, menus or children. A GitHub account is required.

## Suggest a correction

- From a **product page** in the app: **Suggest a correction** opens a prefilled GitHub issue.
- Or directly with the
  [correction form](https://github.com/Devitek/repas-bebe/issues/new?template=correction.yml).

Only fill in what is wrong or missing on Open Food Facts, copied **from the jar's label**. A GitHub
account is required.

You can also fix the product on Open Food Facts itself: it helps every app that uses it.

## How a correction gets in

1. A maintainer reads the issue and adds the `analyse-correction` label: a GitHub Action checks the
   proposal and answers in the issue with an **analysis** (what would be added, confirmed or completed,
   and any conflict). Nothing changes yet; adding the label again refreshes the analysis.
2. If it looks right, the maintainer adds the `correction-acceptée` label. Only maintainers of the
   repository can use these two labels.
3. The action records what Open Food Facts said at that time and prepares a pull request that adds the
   correction to
   [`shared-data/corrections.json`](https://github.com/Devitek/repas-bebe/blob/main/shared-data/corrections.json).
   It posts the link in the issue. For a batch, each correction already in the database with the same
   value counts as a **confirmation**; a batch with a different value (a conflict) is not applied: the
   conflicts are listed in the issue, to settle first.
4. The maintainer approves the checks of the pull request, reviews it and merges it. The site is then
   published, the contributor thanked and the issue closed.

Every change is a reviewed commit: the history of the database is the history of that file.

## Host your own copy

Set `SHARED_CORRECTIONS_URL` to any URL serving a file in the [same format](/repas-bebe/shared-data/format/),
for instance a fork you review before updating.
